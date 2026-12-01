import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { getLenis } from '../smoothScroll.js'

/*
  Ambient 3D background: whole spices drifting slowly behind the page.

  One fixed, transparent canvas sits behind <main>. Sections with their own
  background (hero, menu book, Jain cards, closing image) cover it; it shows
  through the plain sections (intro, thali builder, order, find us, steps).

  - Each spice type is one InstancedMesh, so ~50 pieces cost a handful of draws.
  - Scroll moves them with parallax (nearer pieces move faster) and wraps
    them around; fast scrolling makes them spin harder for a moment.
  - The mouse nudges the camera for a little depth.
  - Rendering pauses when no plain section is on screen or the tab is hidden,
    and the whole thing is skipped for reduced motion.
*/

const rand = (a, b) => a + Math.random() * (b - a)

function curryLeafGeo() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.9)
  s.bezierCurveTo(0.42, -0.5, 0.42, 0.45, 0, 0.95)
  s.bezierCurveTo(-0.42, 0.45, -0.42, -0.5, 0, -0.9)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 10 })
  // bend the leaf a little along its spine so it catches light
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.18 * p.getX(i) * p.getX(i) * 2)
  g.computeVertexNormals()
  g.center()
  return g
}

function starAniseGeo() {
  const s = new THREE.Shape()
  const pts = 8
  for (let i = 0; i <= pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2
    const r = i % 2 === 0 ? 0.85 : 0.28
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 })
  g.center()
  return g
}

function chilliGeo() {
  // a tapered tube along a gentle curve
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, 0, 0), new THREE.Vector3(-0.3, 0.12, 0), new THREE.Vector3(0.4, 0.05, 0), new THREE.Vector3(0.95, -0.25, 0),
  ])
  const g = new THREE.TubeGeometry(curve, 24, 0.16, 8, false)
  const p = g.attributes.position
  // taper toward the tip (radial segments are grouped per tube segment)
  const per = 9
  for (let i = 0; i < p.count; i++) {
    const seg = Math.floor(i / per) / 24
    const c = curve.getPointAt(Math.min(1, seg))
    const k = 1 - seg * 0.85
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, p.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}

const TYPES = [
  { name: 'curry leaf', geo: curryLeafGeo, color: 0x4e7a2e, count: 6, scale: [0.6, 0.95], rough: 0.6 },
  { name: 'cardamom', geo: () => new THREE.SphereGeometry(0.32, 14, 10).scale(0.85, 0.85, 1.7), color: 0x9bb86a, count: 4, scale: [0.7, 0.95], rough: 0.7 },
  { name: 'star anise', geo: starAniseGeo, color: 0x7a3a1c, count: 3, scale: [0.55, 0.8], rough: 0.5 },
  { name: 'chilli', geo: chilliGeo, color: 0xb81f16, count: 3, scale: [0.7, 1], rough: 0.35 },
  { name: 'peppercorn', geo: () => new THREE.IcosahedronGeometry(0.17, 1), color: 0x2e211a, count: 6, scale: [0.8, 1.2], rough: 0.8 },
  { name: 'cumin', geo: () => new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), color: 0x9c7a46, count: 7, scale: [0.9, 1.2], rough: 0.8 },
]

export default function AmbientSpices() {
  const ref = useRef(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      return // no WebGL: the page just has no ambient layer
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1, 1, 80)
    camera.position.set(0, 0, 30)

    scene.add(new THREE.HemisphereLight(0xfff3dc, 0x8a5a2b, 1.5))
    const sun = new THREE.DirectionalLight(0xffffff, 2.2)
    sun.position.set(6, 10, 12)
    scene.add(sun)

    const RANGE_Y = 15
    const pieces = []
    const meshes = TYPES.map((t) => {
      const mesh = new THREE.InstancedMesh(t.geo(), new THREE.MeshStandardMaterial({ color: t.color, roughness: t.rough, metalness: 0 }), t.count)
      for (let i = 0; i < t.count; i++) {
        const z = rand(-14, 3) // mostly behind the page plane, so they read as background
        pieces.push({
          mesh, i, z,
          x: rand(-1, 1), // fraction of the visible half-width (spread across the screen)
          y: rand(-RANGE_Y, RANGE_Y),
          s: rand(...t.scale),
          rot: new THREE.Euler(rand(0, 6.3), rand(0, 6.3), rand(0, 6.3)),
          spin: new THREE.Vector3(rand(-0.4, 0.4), rand(-0.4, 0.4), rand(-0.3, 0.3)),
          drift: rand(0.15, 0.45), // slow upward float, like rising heat
          sway: rand(0, 6.3),
          parallax: 0.010 + ((z + 12) / 19) * 0.016,
        })
      }
      scene.add(mesh)
      return mesh
    })

    const size = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    size()
    window.addEventListener('resize', size)

    // mouse parallax
    const mouse = { x: 0, y: 0 }
    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    // only draw while a plain section (where the layer shows) is on screen
    const onScreen = new Set()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target))
    })
    document.querySelectorAll('[data-ambient]').forEach((el) => io.observe(el))

    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const v = new THREE.Vector3()
    const sc = new THREE.Vector3()
    let spinBoost = 0
    let raf = 0
    let last = performance.now()
    const halfW = (z) => Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z - z) * camera.aspect

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!onScreen.size || document.hidden) return

      const vel = Math.abs(getLenis()?.velocity || 0)
      spinBoost += (Math.min(3, vel * 0.04) - spinBoost) * 0.08
      camera.position.x += (mouse.x * 1.2 - camera.position.x) * 0.04
      camera.position.y += (-mouse.y * 0.8 - camera.position.y) * 0.04
      camera.lookAt(0, 0, 0)

      const scroll = window.scrollY
      const t = now / 1000
      for (const p of pieces) {
        p.rot.x += p.spin.x * dt * (1 + spinBoost)
        p.rot.y += p.spin.y * dt * (1 + spinBoost)
        p.rot.z += p.spin.z * dt * (1 + spinBoost)
        // scroll parallax + slow float, wrapped into a band taller than the screen
        let y = p.y + scroll * p.parallax + t * p.drift
        y = ((((y + RANGE_Y) % (RANGE_Y * 2)) + RANGE_Y * 2) % (RANGE_Y * 2)) - RANGE_Y
        const x = p.x * halfW(p.z) * 1.05 + Math.sin(t * 0.4 + p.sway) * 0.4
        v.set(x, y, p.z)
        q.setFromEuler(p.rot)
        sc.setScalar(p.s)
        m.compose(v, q, sc)
        p.mesh.setMatrixAt(p.i, m)
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', size)
      window.removeEventListener('pointermove', onMove)
      meshes.forEach((mesh) => { mesh.geometry.dispose(); mesh.material.dispose() })
      renderer.dispose()
    }
  }, [])

  return <canvas className="ambient-3d" ref={ref} aria-hidden="true" />
}
