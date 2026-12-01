import * as THREE from 'three'
import gsap from 'gsap'

/*
  BookGL: real bending pages for the menu book, drawn with three.js.

  The book itself stays HTML (sharp text, working "+" buttons, screen
  readers). Only while a leaf is turning, its HTML faces are hidden and a
  WebGL sheet takes its place: a grid mesh that curls (the outer edge
  trails the spine, the bottom corner lifts first) and is lit so it
  darkens as it stands up. When it lands, the HTML face comes back in
  exactly the same spot.

  Matching the CSS 3D view
    The canvas is centred on .kb-3d's perspective-origin and the camera sits
    `perspective` px in front of it, so three.js projects exactly like the
    browser. The book's computed CSS transform (tilt) and the slide offset
    are copied into the scene every frame, with y flipped (CSS y points down).

  Page pictures
    Each page face is snapshotted from an off-screen, fully written copy
    (.kb-texsrc) with html-to-image, on idle time, for the leaves around
    the current spread. A leaf only turns in WebGL once both its faces are
    ready; otherwise the CSS turn is used, so nothing ever waits.
*/

const NX = 36 // grid columns (along the page width; this is where it bends)
const NY = 14 // grid rows

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const FRAG = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
varying vec3 vN;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec4 c = texture2D(map, vUv);
  // soft key light from the upper left; a flat page facing us stays at ~1.0
  float d = max(dot(n, normalize(vec3(-0.25, 0.35, 1.0))), 0.0);
  gl_FragColor = vec4(c.rgb * (0.70 + 0.33 * d), c.a);
  #include <colorspace_fragment>
}`

const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 120))

export class BookGL {
  constructor({ host, book, slide, srcRoot, leaves }) {
    this.host = host
    this.book = book
    this.slide = slide
    this.srcRoot = srcRoot
    this.L = leaves
    this.texRatio = Math.min(window.devicePixelRatio || 1, 1.5)

    this.canvas = document.createElement('canvas')
    this.canvas.className = 'kb-gl'
    this.canvas.setAttribute('aria-hidden', 'true')
    host.appendChild(this.canvas)
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 10000)
    this.slideG = new THREE.Group()
    this.bookG = new THREE.Group()
    this.bookG.matrixAutoUpdate = false
    this.scene.add(this.slideG)
    this.slideG.add(this.bookG)

    this.tex = new Map() // 'spread+side' -> texture
    this.pending = new Map()
    this.stale = new Set()
    this.queue = []
    this.busy = false
    this.leaf = [] // per leaf: { geo, front, back, r, dir }
    this.dirty = false

    this.tick = () => {
      if (!this.dirty) return
      this.dirty = false
      this.sync()
      this.renderer.render(this.scene, this.camera)
    }
    gsap.ticker.add(this.tick)
    this.layout()
  }

  key(s, side) { return `${s}${side}` }

  /* both faces of leaf i have pictures */
  ready(i) { return this.tex.has(this.key(i, 'right')) && this.tex.has(this.key(i + 1, 'left')) }

  /* size the canvas + camera to the book; call on resize */
  layout() {
    const W = this.book.offsetWidth
    const H = this.book.offsetHeight
    if (!W || !H) return
    const cs = getComputedStyle(this.host)
    const p = parseFloat(cs.perspective) || 1800
    const [ox, oy] = cs.perspectiveOrigin.split(' ').map(parseFloat)
    const cw = Math.round(W * 2.2)
    const ch = Math.round(H * 2.2)
    Object.assign(this.canvas.style, { left: `${ox - cw / 2}px`, top: `${oy - ch / 2}px` })
    this.renderer.setSize(cw, ch)
    this.camera.fov = (2 * Math.atan(ch / 2 / p) * 180) / Math.PI
    this.camera.aspect = cw / ch
    this.camera.position.set(0, 0, p)
    this.camera.near = 1
    this.camera.far = p * 4
    this.camera.updateProjectionMatrix()
    const changed = W !== this.W || H !== this.H
    Object.assign(this, { W, H, ox, oy })
    if (changed) {
      // page size changed: rebuild meshes at the new size
      this.leaf.forEach((lf) => lf && this.disposeLeaf(lf))
      this.leaf = []
    }
    this.dirty = true
  }

  /* copy the CSS slide offset + book tilt into the scene (y flipped) */
  sync() {
    const s = this.slide
    this.slideG.position.x = (gsap.getProperty(s, 'x') || 0) + ((gsap.getProperty(s, 'xPercent') || 0) / 100) * s.offsetWidth
    const t = getComputedStyle(this.book).transform
    const M = new THREE.Matrix4()
    if (t && t !== 'none') M.fromArray(new DOMMatrix(t).toFloat64Array())
    const S = new THREE.Matrix4().makeScale(1, -1, 1)
    const C = new THREE.Matrix4().makeTranslation(this.W / 2 - this.ox, -(this.H / 2 - this.oy), 0)
    this.bookG.matrix.copy(C).multiply(S).multiply(M).multiply(S)
    this.bookG.matrixWorldNeedsUpdate = true
  }

  material(tex, side) {
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: tex } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      side,
      transparent: true,
    })
  }

  makeLeaf(i) {
    const n = (NX + 1) * (NY + 1)
    const geo = new THREE.BufferGeometry()
    const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3)
    pos.setUsage(THREE.DynamicDrawUsage)
    const uvF = new Float32Array(n * 2)
    const uvB = new Float32Array(n * 2)
    for (let row = 0, k = 0; row <= NY; row++) {
      for (let col = 0; col <= NX; col++, k++) {
        const u = col / NX
        const v = row / NY
        uvF.set([u, v], k * 2) // front: right-hand page, spine on its left edge
        uvB.set([1 - u, v], k * 2) // back: left-hand page, spine on its right edge
      }
    }
    const idx = []
    for (let row = 0; row < NY; row++) {
      for (let col = 0; col < NX; col++) {
        const a = row * (NX + 1) + col
        const b = a + 1
        const c = a + NX + 1
        const d = c + 1
        idx.push(a, b, c, b, d, c)
      }
    }
    geo.setAttribute('position', pos)
    geo.setAttribute('uv', new THREE.BufferAttribute(uvF, 2))
    geo.setIndex(idx)
    const geoB = new THREE.BufferGeometry()
    geoB.setAttribute('position', pos)
    geoB.setAttribute('uv', new THREE.BufferAttribute(uvB, 2))
    geoB.setIndex(idx)

    const front = new THREE.Mesh(geo, this.material(this.tex.get(this.key(i, 'right')), THREE.FrontSide))
    const back = new THREE.Mesh(geoB, this.material(this.tex.get(this.key(i + 1, 'left')), THREE.BackSide))
    front.frustumCulled = back.frustumCulled = false
    front.visible = back.visible = false
    this.bookG.add(front, back)
    const lf = { geo, geoB, front, back, r: -2, dir: 1 }
    this.leaf[i] = lf
    return lf
  }

  disposeLeaf(lf) {
    this.bookG.remove(lf.front, lf.back)
    lf.geo.dispose()
    lf.geoB.dispose()
    lf.front.material.dispose()
    lf.back.material.dispose()
  }

  /* shape leaf i for CSS angle r (-2 … -178) and show it */
  setLeaf(i, r) {
    if (!this.ready(i)) return
    const lf = this.leaf[i] || this.makeLeaf(i)
    if (r !== lf.r) lf.dir = r < lf.r ? 1 : -1 // turning forward (towards -180) or back
    lf.r = r
    // keep the latest pictures on the sheet
    lf.front.material.uniforms.map.value = this.tex.get(this.key(i, 'right'))
    lf.back.material.uniforms.map.value = this.tex.get(this.key(i + 1, 'left'))

    const w = this.W / 2
    const h = this.H
    const th0 = (r * Math.PI) / 180
    const prog = Math.min(1, Math.max(0, (-r - 2) / 176))
    const lift = Math.sin(Math.PI * prog)
    const stiff = i === 0 ? 0.12 : 1 // the hard cover barely bends
    const bend = 0.95 * lift * stiff * lf.dir
    const zoff = (this.L - i) * 0.8
    const nx = Math.sin(th0) * zoff
    const nz = Math.cos(th0) * zoff
    const ds = w / NX
    const p = lf.geo.attributes.position
    const arr = p.array
    for (let row = 0, k = 0; row <= NY; row++) {
      const t = row / NY
      const y = -h / 2 + t * h
      const corner = 1 + 0.75 * (1 - t) // the bottom corner leads the curl
      let x = 0
      let z = 0
      for (let col = 0; col <= NX; col++, k++) {
        if (col > 0) {
          const um = (col - 0.5) / NX
          const phi = th0 + bend * corner * um * um
          x += Math.cos(phi) * ds
          z -= Math.sin(phi) * ds
        }
        arr[k * 3] = x + nx
        arr[k * 3 + 1] = y
        arr[k * 3 + 2] = z + nz
      }
    }
    p.needsUpdate = true
    lf.geo.computeVertexNormals()
    lf.geoB.setAttribute('normal', lf.geo.attributes.normal)
    lf.front.visible = lf.back.visible = true
    this.dirty = true
  }

  hideLeaf(i) {
    const lf = this.leaf[i]
    if (lf && lf.front.visible) {
      lf.front.visible = lf.back.visible = false
      this.dirty = true
    }
  }

  /* ---------- page pictures ---------- */
  async capture(s, side) {
    const k = this.key(s, side)
    if (this.pending.has(k)) return this.pending.get(k)
    if (this.tex.has(k) && !this.stale.has(k)) return null
    const node = this.srcRoot.querySelector(`.kb-pg[data-spread="${s}"][data-side="${side}"]`)
    if (!node) return null
    const job = (async () => {
      const { toCanvas, getFontEmbedCSS } = await import('html-to-image')
      if (!this.fontCSS) this.fontCSS = getFontEmbedCSS(node).catch(() => '')
      const fontEmbedCSS = await this.fontCSS
      await Promise.all([...node.querySelectorAll('img')].map((img) => (img.decode ? img.decode().catch(() => {}) : null)))
      // <Picture> keeps the photo hidden until React marks it loaded: wait for that
      for (let t = 0; t < 40 && node.querySelector('.pic:not(.is-loaded)'); t++) await new Promise((r) => setTimeout(r, 100))
      const cv = await toCanvas(node, {
        pixelRatio: this.texRatio,
        fontEmbedCSS,
        cacheBust: false,
        skipAutoScale: true,
        // <picture> <source srcset> URLs can't load inside the snapshot; drop them so
        // the inlined <img> is used
        filter: (n) => n.tagName !== 'SOURCE',
      })
      if (this.disposed) return
      const t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
      const old = this.tex.get(k)
      this.tex.set(k, t)
      this.stale.delete(k)
      if (old) {
        // swap onto any sheet using it, then free the old picture
        this.leaf.forEach((lf) => {
          if (!lf) return
          if (lf.front.material.uniforms.map.value === old) lf.front.material.uniforms.map.value = t
          if (lf.back.material.uniforms.map.value === old) lf.back.material.uniforms.map.value = t
        })
        old.dispose()
        this.dirty = true
      }
    })()
      .catch((e) => console.warn('[book] page picture failed', e))
      .finally(() => this.pending.delete(k))
    this.pending.set(k, job)
    return job
  }

  pump() {
    if (this.busy || this.disposed) return
    const next = this.queue.shift()
    if (!next) return
    this.busy = true
    idle(async () => {
      await this.capture(...next)
      this.busy = false
      this.pump()
    })
  }

  /* get the leaves around spread s ready to turn (both directions) */
  prefetchAround(s) {
    const wanted = []
    for (const i of [s, s - 1, s + 1, s + 2, s - 2]) {
      if (i < 0 || i >= this.L) continue
      wanted.push([i, 'right'], [i + 1, 'left'])
    }
    const need = wanted.filter(([sp, side]) => {
      const k = this.key(sp, side)
      return (!this.tex.has(k) || this.stale.has(k)) && !this.pending.has(k)
    })
    // nearest first; drop anything queued for spreads we left behind
    this.queue = need
    this.pump()
  }

  /* page content changed (cart quantities, line breaks): refresh pictures */
  invalidate(current) {
    for (const k of this.tex.keys()) this.stale.add(k)
    this.prefetchAround(current)
  }

  dispose() {
    this.disposed = true
    gsap.ticker.remove(this.tick)
    this.leaf.forEach((lf) => lf && this.disposeLeaf(lf))
    this.tex.forEach((t) => t.dispose())
    this.renderer.dispose()
    this.canvas.remove()
  }
}
