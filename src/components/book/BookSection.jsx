import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BOOK, RIBBONS, RESERVE } from '../../content/bookContent.js'
import { Page } from './Pages.jsx'
import Marquee from './Marquee.jsx'
import ReservationSection from './ReservationSection.jsx'
import './book.css'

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

  SCROLL (desktop)
  The whole section is pinned. Each 100vh of scroll moves one spread; when
  the spread index changes, the leaves flip with a real 0.9s tween (not
  scrubbed), then the new spread's text "writes itself in". After the last
  spread, a further 160vh scrubs the transition into the reservation card.

  PHONES (< 768px)
  One page is shown at a time: positions are [spread, left|right] pairs and
  the book slides sideways between them. Only the book is pinned; the
  reservation card follows in normal flow.

  REDUCED MOTION
  No pinning, no flips, no blur: the tabs and arrows swap spreads with a
  short crossfade and everything is visible.
*/

const S = BOOK.spreads.length
const L = S - 1 // leaves that turn

export default function BookSection() {
  const root = useRef(null)
  const cardRef = useRef(null)
  const api = useRef({ go() {}, step() {}, reserve() {}, home() {} })
  const [active, setActive] = useState(0)
  const [tasting, setTasting] = useState(false)

  useLayoutEffect(() => {
    const el = root.current
    const q = gsap.utils.selector(el)
    const leaves = q('.kb-leaf')
    const pageEl = (s, side) => el.querySelector(`.kb-pg[data-spread="${s}"][data-side="${side}"]`)
    const leftOf = (s) => pageEl(s, 'left') // null for the closed cover
    const rightOf = (s) => pageEl(s, 'right')
    const allPages = q('.kb-pg')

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
      gsap.set(t, { opacity: 0, clipPath: 'inset(0 100% 0 0)', filter: 'none', scale: 1 })
      gsap.set(im, { opacity: 0, filter: 'none' })
    }

    let revealTl = null
    const reveal = (s) => {
      const pages = [leftOf(s), rightOf(s)].filter(Boolean)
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

      revealTl.fromTo(pages.flatMap(inkImgs),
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
      // show only the face pointing at the viewer
      faces[i][0].style.visibility = a < 90 ? 'visible' : 'hidden'
      faces[i][1].style.visibility = a < 90 ? 'hidden' : 'visible'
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
        const flow = phone || reduce // card in normal flow, not inside the pinned scene
        const stage = q('.kb-stage')[0]
        const slide = q('.kb-slide')[0]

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
          revealCall = gsap.delayedCall(todo.length ? total - 0.9 * 0.4 : 0, () => reveal(s))
          shown = s
        }

        const goPos = (idx) => {
          if (idx === cur) return
          cur = idx
          const pos = positions[idx]
          flipTo(pos.s)
          // slide with the turning cover (0.9s) or between pages on phones (0.6s)
          gsap.to(slide, { xPercent: xFor(pos), duration: reduce ? 0 : phone ? 0.6 : 0.9, ease: 'power2.inOut', overwrite: true })
          setActive(pos.s)
        }

        if (reduce) {
          allPages.forEach((p) => { p.classList.remove('is-blank'); delete p.dataset.blank })
        } else {
          allPages.forEach((p) => blank(p, true))
        }

        // ---------- the transition into "Book a Table" (desktop only) ----------
        // Progress 0 → 1 is scrubbed by the last 160vh of the pinned scroll.
        let trans = null
        if (!flow) {
          const H = () => window.innerHeight
          trans = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
          trans
            // 0 → .15: the book holds; a red "reserve the tasting" pill fades in above it
            .fromTo(q('.kb-pill'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.15 }, 0)
            // .15 → .55: the book (and tab bar) is pushed up ~75vh and shrinks a little;
            // only its bottom strip and the tabs stay in frame at the top
            .to(q('.kb-bookwrap'), { y: () => -0.75 * H(), scale: 0.9, duration: 0.4, ease: 'power1.inOut' }, 0.15)
            .to(q('.kb-pill'), { autoAlpha: 0, duration: 0.2 }, 0.3) // it rides up with the book, then fades
            .to(q('.kb-head'), { autoAlpha: 0, y: -40, duration: 0.2 }, 0.15)
            .to(q('.kb-thin-bottom'), { autoAlpha: 0, duration: 0.15 }, 0.15)
            // .2 → .6: the dark card rises and tips upright, landing with a slight overshoot
            .fromTo(q('.kb-cardwrap'),
              { y: () => 0.6 * H(), rotationX: 25, autoAlpha: 0 },
              { y: 0, rotationX: 0, autoAlpha: 1, duration: 0.4, ease: 'back.out(1.2)' }, 0.2)
            // .3 → 1: the tilted ribbons slide in from below, behind and under the card
            .fromTo(q('.kb-ribbons'), { y: () => 0.5 * H(), autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out' }, 0.3)
        }

        // ---------- scroll ----------
        let st = null
        let jump = null
        const stepPx = () => window.innerHeight * (phone ? 0.7 : 1)
        const flipLen = () => (positions.length - 1) * stepPx()
        const transLen = () => window.innerHeight * 1.6

        const sync = (self) => {
          const px = self.scroll() - self.start
          goPos(gsap.utils.clamp(0, positions.length - 1, Math.round(px / stepPx())))
          if (trans) {
            const tp = gsap.utils.clamp(0, 1, (px - flipLen()) / transLen())
            gsap.to(trans, { progress: tp, duration: 0.5, ease: 'power2.out', overwrite: true })
          }
        }

        if (!reduce) {
          const pinEl = flow ? stage : el
          st = ScrollTrigger.create({
            trigger: pinEl,
            pin: pinEl,
            start: 'top top',
            end: () => `+=${flipLen() + (flow ? 0 : transLen())}`,
            invalidateOnRefresh: true,
            onUpdate: sync,
            onRefresh: (self) => { trans && trans.invalidate(); sync(self) },
          })
          // write the cover in as the book comes into view
          ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => cur < 0 && goPos(0) })
          // on phones the card simply rises into place
          if (flow) {
            gsap.fromTo(q('.kb-cardwrap'), { y: 80, autoAlpha: 0 }, {
              y: 0, autoAlpha: 1, duration: 0.9, ease: 'back.out(1.2)',
              scrollTrigger: { trigger: q('.kb-res')[0], start: 'top 85%', toggleActions: 'play none none reverse' },
            })
          }
        } else {
          goPos(0)
        }

        // scroll the window to a position (keeps scroll and book in sync)
        const scrollTo = (y) => {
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
          reserve: () => {
            setTasting(true)
            if (flow || !st) cardRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
            else scrollTo(st.end)
          },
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
        book3d.addEventListener('touchstart', onTouchStart, { passive: true })
        book3d.addEventListener('touchend', onTouchEnd, { passive: true })
        stage.addEventListener('wheel', onWheel, { passive: false })

        return () => {
          book3d.removeEventListener('touchstart', onTouchStart)
          book3d.removeEventListener('touchend', onTouchEnd)
          stage.removeEventListener('wheel', onWheel)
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
    }
    document.fonts.ready.then(() => { resplit(); ScrollTrigger.refresh() })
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
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
      revealTl && revealTl.kill()
      mm.revert()
    }
  }, [])

  const onKeyDown = (e) => {
    if (e.target.closest('.rs-card')) return // arrow keys belong to the form there
    if (e.key === 'ArrowRight') { e.preventDefault(); api.current.step(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); api.current.step(-1) }
  }

  const reserve = () => api.current.reserve()

  return (
    <section className="kb" id="menu" ref={root} aria-labelledby="kb-h" onKeyDown={onKeyDown}>
      <div className="kb-stage">
        <header className="kb-head">
          <p className="kb-eyebrow">{BOOK.eyebrow}</p>
          <h2 id="kb-h" className="kb-title">{BOOK.title} <span>{BOOK.titleAccent}</span></h2>
        </header>

        <div className="kb-bookwrap">
          <button type="button" className="kb-pill" onClick={reserve}>{RESERVE.pill}</button>

          <div className="kb-3d" tabIndex={0} aria-label="Menu book. Left and right arrow keys turn the pages.">
            <div className="kb-slide">
              <div className="kb-book">
                <span className="kb-book-shadow kb-book-shadow-l" aria-hidden="true" style={{ transform: `translateZ(${-(L + 2)}px)` }} />
                <span className="kb-book-shadow kb-book-shadow-r" aria-hidden="true" style={{ transform: `translateZ(${-(L + 2)}px)` }} />
                <div className="kb-static kb-static-r">
                  <Page spread={L} side="right" onReserve={reserve} />
                </div>
                {Array.from({ length: L }, (_, i) => (
                  <div className="kb-leaf" key={i}>
                    <div className="kb-face kb-front"><Page spread={i} side="right" onReserve={reserve} /></div>
                    <div className="kb-face kb-back"><Page spread={i + 1} side="left" onReserve={reserve} /></div>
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

        <Marquee className="kb-thin-bottom mq-thin" words={RIBBONS.thin} seconds={30} />
      </div>

      <div className="kb-res" aria-labelledby="rs-h">
        <div className="kb-ribbons" aria-hidden="true">
          <div className="kb-ribbons-tilt">
            <Marquee className="mq-thin mq-dark" words={RIBBONS.thin} reverse seconds={34} />
            <Marquee className="mq-main" words={RIBBONS.main} seconds={25} />
          </div>
        </div>
        <div className="kb-cardwrap">
          <ReservationSection ref={cardRef} tasting={tasting} setTasting={setTasting} onBackToMenu={() => api.current.home()} />
        </div>
      </div>
    </section>
  )
}
