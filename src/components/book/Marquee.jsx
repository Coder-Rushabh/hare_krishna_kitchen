import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/*
  Endless ribbon of words. The content is rendered twice and the track
  slides by exactly one copy (-50%), so the loop is seamless.

  All ribbons on the page share one speed boost: scrolling adds
  |velocity| x 0.5 (in px/ms terms) to their speed, which then eases back.
*/

const live = new Set() // running marquee tweens
let boost = 0
let wired = false

function wireBoost() {
  if (wired) return
  wired = true
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => { boost = Math.max(boost, Math.min(4, (Math.abs(self.getVelocity()) / 1000) * 0.5)) },
  })
  gsap.ticker.add(() => {
    boost *= 0.94 // ease back to normal speed
    for (const t of live) t.timeScale(1 + boost)
  })
}

export default function Marquee({ words, reverse = false, seconds = 25, className = '' }) {
  const track = useRef(null)

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    wireBoost()
    const t = gsap.fromTo(
      track.current,
      { xPercent: reverse ? -50 : 0 },
      { xPercent: reverse ? 0 : -50, duration: seconds, ease: 'none', repeat: -1 },
    )
    live.add(t)
    return () => { live.delete(t); t.kill() }
  }, [reverse, seconds])

  const run = (copy) => (
    <span className="mq-run" aria-hidden={copy ? 'true' : undefined} key={copy}>
      {words.map((w) => (
        <span key={w} className="mq-item">{w}<span className="mq-sep" aria-hidden="true">◆</span></span>
      ))}
    </span>
  )

  return (
    <div className={`mq ${className}`}>
      <div className="mq-track" ref={track}>
        {/* enough copies to cover very wide screens; the loop moves by half */}
        {run(0)}{run(1)}{run(2)}{run(3)}
      </div>
    </div>
  )
}
