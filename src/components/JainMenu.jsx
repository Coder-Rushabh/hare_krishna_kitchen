import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AddButton from '../order/AddButton.jsx'
import { slug } from '../order/CartContext.jsx'
import Picture from './Picture.jsx'

gsap.registerPlugin(ScrollTrigger)

/*
  JainMenu: a pinned section where tilted dish cards travel sideways as the
  visitor scrolls, over a huge faint word that drifts the other way.

  Photos: Wikimedia Commons (licences in CREDITS below, shown in the section).
*/

const DISHES = [
  { name: 'Khaman Dhokla', img: '/images/jain/dhokla.webp', note: 'Steamed, soft, tempered with mustard seed', price: 90 },
  { name: 'Khandvi', img: '/images/jain/khandvi.webp', note: 'Silky gram-flour rolls with coconut', price: 110 },
  { name: 'Dal Dhokli', img: '/images/jain/dal-dhokli.webp', note: 'Wheat dumplings simmered in sweet-sour dal', price: 180 },
  { name: 'Kadhi', img: '/images/jain/kadhi.webp', note: 'Yogurt curry, gently spiced', price: 130 },
  { name: 'Puran Poli', img: '/images/jain/puran-poli.webp', note: 'Sweet lentil flatbread with ghee', price: 120 },
  { name: 'Kesar Shrikhand', img: '/images/jain/shrikhand.webp', note: 'Hung curd, saffron and pistachio', price: 110 },
  { name: 'Moong Dal Halwa', img: '/images/jain/moong-dal-halwa.webp', note: 'Slow-roasted in ghee', price: 140 },
]

// Resting tilt and vertical offset per card, so the row feels hand-placed
const TILT = [-3, 2.5, -1.5, 3, -2.5, 1.5, -3]
const DROP = [0, 56, 10, 70, 4, 48, 16]

const CREDITS = [
  ['Khaman Dhokla', 'Sushant savla', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Khaman_Dhokla_-_1.jpg'],
  ['Khandvi', 'Geeta ram2003', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Khandvi_presentation.jpg'],
  ['Dal Dhokli', 'KartikMistry', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Dal_Dhokali.jpg'],
  ['Kadhi', 'Nizil Shah', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Gujarati_Kadhi_in_Brass_bowl_01.jpg'],
  ['Puran Poli', 'Pratha Bopche', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Puran_Poli_with_Ghee.jpg'],
  ['Shrikhand', 'Miansari66', 'CC0', 'https://commons.wikimedia.org/wiki/File:Shrikhand.JPG'],
  ['Moong Dal Halwa', 'Miansari66', 'CC0', 'https://commons.wikimedia.org/wiki/File:Moong_Dal_Ka_Halwa.JPG'],
]

export default function JainMenu() {
  const root = useRef(null)

  useLayoutEffect(() => {
    const el = root.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('jm-static') // falls back to a native horizontal scroller
      return
    }

    const ctx = gsap.context((self) => {
      const q = self.selector
      const track = q('.jm-track')[0]
      const cards = q('.jm-card')
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth)

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${distance() + window.innerHeight * 0.4}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      })

      tl.to(track, { x: () => -distance(), duration: 1 }, 0)
        .fromTo(q('.jm-bigword'), { xPercent: 0 }, { xPercent: -28, duration: 1 }, 0)

      // Cards sway a little as they travel (tilt eases toward the opposite side)
      cards.forEach((card, i) => {
        tl.fromTo(card, { rotation: TILT[i] }, { rotation: -TILT[i] * 0.6, duration: 1 }, 0)
      })

      // 1. Pop-in: each card springs up into place as it enters from the right
      q('.jm-pop').forEach((pop, i) => {
        gsap.fromTo(pop,
          { y: 140, scale: 0.82, rotation: i % 2 ? -7 : 7, opacity: 0 },
          {
            y: 0, scale: 1, rotation: 0, opacity: 1, duration: 1, ease: 'back.out(2.2)',
            scrollTrigger: {
              trigger: cards[i],
              containerAnimation: tl,
              start: 'left 98%',
              toggleActions: 'play none none reverse',
            },
          })
      })

      // 2. Scroll wobble: each card hangs on a small spring. Scroll speed pulls
      //    it (lean + dip); when scrolling stops the spring bounces it back.
      //    Springs get slightly softer along the row, so cards move out of step.
      const clamp = gsap.utils.clamp(-1, 1)
      let speed = 0 // smoothed, normalised scroll speed -1..1
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: () => `+=${distance() + window.innerHeight * 0.4}`,
        onUpdate: (st) => { speed = clamp(st.getVelocity() / 900) },
      })
      const springs = q('.jm-inner').map((node, i) => ({
        node, r: 0, vr: 0, y: 0, vy: 0, k: Math.max(0.07, 0.15 - i * 0.012),
        set: gsap.quickSetter(node, 'css'),
      }))
      const tick = () => {
        speed *= 0.9 // let go when the wheel stops
        const tr = -speed * 8
        const ty = Math.abs(speed) * 40
        for (const s of springs) {
          s.vr = (s.vr + (tr - s.r) * s.k) * 0.84
          s.vy = (s.vy + (ty - s.y) * s.k) * 0.84
          s.r += s.vr
          s.y += s.vy
          s.set({ rotation: s.r, y: s.y, skewX: s.r * 0.45 })
        }
      }
      gsap.ticker.add(tick)
      return () => gsap.ticker.remove(tick)
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <>
    <section className="jm" id="jain" ref={root} aria-labelledby="jm-h">
      <div className="jm-bigword" aria-hidden="true">JAIN THALI JAIN THALI</div>

      <header className="jm-head">
        <p className="jm-eyebrow">The Jain kitchen at Hare Krishna Kitchen</p>
        <h2 id="jm-h" className="jm-title">
          No onion. No garlic.
          <br />
          All flavour.
        </h2>
      </header>

      <div className="jm-viewport">
        <ol className="jm-track">
          {DISHES.map((d, i) => (
            <li
              key={d.name}
              className="jm-card"
              style={{ '--tilt': `${TILT[i]}deg`, '--drop': `${DROP[i]}px` }}
            >
              {/* jm-card: travel sway · jm-pop: entrance spring · jm-inner: scroll wobble */}
              <div className="jm-pop">
                <div className="jm-inner">
                  <span className="jm-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <figure className="jm-photo">
                    <Picture src={d.img} alt={d.name} sizes="(max-aspect-ratio: 1/1) min(68vw, 40vh), min(26vw, 40vh)" />
                    <figcaption>
                      <span className="jm-name">{d.name}</span>
                      <span className="jm-note">{d.note}</span>
                      <span className="jm-buy">
                        <b>₹{d.price}</b>
                        <AddButton item={{ id: `jain-${slug(d.name)}`, name: `${d.name} (Jain)`, price: d.price }} className="ab-card" />
                      </span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>

      <p className="jm-credits">
        Photos via Wikimedia Commons:{' '}
        {CREDITS.map(([dish, who, lic, url], i) => (
          <span key={dish}>
            <a href={url} target="_blank" rel="noreferrer">{dish}</a> by {who} ({lic})
            {i < CREDITS.length - 1 ? ', ' : '.'}
          </span>
        ))}
      </p>
    </>
  )
}
