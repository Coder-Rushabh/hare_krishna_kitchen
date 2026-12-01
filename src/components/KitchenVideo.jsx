import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Picture from './Picture.jsx'
import AddButton from '../order/AddButton.jsx'
import { rupees, slug } from '../order/CartContext.jsx'
import Marquee from './book/Marquee.jsx'
import './KitchenVideo.css'

gsap.registerPlugin(ScrollTrigger)

/*
  "The kitchen": a dark panel with a looping tadka video behind the
  headline, and a row of dish cards that overlap its bottom edge.

  Video: Pixabay #51690 "Meal, Seasoning, Cuisine" by arpan_bhatia
  (Pixabay Content License, free for commercial use, no credit needed),
  re-encoded to 720p without sound: public/videos/tadka-720.{webm,mp4}.

  - The video only loads when the section is close, and only plays while
    it is on screen. Reduced motion shows the still poster instead.
  - Scroll: the panel opens out from a slightly inset frame, the copy
    rises in, and the cards follow in a stagger.
  - Cards add to the WhatsApp order like the menu's "+" buttons.

  Dish names, badges and prices below are demo data.
*/

const CARDS = [
  { name: 'Farsan Party Box', badge: "Chef's pick", tone: 'yellow', img: '/images/jain/dhokla.webp', meta: 'Khaman, khandvi, patra · serves 4', price: 449 },
  { name: 'Dal Dhokli Bowl', badge: 'Signature', tone: 'yellow', img: '/images/jain/dal-dhokli.webp', meta: 'Sweet-sour dal, wheat dumplings · serves 1', price: 180 },
  { name: 'Kadhi Khichdi Combo', badge: 'Jain friendly', tone: 'green', img: '/images/jain/kadhi.webp', meta: 'Kadhi, khichdi, papad · serves 1', price: 220 },
  { name: 'Mithai Platter for Two', badge: 'For sharing', tone: 'yellow', img: '/images/jain/shrikhand.webp', meta: 'Shrikhand, puran poli, halwa · serves 2', price: 299 },
]

const TICKER = ['Fresh tadka, every order', 'Ghee where it belongs', 'Jain on request', 'Cooked after you order', 'Order on WhatsApp']

export default function KitchenVideo() {
  const root = useRef(null)
  const video = useRef(null)

  // Load the video near the viewport; play only while visible
  useEffect(() => {
    const v = video.current
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let loaded = false
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!loaded) {
          v.querySelectorAll('source[data-src]').forEach((s) => { s.src = s.dataset.src })
          v.load()
          loaded = true
        }
        v.play().catch(() => {})
      } else if (loaded) {
        v.pause()
      }
    }, { rootMargin: '300px 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context((self) => {
      const q = self.selector
      // the frame opens out as the section scrolls in (scrubbed)
      gsap.fromTo(q('.kv-panel'),
        { clipPath: 'inset(7% 5% 7% 5% round 36px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: q('.kv-panel')[0], start: 'top 95%', end: 'top 35%', scrub: 0.6 } })
      // copy rises in once
      // explicit end values (fromTo): under StrictMode the effect runs twice, and a
      // plain from() could read a half-reset pose as its target
      gsap.fromTo(q('.kv-copy > *'), { y: 36, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.09,
        scrollTrigger: { trigger: q('.kv-panel')[0], start: 'top 70%' },
      })
      // cards follow in a stagger
      gsap.fromTo(q('.kv-card'), { y: 80, opacity: 0, rotation: (i) => (i % 2 ? 2 : -2) }, {
        y: 0, opacity: 1, rotation: 0, duration: 0.9, ease: 'back.out(1.4)', stagger: 0.1,
        scrollTrigger: { trigger: q('.kv-cards')[0], start: 'top 90%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section className="kv" id="kitchen" ref={root} aria-labelledby="kv-h">
      <div className="kv-panel">
        <video
          ref={video}
          className="kv-video"
          muted
          loop
          playsInline
          preload="none"
          poster="/videos/tadka-poster.jpg"
          aria-hidden="true"
        >
          <source data-src="/videos/tadka-720.webm" type="video/webm" />
          <source data-src="/videos/tadka-720.mp4" type="video/mp4" />
        </video>
        <div className="kv-shade" aria-hidden="true" />

        <div className="kv-copy">
          <p className="kv-eyebrow"><span aria-hidden="true" />The kitchen</p>
          <h2 id="kv-h" className="kv-title">
            Slow tadka, real ghee,<br /><em>honest</em> food.
          </h2>
          <p className="kv-text">
            No shortcuts, no reheating. Cumin crackles in hot ghee, rotis come straight off the tawa,
            and nothing is cooked until you order.
          </p>
          <a className="kv-btn" href="#menu">See the menu <span aria-hidden="true">→</span></a>
          <p className="kv-mark"><b>01</b> <i aria-hidden="true" /> Fresh tadka, every order</p>
        </div>
      </div>

      <ul className="kv-cards">
        {CARDS.map((c) => (
          <li className="kv-card" key={c.name}>
            <div className="kv-card-img">
              <Picture src={c.img} alt={c.name} sizes="(max-width: 700px) 80vw, 300px" />
              <span className={`kv-badge is-${c.tone}`}>{c.badge}</span>
            </div>
            <div className="kv-card-body">
              <h3>{c.name}</h3>
              <p>{c.meta}</p>
              <div className="kv-card-foot">
                <b>{rupees(c.price)}</b>
                <AddButton item={{ id: `spot-${slug(c.name)}`, name: c.name, price: c.price }} className="ab-kv" />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Marquee className="kv-ticker mq-thin" words={TICKER} seconds={28} />
    </section>
  )
}
