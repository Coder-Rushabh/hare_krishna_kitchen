import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import gsap from 'gsap'
import { useCart, useOrderUi } from '../order/CartContext.jsx'

/*
  3D order moment.

  A steel tiffin sits on the cart pill. When a dish is added, a little 3D
  bowl flies from the "+" that was tapped, arcs over and drops into the
  tiffin; the tiffin squashes, its lid hops, and it gains a tier as the
  order grows (up to four).

  Full-screen transparent canvas, orthographic camera in CSS pixels so a
  screen position (the tapped button, the pill) maps straight into the scene.
  It only renders while something is moving or the pill moves.

  Add events come from announceAdd() in CartContext ("hkk:add" with x, y, id).
*/

const MAX_TIERS = 4
const TIER_H = 15
const R = 20
const PALETTE = [0xe3a92b, 0xd9531e, 0x7a4126, 0x8fbf6a, 0xb4521f, 0xf1e2c0, 0xc23b22, 0x4f6b2a]
const colorFor = (id = '') => PALETTE[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length]

function lathe(points, segments = 40) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)
}

function buildTiffin(steel, brass) {
  const root = new THREE.Group() // positioned at the pill; y = bottom of the stack
  const squash = new THREE.Group() // squash & stretch on landing
  root.add(squash)

  const tierGeo = lathe([[0, 0], [R - 2, 0], [R, 1.5], [R, TIER_H - 2], [R + 1, TIER_H - 1], [R + 1, TIER_H], [R - 1.5, TIER_H], [R - 1.5, TIER_H - 1], [0, TIER_H - 1]])
  const bandGeo = new THREE.TorusGeometry(R + 0.2, 0.9, 6, 40)
  const tiers = []
  for (let k = 0; k < MAX_TIERS; k++) {
    const tier = new THREE.Group()
    tier.add(new THREE.Mesh(tierGeo, steel))
    const band = new THREE.Mesh(bandGeo, brass)
    band.rotation.x = Math.PI / 2
    band.position.y = TIER_H * 0.45
    tier.add(band)
    tier.position.y = k * TIER_H
    tier.scale.setScalar(0.0001)
    tier.visible = false
    squash.add(tier)
    tiers.push(tier)
  }

  const lid = new THREE.Group()
  lid.add(new THREE.Mesh(lathe([[0, 9], [6, 8.5], [14, 6], [19, 2.5], [R + 1, 0.5], [R + 1, 0], [0, 0]]), steel))
  const knob = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), brass)
  knob.position.y = 10
  lid.add(knob)
  squash.add(lid)

  // carrier frame: two side rods and an arched handle over the lid
  const rodGeo = new THREE.CylinderGeometry(1.1, 1.1, 1, 10)
  const rods = [-1, 1].map((side) => {
    const rod = new THREE.Mesh(rodGeo, steel)
    rod.position.x = side * (R + 3)
    squash.add(rod)
    return rod
  })
  const handle = new THREE.Mesh(new THREE.TorusGeometry(R + 3, 1.3, 8, 32, Math.PI), steel)
  squash.add(handle)

  // stack height follows the visible tiers
  const layout = (n) => {
    const h = Math.max(1, n) * TIER_H
    lid.position.y = h
    rods.forEach((rod) => { rod.scale.y = h + 8; rod.position.y = (h + 8) / 2 })
    handle.position.y = h + 8
  }
  layout(1)
  return { root, squash, tiers, lid, layout }
}

function buildBowl(steel, color) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(lathe([[0, 0], [7, 0], [11, 3], [12.5, 8], [12, 8.5], [10.5, 4], [6.5, 1.5], [0, 1.5]], 28), steel))
  const food = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 9, 2.5, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.65 }))
  food.position.y = 6.2
  g.add(food)
  return g
}

export default function OrderMoment() {
  const ref = useRef(null)
  const api = useRef(null)
  const { count } = useCart()
  const { drawerOpen } = useOrderUi()

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.add(new THREE.DirectionalLight(0xffffff, 1.6).translateX(-1).translateY(2).translateZ(3))

    const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -500, 500)
    const size = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      renderer.setSize(w, h, false)
      camera.right = w
      camera.bottom = -h
      camera.updateProjectionMatrix()
      dirty = true
    }

    const steel = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.22 })
    const brass = new THREE.MeshStandardMaterial({ color: 0xd4a640, metalness: 1, roughness: 0.3 })
    const tiffin = buildTiffin(steel, brass)
    tiffin.root.rotation.x = 0.42 // tip it toward us so the lid reads
    tiffin.root.scale.setScalar(1.35)
    tiffin.root.visible = false
    scene.add(tiffin.root)

    let dirty = true
    let activeUntil = 0
    let shownTiers = 0
    let wantTiers = 0
    let wantVisible = false
    let pillRect = null
    let flying = 0
    const wake = (ms = 400) => { activeUntil = Math.max(activeUntil, performance.now() + ms); dirty = true }

    // where the tiffin stands: just above the left end of the cart pill
    const anchor = () => {
      const pill = document.querySelector('.ol-pill')
      if (!pill || pill.closest('.is-tucked')) return null
      const r = pill.getBoundingClientRect()
      return { x: r.left + 32, y: r.top - 8, r }
    }

    const setTiers = (n, animate) => {
      n = Math.min(MAX_TIERS, n)
      tiffin.tiers.forEach((tier, k) => {
        const on = k < n
        if (on && !tier.visible) {
          tier.visible = true
          if (animate) gsap.fromTo(tier.scale, { x: 0.3, y: 0.3, z: 0.3 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(2.5)', onUpdate: wake })
          else tier.scale.setScalar(1)
        } else if (!on && tier.visible) {
          tier.visible = false
          tier.scale.setScalar(0.0001)
        }
      })
      tiffin.layout(n)
      shownTiers = n
      wake()
    }

    const land = () => {
      // squash, lid hop, and a new tier if the order grew
      gsap.fromTo(tiffin.squash.scale, { x: 1.12, y: 0.82, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)', onUpdate: wake })
      gsap.fromTo(tiffin.lid.position, { y: tiffin.lid.position.y + 10 }, { y: tiffin.lid.position.y, duration: 0.45, ease: 'bounce.out', onUpdate: wake })
      if (shownTiers < wantTiers) setTiers(shownTiers + 1, true)
    }

    // a bowl flies from (x, y) on screen into the tiffin
    const fly = ({ x, y, id }) => {
      const a = anchor()
      if (!a) { setTimeout(() => fly({ x, y, id }), 60); return } // pill appears on the first add
      flying++
      const bowl = buildBowl(steel, colorFor(id))
      bowl.rotation.x = 0.5
      scene.add(bowl)
      const end = { x: a.x, y: a.y - (Math.max(1, shownTiers) * TIER_H + 34) * 1.35 }
      const peak = Math.min(y, end.y) - 140
      const p = { t: 0 }
      gsap.to(p, {
        t: 1,
        duration: 0.8,
        ease: 'power1.inOut',
        onUpdate: () => {
          const t = p.t
          // quadratic arc: start → above both → tiffin mouth
          const cx = (x + end.x) / 2
          const bx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * end.x
          const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * peak + t * t * end.y
          bowl.position.set(bx, -by, 50)
          bowl.rotation.z = t * Math.PI * 2 * 0.75
          bowl.scale.setScalar(1.4 + Math.sin(t * Math.PI) * 0.8)
          wake()
        },
        onComplete: () => {
          gsap.to(bowl.scale, {
            x: 0.01, y: 0.01, z: 0.01, duration: 0.2, ease: 'power2.in', onUpdate: wake,
            onComplete: () => { scene.remove(bowl); flying--; land() },
          })
          gsap.to(bowl.position, { y: bowl.position.y - 26, duration: 0.18, ease: 'power2.in' })
        },
      })
    }
    const onAdd = (e) => fly(e.detail)
    window.addEventListener('hkk:add', onAdd)

    api.current = {
      setCount: (n, animated) => {
        wantTiers = Math.min(MAX_TIERS, n)
        if (!animated || wantTiers < shownTiers) setTiers(wantTiers, false)
        // grew without a flying bowl (e.g. + inside the cart): just add the tier
        else setTimeout(() => { if (!flying && shownTiers < wantTiers) setTiers(wantTiers, true) }, 120)
        wake()
      },
      setVisible: (v) => { wantVisible = v; wake() },
    }

    size()
    window.addEventListener('resize', size)

    const tick = () => {
      const now = performance.now()
      // follow the pill (it slides up over the menu book)
      const a = wantVisible ? anchor() : null
      const r = a?.r
      if ((r?.top ?? -1) !== (pillRect?.top ?? -1) || (r?.left ?? -1) !== (pillRect?.left ?? -1)) { pillRect = r; dirty = true }
      if (a) tiffin.root.position.set(a.x, -a.y, 0)
      const show = !!a && shownTiers > 0
      if (tiffin.root.visible !== show) { tiffin.root.visible = show; dirty = true }
      if (dirty || now < activeUntil) {
        renderer.render(scene, camera)
        dirty = false
      }
    }
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('hkk:add', onAdd)
      window.removeEventListener('resize', size)
      pmrem.dispose()
      renderer.dispose()
      api.current = null
    }
  }, [])

  // keep tiers / visibility in step with the cart
  const prev = useRef(count)
  useEffect(() => {
    const grew = count > prev.current
    prev.current = count
    // on growth the tier appears when the bowl lands (animated); otherwise snap
    api.current?.setCount(count, grew)
  }, [count])
  useEffect(() => { api.current?.setVisible(count > 0 && !drawerOpen) }, [count, drawerOpen])

  return <canvas className="order-3d" ref={ref} aria-hidden="true" />
}
