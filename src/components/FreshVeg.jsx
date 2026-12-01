import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Picture from './Picture.jsx'
import { OrderNowButton } from '../order/OrderLayer.jsx'

gsap.registerPlugin(ScrollTrigger)

/*
  FreshVeg: a fan of tilted dish photos over the headline "Cooked fresh.
  Pure veg, always." The cards all hang from one point far below the section
  (transform-origin), so rotating each one lays them on an arc. As the section
  scrolls into view the fan opens from a tight stack to the full arc.
*/

const CARDS = [
  { img: '/images/jain/kadhi.webp', name: 'Kadhi' },
  { img: '/images/jain/khandvi.webp', name: 'Khandvi' },
  { img: '/images/jain/dhokla.webp', name: 'Khaman dhokla' },
  { img: '/images/jain/dal-dhokli.webp', name: 'Dal dhokli' },
  { img: '/images/jain/puran-poli.webp', name: 'Puran poli' },
  { img: '/images/jain/shrikhand.webp', name: 'Kesar shrikhand' },
  { img: '/images/jain/moong-dal-halwa.webp', name: 'Moong dal halwa' },
]
const MID = (CARDS.length - 1) / 2

const PROMISES = ['No meat, no eggs, ever', 'Cooked after you order', 'Sabzi from the day’s market', 'Jain on request']

/* The Indian vegetarian mark: green square, green dot */
function VegMark({ className }) {
  return (
    <svg className={className} viewBox="0 0 20 20" aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="10" cy="10" r="4.6" fill="currentColor" />
    </svg>
  )
}

export default function FreshVeg() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context((self) => {
      const cards = self.selector('.fv-card')
      // open the fan: from a tight stack to each card's resting angle (--a)
      gsap.fromTo(cards,
        { '--open': 0.12, y: 60, opacity: 0.6 },
        {
          '--open': 1, y: 0, opacity: 1, ease: 'power2.out',
          scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 20%', scrub: 0.6 },
        })
      gsap.from(self.selector('.fv-copy > *'), {
        opacity: 0, y: 24, duration: 0.8, stagger: 0.1, ease: 'power3.out',
        scrollTrigger: { trigger: self.selector('.fv-copy')[0], start: 'top 85%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section className="fv" ref={root} aria-labelledby="fv-h">
      <span className="fv-orn fv-orn-l" aria-hidden="true" />
      <span className="fv-orn fv-orn-r" aria-hidden="true" />

      <ul className="fv-fan">
        {CARDS.map((c, i) => (
          <li key={c.name} className={`fv-card ${i === MID ? 'is-mid' : ''}`} style={{ '--i': i - MID, zIndex: 10 - Math.abs(i - MID) }}>
            {/* li: scroll lift (GSAP) · fv-tilt: its place on the arc (CSS) */}
            <div className="fv-tilt">
              <Picture className="fv-photo" src={c.img} alt={c.name} sizes="(max-width: 700px) 42vw, min(19vw, 280px)" />
              <span className="fv-label" aria-hidden="true">{c.name}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="fv-copy">
        <p className="fv-eyebrow"><VegMark className="fv-veg" /> 100% pure vegetarian kitchen</p>
        <h2 id="fv-h" className="fv-title">
          Cooked fresh. <em>Pure veg,</em> always.
        </h2>
        <p className="fv-sub">
          Nothing waits under a heat lamp. Your dal is tempered and your phulkas are rolled
          after you order, in a kitchen where meat and eggs never come through the door.
        </p>
        <ul className="fv-promises">
          {PROMISES.map((p) => <li key={p}><VegMark className="fv-veg" /> {p}</li>)}
        </ul>
        <div className="fv-cta">
          <OrderNowButton className="btn">Order fresh</OrderNowButton>
          <a href="#menu" className="btn btn-ghost">See the menu</a>
        </div>
      </div>
    </section>
  )
}
