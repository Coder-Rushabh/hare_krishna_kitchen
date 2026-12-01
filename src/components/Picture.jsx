import { useEffect, useRef, useState } from 'react'
import { IMAGES } from '../content/images.js'

/*
  Picture: every photo on the site goes through this.
    - AVIF first, WebP fallback, the original file last (<picture>)
    - srcset at several widths + `sizes`, so phones download small files
    - width/height from the real image, so nothing jumps while it loads
    - lazy by default; pass priority for above-the-fold images
    - while loading: a ~1 KB blurred preview of the photo plus a shimmer
      (skeleton), then the sharp photo fades in over it

  The variants come from scripts/build-images.py (src/content/images.js).
  An image missing from that list still renders as a plain <img>.
*/

export function srcSets(src) {
  const m = IMAGES[src]
  if (!m) return null
  const set = (ext) => m.widths.map((w) => `${m.base}/${w}.${ext} ${w}w`).join(', ')
  return { m, avif: set('avif'), webp: set('webp') }
}

/* Plain <picture> for places that position the <img> themselves (the hero). */
export function Sources({ src, sizes }) {
  const s = srcSets(src)
  if (!s) return null
  return (
    <>
      <source type="image/avif" srcSet={s.avif} sizes={sizes} />
      <source type="image/webp" srcSet={s.webp} sizes={sizes} />
    </>
  )
}

/* true once the <img> has loaded (also when it was already cached) */
export function useLoaded() {
  const ref = useRef(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    const img = ref.current
    if (img?.complete && img.naturalWidth) setLoaded(true)
  }, [])
  return { ref, loaded, onLoad: () => setLoaded(true), onError: () => setLoaded(true) }
}

export default function Picture({
  src,
  alt = '',
  sizes = '100vw',
  className = '',
  priority = false,
  placeholder = true,
  ...imgProps
}) {
  const s = srcSets(src)
  const { ref, loaded, onLoad, onError } = useLoaded()
  const show = placeholder && s && !loaded

  return (
    <span
      className={`pic ${show ? 'is-loading' : ''} ${loaded ? 'is-loaded' : ''} ${className}`}
      style={show ? { '--lqip': `url("${s.m.lqip}")` } : undefined}
    >
      <picture>
        {s && <Sources src={src} sizes={sizes} />}
        <img
          ref={ref}
          src={src}
          alt={alt}
          width={s?.m.w}
          height={s?.m.h}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          // lowercase: React 18 doesn't know the camelCase prop yet
          fetchpriority={priority ? 'high' : undefined}
          onLoad={onLoad}
          onError={onError}
          {...imgProps}
        />
      </picture>
    </span>
  )
}
