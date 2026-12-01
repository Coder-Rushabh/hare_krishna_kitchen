import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BOOK, RIBBONS } from '../../content/bookContent.js'
import { Page } from './Pages.jsx'
import Marquee from './Marquee.jsx'
import './book.css'
import { getLenis } from '../../smoothScroll.js'

gsap.registerPlugin(ScrollTrigger)

/*
  "Open the Book" → "Book a Table", one pinned scene.

  BOOK MODEL
  A spread is one opening of the book. Spread s shows leftOf(s) | rightOf(s).
  Spread 0 is the closed book: just the front cover, centred on screen.
  Leaf i is one sheet: front = rightOf(i), back = leftOf(i + 1). Leaf 0 is
  the hard cover (front cover / inside welcome page). A leaf turns around
  the spine from rotateY(-2deg) (resting on the right, bent slightly up) to
  rotateY(-178deg) (resting on the left). The last right page never moves.
  Each face is hidden explicitly once its leaf passes 90deg, rather than
  trusting backface-visibility, which some GPUs ignore for layered content.
  Stacking: every leaf carries translateZ(L - i) *inside* its rotation, so
  unturned leaves pile up with leaf 0 on top, and once turned the sign
  flips and the most recently turned leaf sits on top of the left pile.

  SCROLL
  The book is pinned. Each 100vh of scroll moves one spread; when the
  spread index changes, the leaves flip with a real 0.9s tween (not
  scrubbed), then the new spread's text "writes itself in".

  PHONES (< 768px)
  One page is shown at a time: positions are [spread, left|right] pairs and
  the book slides sideways between them.

  REDUCED MOTION
  No pinning, no flips, no blur: the tabs and arrows swap spreads with a
  short crossfade and everything is visible.
*/

const S = BOOK.spreads.length
const L = S - 1 // leaves that turn

export default function BookSection() {
  const root = useRef(null)
  const api = useRef({ go() {}, step() {}, home() {} })
  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    const el = root.current
    const q = gsap.utils.selector(el)
    const leaves = q('.kb-leaf')
    const pageEl = (s, side) => el.querySelector(`.kb-book .kb-pg[data-spread="${s}"][data-side="${side}"]`)
    const leftOf = (s) => pageEl(s, 'left') // null for the closed cover
    const rightOf = (s) => pageEl(s, 'right')
    const allPages = q('.kb-book .kb-pg')
    let gl = null // WebGL page turner (desktop); null = CSS turns only
    const glLeaf = [] // per leaf: this turn is drawn in WebGL

    // ---------- split running text into one element per rendered line ----------
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    const splitLines = () => {
      q('.ink-para').forEach((p) => {
        const words = p.dataset.text.split(' ')
        p.innerHTML = words.map((w) => `<span class="ink-w">${esc(w)}</span>`).join(' ')
        const lines = []
        let top = null
        p.querySelectorAll('.ink-w').forEach((w) => {
          if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop }
          lines[lines.length - 1].push(w.textContent)
        })
        p.innerHTML = lines
          .map((l) => `<span class="ink ink-line" data-g="${p.dataset.g}"><span class="ink-t">${esc(l.join(' '))}</span></span>`)
          .join('')
      })
    }

    // ---------- ink: blank a page / write a spread in ----------
    const inkTexts = (page) => [...page.querySelectorAll('.ink-t')]
    const inkImgs = (page) => [...page.querySelectorAll('.ink-img')]

    const blank = (page, force) => {
      if (page.dataset.blank && !force) return
      page.dataset.blank = '1'
      page.classList.add('is-blank')
      const t = inkTexts(page)
      const im = inkImgs(page)
      gsap.killTweensOf([...t, ...im])
      if (t.length) gsap.set(t, { opacity: 0, clipPath: 'inset(0 100% 0 0)', filter: 'none', scale: 1 })
      if (im.length) gsap.set(im, { opacity: 0, filter: 'none' })
    }

    const unblank = (page) => {
      page.classList.remove('is-blank')
      delete page.dataset.blank
      const t = inkTexts(page)
      const im = inkImgs(page)
      gsap.killTweensOf([...t, ...im])
      if (t.length) gsap.set(t, { clearProps: 'opacity,clipPath,filter,transform' })
      if (im.length) gsap.set(im, { clearProps: 'opacity,filter,transform' })
    }

    let revealTl = null
    const reveal = (s, skip) => {
      const pages = [leftOf(s), rightOf(s)].filter((p) => p && p !== skip)
      revealTl && revealTl.progress(1).kill()
      revealTl = gsap.timeline()
      // Order: images straight away; text by group (headings, items, price,
      // button), keeping page order (left page first) within each group.
      const texts = pages
        .flatMap((p) => inkTexts(p))
        .map((t, i) => ({ t, i, g: +(t.closest('.ink')?.dataset.g || 2) }))
        .sort((a, b) => a.g - b.g || a.i - b.i)
        .map((o) => o.t)
      pages.forEach((p) => { p.classList.remove('is-blank'); delete p.dataset.blank })

      const imgs = pages.flatMap(inkImgs)
      if (imgs.length) revealTl.fromTo(imgs,
        { opacity: 0, filter: 'blur(10px)', scale: 1.04 },
        { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.5, ease: 'power2.out', clearProps: 'filter,transform' }, 0)

      texts.forEach((t, k) => {
        const at = k * 0.03 // 30ms between lines: a full page writes in under a second
        revealTl.fromTo(t,
          { opacity: 0, filter: 'blur(6px)', clipPath: 'inset(0 100% 0 0)' },
          { opacity: 1, filter: 'blur(0px)', clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'power2.out', clearProps: 'filter,clipPath' }, at)
        // the button lands with a small pop
        if (t.hasAttribute('data-pop')) {
          revealTl.fromTo(t, { scale: 0.9 }, { scale: 1.05, duration: 0.15, ease: 'power2.out' }, at + 0.2)
            .to(t, { scale: 1, duration: 0.25, ease: 'power2.inOut', clearProps: 'transform' })
        }
      })
    }

    // ---------- leaves ----------
    const state = leaves.map(() => ({ r: -2 }))
    const shades = leaves.map((_, i) => [rightOf(i).querySelector('.kb-shade'), leftOf(i + 1).querySelector('.kb-shade')])
    const casts = leaves.map((_, i) => [rightOf(i + 1).querySelector('.kb-cast'), leftOf(i)?.querySelector('.kb-cast')])
    const faces = leaves.map((leaf) => [leaf.querySelector('.kb-front'), leaf.querySelector('.kb-back')])
    const shadowL = q('.kb-book-shadow-l')[0]

    const render = (i) => {
      const { r } = state[i]
      const a = -r // 2 → 178
      const m = Math.sin(((a - 2) / 176) * Math.PI) // 0 at rest, 1 when the leaf stands upright
      // curl: a touch of skew and narrowing at the midpoint of the turn
      leaves[i].style.transform = `rotateY(${r}deg) translateZ(${L - i}px) skewY(${(-2 * m).toFixed(3)}deg) scaleX(${(1 - 0.02 * m).toFixed(4)})`
      // mid-turn leaves are drawn by WebGL (real bend); the HTML faces step aside
      const useGL = !!gl && glLeaf[i] && a > 2.5 && a < 177.5
      if (gl) (useGL ? gl.setLeaf(i, r) : gl.hideLeaf(i))
      // show only the face pointing at the viewer
      faces[i][0].style.visibility = !useGL && a < 90 ? 'visible' : 'hidden'
      faces[i][1].style.visibility = !useGL && a >= 90 ? 'visible' : 'hidden'
      // fallback stacking for browsers that flatten 3D (ignored otherwise)
      leaves[i].style.zIndex = a < 90 ? 100 - i : 100 + i
      // the left half of the book only exists once the cover is open
      if (i === 0) shadowL.style.opacity = a < 90 ? 0 : 1
      // the turning face darkens as it nears 90deg
      shades[i][0].style.opacity = a < 90 ? ((a / 90) * 0.5).toFixed(3) : 0
      shades[i][1].style.opacity = a >= 90 ? (((180 - a) / 90) * 0.5).toFixed(3) : 0
      // cast shadow on the page it is leaving / landing on: 0 → .25 → 0
      casts[i][0].style.opacity = a < 90 ? (0.25 * m).toFixed(3) : 0
      if (casts[i][1]) casts[i][1].style.opacity = a >= 90 ? (0.25 * m).toFixed(3) : 0
    }

    const mm = gsap.matchMedia()
    mm.add(
      // `any` always matches: matchMedia only runs the setup when at least one condition is true
      { any: 'all', phone: '(max-width: 767px)', reduce: '(prefers-reduced-motion: reduce)' },
      (ctx) => {
        const { phone, reduce } = ctx.conditions
        const stage = q('.kb-stage')[0]
        const slide = q('.kb-slide')[0]

        // Real bending pages on desktop. Phones keep the CSS turn (page
        // pictures would cost too much memory there).
        // three.js loads on its own after the page is up (code-split), so it never
        // delays the first screen; until it arrives, turns use CSS.
        let glAlive = true
        if (!phone && !reduce) {
          import('../../three/BookGL.js').then(({ BookGL }) => {
            if (!glAlive) return
            try {
              gl = new BookGL({ host: q('.kb-3d')[0], book: q('.kb-book')[0], slide, srcRoot: q('.kb-texsrc')[0], leaves: L })
              gl.layout()
              gl.prefetchAround(Math.max(shown, 0))
            } catch {
              gl = null // no WebGL: CSS turns
            }
          }).catch(() => {})
        }

        // positions the reader can stop at
        const positions = phone
          ? BOOK.spreads.flatMap((_, s) => (s === 0 ? [{ s, side: 'right' }] : [{ s, side: 'left' }, { s, side: 'right' }]))
          : BOOK.spreads.map((_, s) => ({ s, side: null }))

        // Book offset: the closed book (and each right page on phones) is
        // centred by sliding the book a quarter of its width to the left.
        const xFor = (pos) => (phone ? (pos.side === 'left' ? 25 : -25) : pos.s === 0 ? -25 : 0)
        state.forEach((st, i) => { st.r = -2; render(i) })
        gsap.set(slide, { xPercent: -25 })

        let shown = -1 // spread on screen
        let cur = -1 // position index on screen
        let revealCall = null

        // -- flip the book to spread s --
        const flipTo = (s) => {
          if (s === shown) return
          if (reduce) {
            state.forEach((st, i) => { st.r = i < s ? -178 : -2; render(i) })
            gsap.fromTo(q('.kb-book'), { opacity: 0.35 }, { opacity: 1, duration: 0.35, clearProps: 'opacity' })
            shown = s
            return
          }
          // everything except what is on screen now goes blank (ghost text)
          allPages.forEach((p) => { if (+p.dataset.spread !== shown) blank(p) })
          const forward = s > Math.max(shown, 0)
          let todo = leaves.map((_, i) => i).filter((i) => state[i].r !== (i < s ? -178 : -2))
          if (!forward) todo = todo.reverse()
          // WebGL only for leaves whose page pictures are ready (decided once per turn)
          todo.forEach((i) => { glLeaf[i] = !!gl && gl.ready(i) })
          // The page the last leaf lands on was shown fully written as a WebGL
          // picture, so it arrives written; only the uncovered page writes in.
          let landed = null
          const lastLeaf = todo[todo.length - 1]
          if (lastLeaf !== undefined && glLeaf[lastLeaf]) {
            landed = forward ? leftOf(s) : rightOf(s)
            if (landed) unblank(landed)
          }
          todo.forEach((i, k) => {
            gsap.to(state[i], {
              r: i < s ? -178 : -2,
              duration: 0.9,
              delay: k * 0.15,
              ease: 'power2.inOut', // ≈ cubic-bezier(.645,.045,.355,1)
              overwrite: true,
              onUpdate: () => render(i),
            })
          })
          // start writing once the last flip is ~60% done
          const total = todo.length ? (todo.length - 1) * 0.15 + 0.9 : 0
          revealCall && revealCall.kill()
          revealCall = gsap.delayedCall(todo.length ? total - 0.9 * 0.4 : 0, () => reveal(s, landed))
          shown = s
        }

        const goPos = (idx) => {
          if (idx === cur) return
          cur = idx
          const pos = positions[idx]
          flipTo(pos.s)
          gl && gl.prefetchAround(pos.s)
          // slide with the turning cover (0.9s) or between pages on phones (0.6s)
          gsap.to(slide, { xPercent: xFor(pos), duration: reduce ? 0 : phone ? 0.6 : 0.9, ease: 'power2.inOut', overwrite: true })
          setActive(pos.s)
        }

        if (reduce) {
          allPages.forEach((p) => { p.classList.remove('is-blank'); delete p.dataset.blank })
        } else {
          allPages.forEach((p) => blank(p, true))
        }

        // ---------- scroll ----------
        let st = null
        let jump = null
        const stepPx = () => window.innerHeight * (phone ? 0.7 : 1)
        const flipLen = () => (positions.length - 1) * stepPx()
        const holdLen = () => stepPx() * 0.6 // a little extra scroll on the last spread before unpinning

        const sync = (self) => {
          const px = self.scroll() - self.start
          goPos(gsap.utils.clamp(0, positions.length - 1, Math.round(px / stepPx())))
        }

        if (!reduce) {
          st = ScrollTrigger.create({
            trigger: el,
            pin: el,
            start: 'top top',
            end: () => `+=${flipLen() + holdLen()}`,
            invalidateOnRefresh: true,
            onUpdate: sync,
            onRefresh: sync,
          })
          // write the cover in as the book comes into view
          ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => cur < 0 && goPos(0) })
        } else {
          goPos(0)
        }

        // scroll the window to a position (keeps scroll and book in sync)
        const scrollTo = (y) => {
          const lenis = getLenis()
          if (lenis) {
            // `jump` marks a glide in progress so repeated arrow presses keep counting from the target
            jump && jump.kill()
            jump = { kill() {} }
            lenis.scrollTo(y, { duration: Math.min(1.4, 0.5 + Math.abs(y - window.scrollY) / 4000), onComplete: () => { jump = null } })
            return
          }
          const html = document.documentElement
          const proxy = { y: window.scrollY }
          jump && jump.kill()
          html.style.scrollBehavior = 'auto' // CSS smooth scrolling would fight the tween
          jump = gsap.to(proxy, {
            y,
            duration: Math.min(1.4, 0.5 + Math.abs(y - proxy.y) / 4000),
            ease: 'power2.inOut',
            onUpdate: () => window.scrollTo(0, proxy.y),
            onComplete: () => { jump = null; html.style.scrollBehavior = '' },
          })
        }
        let target = 0
        const go = (idx) => {
          idx = gsap.utils.clamp(0, positions.length - 1, idx)
          target = idx
          if (!st) return goPos(idx)
          scrollTo(st.start + idx * stepPx())
        }
        api.current = {
          go: (spread) => go(positions.findIndex((p) => p.s === spread)),
          step: (dir) => go((jump ? target : Math.max(cur, 0)) + dir),
          home: () => go(0),
        }

        // ---------- sideways input: swipe / trackpad / shift+wheel ----------
        const book3d = q('.kb-3d')[0]
        let sx = 0, sy = 0
        const onTouchStart = (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY }
        const onTouchEnd = (e) => {
          const dx = e.changedTouches[0].clientX - sx
          const dy = e.changedTouches[0].clientY - sy
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) api.current.step(dx < 0 ? 1 : -1)
        }
        let acc = 0, lock = 0
        const onWheel = (e) => {
          const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX
          if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return
          e.preventDefault()
          const now = performance.now()
          if (now < lock) return
          acc += dx
          if (Math.abs(acc) > 40) { api.current.step(acc > 0 ? 1 : -1); acc = 0; lock = now + 750 }
        }
        let glTimer = 0
        const onGlResize = () => { clearTimeout(glTimer); glTimer = setTimeout(() => gl && gl.layout(), 150) }
        const onCart = () => { clearTimeout(glTimer); glTimer = setTimeout(() => gl && gl.invalidate(Math.max(shown, 0)), 400) }
        window.addEventListener('resize', onGlResize)
        window.addEventListener('hkk:cart', onCart)

        book3d.addEventListener('touchstart', onTouchStart, { passive: true })
        book3d.addEventListener('touchend', onTouchEnd, { passive: true })
        stage.addEventListener('wheel', onWheel, { passive: false })

        return () => {
          book3d.removeEventListener('touchstart', onTouchStart)
          book3d.removeEventListener('touchend', onTouchEnd)
          stage.removeEventListener('wheel', onWheel)
          window.removeEventListener('resize', onGlResize)
          window.removeEventListener('hkk:cart', onCart)
          clearTimeout(glTimer)
          glAlive = false
          if (gl) { gl.dispose(); gl = null }
          glLeaf.length = 0
          revealCall && revealCall.kill()
          jump && jump.kill()
          document.documentElement.style.scrollBehavior = ''
          state.forEach((s) => gsap.killTweensOf(s))
        }
      },
    )

    // Split lines once the fonts are in (line breaks depend on them), and
    // again when the width changes. Blank pages get their new lines hidden.
    let alive = true
    const resplit = () => {
      if (!alive) return
      splitLines()
      allPages.forEach((p) => { if (p.dataset.blank) blank(p, true) })
      if (gl) { gl.layout(); gl.invalidate(0) }
    }
    document.fonts.ready.then(() => { resplit(); ScrollTrigger.refresh() })

    // Book photos sit on hidden page faces, where lazy loading may never fire.
    // Start loading them as the reader approaches, so no page lands dark.
    const preload = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom+=150%',
      once: true,
      onEnter: () => q('.kb-book img').forEach((img) => { img.loading = 'eager' }),
    })
    let lastW = window.innerWidth
    let timer = 0
    const onResize = () => {
      if (window.innerWidth === lastW) return
      lastW = window.innerWidth
      clearTimeout(timer)
      timer = setTimeout(resplit, 200)
    }
    window.addEventListener('resize', onResize)

    return () => {
      alive = false
      preload.kill()
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
      revealTl && revealTl.kill()
      mm.revert()
    }
  }, [])

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); api.current.step(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); api.current.step(-1) }
  }

  return (
    <section className="kb" id="menu" ref={root} aria-labelledby="kb-h" onKeyDown={onKeyDown}>
      <div className="kb-stage">
        {/* giant faint chapter name behind the book; re-keyed so it fades in on each chapter */}
        <div className="kb-bigword" aria-hidden="true">
          <span key={active}>{BOOK.spreads[active].tab}</span>
        </div>
        <header className="kb-head">
          <p className="kb-eyebrow">{BOOK.eyebrow}</p>
          <h2 id="kb-h" className="kb-title">{BOOK.title} <span>{BOOK.titleAccent}</span></h2>
        </header>

        <div className="kb-bookwrap">
          <div className="kb-3d" tabIndex={0} aria-label="Menu book. Left and right arrow keys turn the pages.">
            <div className="kb-slide">
              <div className="kb-book">
                <span className="kb-book-shadow kb-book-shadow-l" aria-hidden="true" style={{ transform: `translateZ(${-(L + 2)}px)` }} />
                <span className="kb-book-shadow kb-book-shadow-r" aria-hidden="true" style={{ transform: `translateZ(${-(L + 2)}px)` }} />
                <div className="kb-static kb-static-r">
                  <Page spread={L} side="right" />
                </div>
                {Array.from({ length: L }, (_, i) => (
                  <div className="kb-leaf" key={i}>
                    <div className="kb-face kb-front"><Page spread={i} side="right" /></div>
                    <div className="kb-face kb-back"><Page spread={i + 1} side="left" /></div>
                  </div>
                ))}
                <span className="kb-bookmark" aria-hidden="true" style={{ transform: `translateZ(${L + 3}px)` }} />
              </div>
            </div>
          </div>

          <nav className="kb-tabs" aria-label="Menu chapters">
            <button type="button" className="kb-home" onClick={() => api.current.home()} aria-label="Back to the cover">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z" /></svg>
            </button>
            <ul>
              {BOOK.spreads.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={i === active ? 'is-active' : undefined}
                    aria-current={i === active ? 'page' : undefined}
                    onClick={() => api.current.go(i)}
                  >
                    {s.tab}
                  </button>
                </li>
              ))}
            </ul>
            <span className="kb-flag" aria-hidden="true" />
          </nav>
        </div>

        {/* Fully written copies of every page, off-screen and inert: BookGL
            snapshots these into the textures for the bending pages. */}
        <div className="kb-texsrc" aria-hidden="true" ref={(n) => n && n.setAttribute('inert', '')}>
          {BOOK.spreads.flatMap((sp, s) => ['left', 'right'].filter((side) => sp[side]).map((side) => (
            <div className="kb-tex" key={`${s}${side}`}><Page spread={s} side={side} copy /></div>
          )))}
        </div>

        <Marquee className="kb-thin-bottom mq-thin" words={RIBBONS.thin} seconds={30} />
      </div>

    </section>
  )
}
