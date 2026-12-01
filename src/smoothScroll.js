import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/*
  Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger (pins,
  scrubs) and Lenis share one clock and never drift apart.

  - Skipped for people who ask for reduced motion.
  - Touch devices keep native scrolling (Lenis default), which feels right on phones.
  - `anchors: true` makes links like href="#menu" glide instead of jump.
  - Add `data-lenis-prevent` to anything with its own scroll (drawers, lists).
*/
let lenis = null

export function startSmoothScroll() {
  if (lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return lenis
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo out
    anchors: { offset: 0 },
    autoRaf: false,
  })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export const getLenis = () => lenis
