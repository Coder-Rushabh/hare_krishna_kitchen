import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Marquee from './book/Marquee.jsx'
import { Sources, srcSets, useLoaded } from './Picture.jsx'
import { OrderNowButton } from '../order/OrderLayer.jsx'

gsap.registerPlugin(ScrollTrigger)

/*
  HeroAnimation: a pinned, scroll-scrubbed kitchen-to-hero sequence.

  On load  the kitchen fades in (wall, food, cabinets in their original places)
  Scroll:
    scene 2  the food layer comes forward over the counter, grows and turns
    scene 3  it grows to fill the frame while the kitchen dissolves to a gradient
    scene 4  the thali rotates like a turntable
    scene 5  it glides to the right, still turning, and the copy appears
  Rotation only happens while scrolling; it never spins on its own.

  Two nested elements so motions never fight:
    .ha-food       position + scale   (scrubbed by scroll)
    .ha-food-turn  rotation           (scrubbed by scroll)

  The food is one combined image, so it moves as one layer. Individual dish
  images could later sit beside .ha-food with their own tweens in the timeline.
*/

const IMG = {
  wall: { src: '/images/wall.png', w: 1672, h: 941 },
  food: { src: '/images/thali-full.png', w: 1261, h: 1247 },
  kitchen: { src: '/images/kitchen.png', w: 2138, h: 735 },
}

// What each layer's width is on screen, so the browser picks a srcset file that
// is big enough (see LAYOUTS / measure): the scene is 75vh wide on portrait
// screens and max(100vw, 178vh) on wide ones; the kitchen is 2.3 scenes wide on
// portrait; the thali is scaled up to about twice the viewport width.
const SIZES = {
  wall: '(max-aspect-ratio: 1/1) 75vh, (max-aspect-ratio: 16/9) 178vh, 100vw',
  kitchen: '(max-aspect-ratio: 1/1) 173vh, (max-aspect-ratio: 16/9) 178vh, 100vw',
  food: '200vw',
}

/*
  One hero layer, shown progressively instead of behind a loader:
  a ~1 KB pre-blurred copy (.ha-lqip) paints straight away with the same classes,
  so GSAP positions and animates it exactly like the real image; the sharp
  AVIF/WebP fades in over it once it arrives, then the blurred copy is hidden.
*/
function HeroImg({ src, className, sizes, alt = '', priority }) {
  const s = srcSets(src)
  const { ref, loaded, onLoad, onError } = useLoaded()
  return (
    <>
      {s && <img className={`${className} ha-lqip ${loaded ? 'is-done' : ''}`} src={s.m.lqip} alt="" aria-hidden="true" />}
      <picture>
        <Sources src={src} sizes={sizes} />
        <img
          ref={ref}
          className={`${className} ${loaded ? 'is-in' : 'is-wait'}`}
          src={src}
          alt={alt}
          width={s?.m.w}
          height={s?.m.h}
          decoding="async"
          fetchpriority={priority ? 'high' : undefined}
          onLoad={onLoad}
          onError={onError}
        />
      </picture>
    </>
  )
}

// Centre and diameter of the round thali board inside the food image (fractions).
// The food rotates around this point; the side dishes ring it and turn with it.
const BOARD = { cx: 0.505, cy: 0.497, d: 0.519 }

// Measured from the images: where the wall meets the floor (fraction of wall
// height) and where the main cabinet run touches the floor (fraction of cabinet height).
const FLOOR_SEAM = 0.8385
const CABINET_BASE = 0.8395

// Size poses by the whole food image width; converted to board diameter.
const img = (w) => w * BOARD.d

// How long the pinned section lasts, in viewport heights of scrolling.
const SCROLL_LENGTH = 8

// Left-side text in the final half-thali stretch. The first is the page's h1;
// the rest swap in one after another as the visitor keeps scrolling.
const SLIDES = [
  { title: 'Home food, made every day.',
    body: 'Dal, sabzi, phulkas and rice cooked fresh in the Hare Krishna Kitchen, the way a home kitchen does it.' },
  { title: 'Dal, sabzi, roti. Just like home.',
    body: 'Dal tempered in ghee, sabzi that changes with the market, phulkas straight off the tawa.' },
  { title: 'Build the plate you want.',
    body: 'Pick your dal, sabzi, rice and roti. We cook your thali fresh and send it out hot.' },
  { title: 'Save room for something sweet.',
    body: 'Finish with a warm gulab jamun, soaked in syrup the way it should be.' },
]
// Handwritten labels pinned to bowls in the food image (x, y = bowl centre as
// a fraction of the image). They turn with the thali but their text is
// counter-rotated every frame so it always reads upright. `steam` adds
// rising wisps above the bowl.
const TAGS = [
  { name: 'Bhindi masala', x: 0.30, y: 0.17 },
  { name: 'Gulab jamun', x: 0.47, y: 0.10 },
  { name: 'Aloo gobi', x: 0.67, y: 0.14, steam: true },
  { name: 'Jeera aloo', x: 0.80, y: 0.23 },
  { name: 'Paneer butter masala', x: 0.89, y: 0.33, steam: true },
  { name: 'Fresh phulkas', x: 0.88, y: 0.53, steam: true },
  { name: 'Jeera rice', x: 0.82, y: 0.71, steam: true },
  { name: 'Matar gobi', x: 0.66, y: 0.82 },
  { name: 'Dal tadka', x: 0.34, y: 0.83, steam: true },
  { name: 'Kachumber salad', x: 0.19, y: 0.71 },
  { name: 'Steamed rice', x: 0.12, y: 0.51, steam: true },
]

// Short facts under the buttons
const FACTS = ['Pure veg', 'Jain on request', 'Cooked after you order', 'Delivered hot']

// Words on the red ribbon along the bottom of the hero
const RIBBON = ['Hare Krishna Kitchen', 'Fresh phulkas off the tawa', 'Dal tempered in ghee', 'Jain on request', 'Cooked after you order']

// Scroll units between text changes (the whole timeline is ~19 units over SCROLL_LENGTH screens)
const SLIDE_GAP = 2.2

// Final pose: the thali's centre sits on the screen edge so only half shows.
// Desktop: on the right edge, sized to stop short of the copy column.
const wideFinal = (vw, vh) => {
  const copyRight = Math.min(520, vw * 0.4) + vw * 0.06 + 40
  return { cx: vw, cy: vh * 0.5, d: img(Math.min(vh * 2.3, (vw - copyRight - 30) * 2)) }
}
// Mobile: on the bottom edge, below the copy.
const tallFinal = (vw, vh) => ({ cx: vw * 0.5, cy: vh, d: img(Math.min(vw * 1.9, (vh - 300) * 2)) })

// Composition per viewport shape. Fractions of the "scene": a box with the wall
// photo's aspect ratio that covers the viewport.
const LAYOUTS = {
  wide: {
    sceneAR: IMG.wall.w / IMG.wall.h,
    food: { left: 0.345, top: 0.015, width: 0.31 },
    kitchen: { left: 0, width: 1 },
    big: (vw, vh) => ({ cx: vw * 0.5, cy: vh * 0.5, d: img(Math.min(vw * 1.0, vh * 1.45)) }),
    final: wideFinal,
  },
  tall: {
    sceneAR: 0.75,
    food: { left: 0.19, top: 0.12, width: 0.62 },
    kitchen: { left: -0.82, width: 2.3 },
    big: (vw, vh) => ({ cx: vw * 0.5, cy: vh * 0.5, d: img(Math.min(vw * 1.3, vh * 0.62)) }),
    final: tallFinal,
  },
}

function measure() {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const L = vw / vh < 1 ? LAYOUTS.tall : LAYOUTS.wide
  const sw = Math.max(vw, vh * L.sceneAR)
  const sh = sw / L.sceneAR
  const sx = (vw - sw) / 2
  const sy = (vh - sh) / 2

  const fw = sw * L.food.width
  const fh = (fw * IMG.food.h) / IMG.food.w
  const fx = sx + sw * L.food.left
  const fy = sy + sh * L.food.top

  const kw = sw * L.kitchen.width
  const kh = (kw * IMG.kitchen.h) / IMG.kitchen.w
  const kx = sx + sw * L.kitchen.left
  // Stand the cabinets on the floor: their base line meets the wall/floor seam
  // (a few px of overlap so no strip of wall shows between them)
  const ky = sy + sh * FLOOR_SEAM - kh * CABINET_BASE + 4

  // board centre at rest, in viewport px
  const bx = fx + fw * BOARD.cx
  const by = fy + fh * BOARD.cy
  const boardPx = fw * BOARD.d
  const toPose = ({ cx, cy, d }) => ({ x: cx - bx, y: cy - by, scale: d / boardPx })

  // Countertop line in viewport px (the counter edge sits at ~43.5% of the cabinet image)
  const counterY = ky + kh * 0.435

  return {
    vh,
    counterY,
    // y offset that parks the food just below the counter line, hidden behind the cabinets
    hideY: counterY - fy + 12,
    scene: { left: sx, top: sy, width: sw, height: sh },
    food: { left: fx, top: fy, width: fw, height: fh },
    kitchen: { left: kx, top: ky, width: kw, height: kh },
    forward: { x: (vw / 2 - bx) * 0.3, y: (vh * 0.45 - by) * 0.3, scale: 1.35 },
    big: toPose(L.big(vw, vh)),
    final: toPose(L.final(vw, vh)),
  }
}

export default function HeroAnimation() {
  const root = useRef(null)

  useLayoutEffect(() => {
    const el = root.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const origin = `${BOARD.cx * 100}% ${BOARD.cy * 100}%`
    let m = measure()

    const ctx = gsap.context((self) => {
      const q = self.selector
      const stage = q('.ha-stage')
      const wall = q('.ha-wall')
      const kitchen = q('.ha-kitchen')
      const foodLayer = q('.ha-food-layer')
      const food = q('.ha-food')
      const turn = q('.ha-food-turn')
      const spin = q('.ha-food-spin')
      const intro = q('.ha-intro > *')
      const ctas = q('.ha-ctas')
      const facts = q('.ha-facts')
      const ribbon = q('.ha-ribbon')
      const tagParts = q('.ha-tag-dot, .ha-tag-line, .ha-tag-label')
      const steam = q('.ha-steam')

      // Keep the labels upright and at a constant size on screen: undo the
      // thali's rotation (turn + spin) and scale on every frame.
      const tagIns = q('.ha-tag-in')
      const upright = () => {
        const r = gsap.getProperty(turn[0], 'rotation') + gsap.getProperty(spin[0], 'rotation')
        const s = gsap.getProperty(food[0], 'scale') || 1
        const t = `rotate(${-r}deg) scale(${1 / s})`
        for (const e of tagIns) e.style.transform = t
      }
      gsap.ticker.add(upright)

      // Hides everything in the food layer below the countertop, so the thali
      // can rise "out of" the cabinets instead of showing on the floor beneath them.
      const counterClip = () => `inset(0px 0px ${Math.max(0, m.vh - m.counterY)}px 0px)`

      // Size and position every layer in px from the shared layout math
      const place = () => {
        m = measure()
        gsap.set(wall, m.scene)
        gsap.set(food, { ...m.food, transformOrigin: origin })
        gsap.set([turn, spin], { transformOrigin: origin })
        gsap.set(kitchen, { ...m.kitchen, transformOrigin: '50% 100%' })
      }
      place()
      ScrollTrigger.addEventListener('refreshInit', place)

      // One master timeline, scrubbed by scroll. Units are arbitrary (total ~11.5).
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })

      // Scene 1b: intro text on the wall lifts away; the thali rises from
      // behind the blue cabinets up onto the wall (clipped at the counter line)
      tl.set(foodLayer, { zIndex: 2, clipPath: () => counterClip() }, 0)
        .to(intro, { opacity: 0, y: -50, duration: 1.1, stagger: 0.08, ease: 'power1.in' }, 0)
        .fromTo(food, { y: () => m.hideY }, { y: 0, duration: 2, ease: 'power2.out' }, 0.3)

      // Scene 2: food comes forward over the counter, grows and turns slightly
      const S2 = 2.5
      tl.set(foodLayer, { zIndex: 4, clipPath: 'inset(0px 0px 0px 0px)' }, S2)
        .to(food, { x: () => m.forward.x, y: () => m.forward.y, scale: () => m.forward.scale,
          filter: 'drop-shadow(0px 30px 40px rgba(40,20,5,0.35))', duration: 2 }, S2)
        .to(turn, { rotation: -10, duration: 2 }, S2)
        .to(kitchen, { scale: 0.97, duration: 2 }, S2)
        // Depth of field: the kitchen behind blurs as the thali comes forward
        // (wall scales up slightly so the blurred edges never show)
        .fromTo([wall, kitchen], { filter: 'blur(0px)' }, { filter: 'blur(10px)', duration: 2.4, ease: 'power1.inOut' }, S2)
        .to(wall, { scale: 1.04, duration: 2.4 }, S2)

      // Scene 3: thali takes over, kitchen dissolves into the gradient
      tl.to(food, { x: () => m.big.x, y: () => m.big.y, scale: () => m.big.scale, duration: 2 }, S2 + 2)
        .to([wall, kitchen], { opacity: 0, duration: 2.6, ease: 'sine.inOut' }, S2 + 2.2)
        .to(kitchen, { y: 60, duration: 2.6, ease: 'sine.in' }, S2 + 2.2)

      // Scene 4: turntable, rotation follows the scroll only
      tl.to(turn, { rotation: 80, duration: 2, ease: 'power1.in' }, S2 + 4)

      // Scene 5: glide to the right edge (half thali), copy appears
      tl.to(food, { x: () => m.final.x, y: () => m.final.y, scale: () => m.final.scale, duration: 2, ease: 'power3.inOut' }, S2 + 6)
        .to(turn, { rotation: 180, duration: 2, ease: 'none' }, S2 + 6)
        .fromTo([...q('.ha-slide')[0].children, ctas, facts], { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.2 }, S2 + 6.8)
        // dish labels fade in as the thali settles; the ribbon slides up from the bottom edge
        .fromTo(tagParts, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' }, S2 + 7)
        .fromTo(ribbon, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'power3.out' }, S2 + 7)

      // steam starts rising once the thali has taken over the screen
      tl.fromTo(steam, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power1.inOut' }, S2 + 2.4)

      // Final stretch: the half thali keeps turning while the left-side text
      // changes every SLIDE_GAP units of scroll
      const slides = q('.ha-slide')
      const S5 = S2 + 8
      slides.slice(1).forEach((slide, i) => {
        const at = S5 + 1 + i * SLIDE_GAP
        tl.to(slides[i].children, { opacity: 0, y: -28, duration: 0.6, stagger: 0.06, ease: 'power2.in' }, at)
          .fromTo(slide.children, { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, at + 0.55)
      })
      const end = S5 + 1 + (slides.length - 1) * SLIDE_GAP + 0.5
      tl.to(turn, { rotation: 180 + (end - S5) * 55, duration: end - S5, ease: 'none' }, S5)

      if (reduced) {
        tl.progress(1).pause()
        gsap.set(stage, { autoAlpha: 1 })
        return () => gsap.ticker.remove(upright)
      }

      const main = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: () => `+=${window.innerHeight * SCROLL_LENGTH}`,
        pin: true,
        scrub: 0.8,
        animation: tl,
        invalidateOnRefresh: true,
      })

      // After unpinning, keep turning while the hero scrolls out of view
      gsap.to(spin, {
        rotation: 70,
        ease: 'none',
        scrollTrigger: {
          start: () => main.end,
          end: () => main.end + window.innerHeight,
          scrub: 0.8,
        },
      })

      // Scene 1 needs no loader or fade-in: index.html already painted the
      // blurred wall and intro line before the JS arrived, the stage takes over
      // with the same blurred previews, and each layer sharpens as its full
      // image lands (HeroImg).

      return () => {
        ScrollTrigger.removeEventListener('refreshInit', place)
        gsap.ticker.remove(upright)
      }
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <section className="ha" ref={root} aria-label="Hare Krishna Kitchen">
      <div className="ha-bg" aria-hidden="true" />
      <div className="ha-stage">
        <HeroImg className="ha-layer ha-wall" src={IMG.wall.src} sizes={SIZES.wall} priority />
        <div className="ha-intro">
          <p className="ha-intro-title">Something good<br />is cooking.</p>
          <p className="ha-intro-sub">Home-style Indian thalis from the Hare Krishna Kitchen stove.</p>
        </div>
        <div className="ha-food-layer">
          <div className="ha-layer ha-food">
            <div className="ha-food-turn">
              <HeroImg
                className="ha-food-spin"
                src={IMG.food.src}
                sizes={SIZES.food}
                alt="A full Indian thali with dal, paneer, bhindi, aloo gobi, rice, rotis, raita and gulab jamun"
              />
              {/* labels + steam: same box and rotation as the food image */}
              <div className="ha-food-spin ha-tags" aria-hidden="true">
                {TAGS.map((t) => (
                  <span className="ha-tag" key={t.name} style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%` }}>
                    <span className="ha-tag-in">
                      {t.steam && <span className="ha-steam"><i /><i /><i /></span>}
                      <span className="ha-tag-dot" />
                      <span className="ha-tag-line" />
                      <span className="ha-tag-label">{t.name}</span>
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        <HeroImg className="ha-layer ha-kitchen" src={IMG.kitchen.src} sizes={SIZES.kitchen} />
      </div>

      <div className="ha-copy">
        <div className="ha-slides">
          {SLIDES.map((s, i) => {
            const Title = i === 0 ? 'h1' : 'h2'
            return (
              <div className="ha-slide" key={s.title}>
                <Title className="ha-title">{s.title}</Title>
                <p>{s.body}</p>
              </div>
            )
          })}
        </div>
        <div className="ha-ctas">
          <OrderNowButton className="btn">Order now</OrderNowButton>
          <a href="#menu" className="btn btn-ghost">See the menu</a>
        </div>
        <ul className="ha-facts">
          {FACTS.map((f) => <li key={f}>{f}</li>)}
        </ul>
      </div>

      <Marquee className="ha-ribbon mq-thin" words={RIBBON} seconds={32} />
    </section>
  )
}
