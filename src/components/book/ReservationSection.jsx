import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RESERVE } from '../../content/bookContent.js'

/*
  "Book a Table" card: hero photo + live ticket on the left, booking form
  on the right. Every choice updates the ticket immediately.
*/

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function nextDays(n) {
  const out = []
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  for (let i = 0; i < n; i++) {
    out.push({
      key: d.toISOString().slice(0, 10),
      day: d.getDate(),
      wd: i === 0 ? 'Today' : WD[d.getDay()],
      label: `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`,
    })
    d.setDate(d.getDate() + 1)
  }
  return out
}

/* A row of chips with one yellow highlight that slides to the chosen chip */
function ChipRow({ label, items, value, onChange, render, className = '' }) {
  const row = useRef(null)
  const hl = useRef(null)

  const place = () => {
    const btn = row.current?.querySelector('[aria-pressed="true"]')
    if (!btn) return
    const s = hl.current.style
    s.width = `${btn.offsetWidth}px`
    s.height = `${btn.offsetHeight}px`
    s.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`
  }
  useLayoutEffect(place, [value, items])
  useEffect(() => {
    const ro = new ResizeObserver(place)
    ro.observe(row.current)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="rs-field">
      <p className="rs-label" id={`rs-${label}`}>{label}</p>
      <div className={`rs-chips ${className}`} ref={row} role="group" aria-labelledby={`rs-${label}`}>
        <span className="rs-hl" ref={hl} aria-hidden="true" />
        {items.map((it) => (
          <button
            key={it.key}
            type="button"
            className="rs-chip"
            aria-pressed={it.key === value}
            onClick={() => onChange(it.key)}
          >
            {render(it)}
          </button>
        ))}
      </div>
    </div>
  )
}

/* Ticket value that flips in whenever it changes */
const Flip = ({ v }) => <span className="rs-flip" key={v}>{v}</span>

function Barcode() {
  const bars = [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 1, 1, 2, 1]
  let x = 0
  return (
    <svg className="rs-barcode" viewBox="0 0 40 64" aria-hidden="true">
      {bars.map((w, i) => {
        const r = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="64" /> : null
        x += w
        return r
      })}
    </svg>
  )
}

const ReservationSection = forwardRef(function ReservationSection({ tasting, setTasting, onBackToMenu }, ref) {
  const days = useMemo(() => nextDays(RESERVE.days), [])
  const [date, setDate] = useState(days[0].key)
  const [time, setTime] = useState(RESERVE.defaultTime)
  const [place, setPlace] = useState(RESERVE.places[0].id)
  const [guests, setGuests] = useState({ n: 2, prev: null, dir: 1, id: 0 })
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState({ state: 'idle', msg: '' })

  const placeObj = RESERVE.places.find((p) => p.id === place)
  const dayObj = days.find((d) => d.key === date)

  // Hero photos: the chosen area's photo first, then the mood shots.
  const photos = useMemo(
    () => (placeObj.img ? [placeObj.img, ...RESERVE.heroPhotos] : RESERVE.heroPhotos),
    [placeObj],
  )
  const [hero, setHero] = useState(0)
  useEffect(() => { setHero(0) }, [place])
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setHero((h) => (h + 1) % photos.length), 4000)
    return () => clearInterval(id)
  }, [photos, place])

  const step = (d) => setGuests((g) => {
    const n = Math.min(RESERVE.maxGuests, Math.max(1, g.n + d))
    return n === g.n ? g : { n, prev: g.n, dir: d, id: g.id + 1 }
  })

  const digits = phone.replace(/\D/g, '')
  const summary = [
    tasting ? `Pre-order ₹${(RESERVE.tastingPrice * guests.n).toLocaleString('en-IN')}` : 'No pre-order',
    tasting ? `${guests.n} × Thali tasting` : `${guests.n} guest${guests.n > 1 ? 's' : ''}`,
    phone || 'Phone',
    name || 'Name',
  ].join(' · ')

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setStatus({ state: 'error', msg: 'Add the name for the booking.' })
    if (digits.length < 10) return setStatus({ state: 'error', msg: 'Add a phone number we can call to confirm.' })
    setStatus({ state: 'sending', msg: '' })
    try {
      await RESERVE.onReserve({
        date, dateLabel: dayObj.label, time, place: placeObj.label, guests: guests.n,
        name: name.trim(), phone: phone.trim(), tasting,
      })
      setStatus({ state: 'done', msg: 'Request sent. We will call you to confirm your table.' })
    } catch {
      setStatus({ state: 'error', msg: 'That did not go through. Please try again or call us.' })
    }
  }

  return (
    <div className="rs-card" ref={ref}>
      <div className="rs-noise" aria-hidden="true" />

      {/* ---- left: hero photo + live ticket ---- */}
      <div className="rs-hero">
        {photos.map((src, i) => (
          <img key={src} src={src} alt="" loading="lazy" className={i === hero ? 'is-on' : undefined} />
        ))}
        <div className="rs-dots" aria-hidden="true">
          {photos.map((src, i) => <span key={src} className={i === hero ? 'is-on' : undefined} />)}
        </div>
        <div className={`rs-ticket ${status.state === 'done' ? 'is-done' : ''}`} aria-live="polite">
          <div className="rs-ticket-main">
            <p className="rs-ticket-h">Your table</p>
            <dl className="rs-ticket-grid">
              <div><dt>Date</dt><dd><Flip v={dayObj.label} /></dd></div>
              <div><dt>Time</dt><dd><Flip v={time} /></dd></div>
              <div><dt>Guests</dt><dd><Flip v={String(guests.n)} /></dd></div>
              <div><dt>Where</dt><dd><Flip v={placeObj.label} /></dd></div>
            </dl>
          </div>
          <Barcode />
          {status.state === 'done' && <span className="rs-stamp">Requested</span>}
        </div>
      </div>

      {/* ---- right: the form ---- */}
      <form className="rs-form" onSubmit={submit} noValidate>
        <div className="rs-head">
          <h2 className="rs-title" id="rs-h">{RESERVE.title} <span>{RESERVE.titleAccent}</span></h2>
          <p className="rs-eyebrow">{RESERVE.eyebrow}</p>
        </div>

        <ChipRow
          label="Date"
          className="rs-dates"
          items={days}
          value={date}
          onChange={setDate}
          render={(d) => (<><b>{d.day}</b><small>{d.wd}</small></>)}
        />
        <ChipRow
          label="Time"
          className="rs-times"
          items={RESERVE.times.map((t) => ({ key: t }))}
          value={time}
          onChange={setTime}
          render={(t) => t.key}
        />

        <div className="rs-field">
          <p className="rs-label" id="rs-where">Where</p>
          <div className="rs-places" role="group" aria-labelledby="rs-where">
            {RESERVE.places.map((p) => (
              <button
                key={p.id}
                type="button"
                className="rs-place"
                aria-pressed={p.id === place}
                onClick={() => setPlace(p.id)}
              >
                <span className="rs-place-img">
                  {p.img ? <img src={p.img} alt="" loading="lazy" /> : <span className="rs-place-glyph">{p.glyph}</span>}
                </span>
                <span className="rs-place-label">{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rs-row">
          <div className="rs-field">
            <p className="rs-label" id="rs-guests">Guests</p>
            <div className="rs-stepper" role="group" aria-labelledby="rs-guests">
              <button type="button" onClick={() => step(-1)} aria-label="Fewer guests" disabled={guests.n <= 1}>–</button>
              <span className="rs-roll" aria-live="polite">
                {guests.prev !== null && (
                  <span key={`o${guests.id}`} className={`rs-roll-n out ${guests.dir > 0 ? 'up' : 'down'}`} aria-hidden="true">{guests.prev}</span>
                )}
                <span key={`n${guests.id}`} className={`rs-roll-n in ${guests.dir > 0 ? 'up' : 'down'}`}>{guests.n}</span>
              </span>
              <button type="button" onClick={() => step(1)} aria-label="More guests" disabled={guests.n >= RESERVE.maxGuests}>+</button>
            </div>
          </div>
          <label className="rs-toggle">
            <input type="checkbox" checked={tasting} onChange={(e) => setTasting(e.target.checked)} />
            <span className="rs-toggle-ui" aria-hidden="true" />
            <span>Pre-order the Thali Tasting <small>₹{RESERVE.tastingPrice} / guest</small></span>
          </label>
        </div>

        <div className="rs-row rs-inputs">
          <label className="rs-input">
            <span className="rs-label">Name</span>
            <input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </label>
          <label className="rs-input">
            <span className="rs-label">Phone</span>
            <input type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91" />
          </label>
        </div>

        <p className="rs-summary">{summary}</p>
        {status.msg && <p className={`rs-msg is-${status.state}`} role="status">{status.msg}</p>}

        <div className="rs-ctas">
          <button type="submit" className="rs-cta" disabled={status.state === 'sending'}>
            {status.state === 'done' ? 'Request sent ✓' : 'Reserve my table →'}
          </button>
          <button type="button" className="rs-ghost" onClick={onBackToMenu}>Back to the menu</button>
        </div>
      </form>
    </div>
  )
})

export default ReservationSection
