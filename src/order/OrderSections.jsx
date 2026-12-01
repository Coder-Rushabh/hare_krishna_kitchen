import { useEffect, useState } from 'react'
import { SITE } from '../content/siteConfig.js'
import { useCart, useOrderUi, rupees } from './CartContext.jsx'
import { fmtTime, openStatus, waLink } from './lib.js'
import { WaIcon } from './OrderLayer.jsx'

/* Live "Open now / Closed" badge, refreshed every minute */
export function OpenBadge({ className = '' }) {
  const [s, setS] = useState(openStatus)
  useEffect(() => {
    const id = setInterval(() => setS(openStatus()), 60000)
    return () => clearInterval(id)
  }, [])
  return <span className={`ob ${s.open ? 'is-open' : 'is-closed'} ${className}`}><i aria-hidden="true" />{s.text}</span>
}

/* "Order your way": WhatsApp (main), Swiggy, Zomato */
export function OrderOptions() {
  const { count, total } = useCart()
  const { openDrawer } = useOrderUi()
  const d = SITE.delivery
  return (
    <section className="oo" id="order" aria-labelledby="oo-h" data-ambient>
      <div className="oo-head">
        <p className="oo-eyebrow">Order now</p>
        <h2 id="oo-h">Your food, your way.</h2>
        <OpenBadge />
      </div>
      <div className="oo-grid">
        <div className="oo-card oo-wa">
          <WaIcon className="oo-icon" />
          <h3>Order on WhatsApp</h3>
          <p>Pick dishes from our menu and send the order straight to our kitchen. We confirm on chat and start cooking.</p>
          <ul className="oo-points">
            <li>Delivery in {d.time}</li>
            <li>Minimum order {rupees(d.minOrder)}</li>
            <li>Free delivery above {rupees(d.freeAbove)}</li>
          </ul>
          {count > 0 ? (
            <button type="button" className="oo-btn oo-btn-wa" onClick={openDrawer}>Review my order · {rupees(total)}</button>
          ) : (
            <a className="oo-btn oo-btn-wa" href="#menu">Choose from the menu</a>
          )}
        </div>
        <a className="oo-card oo-app oo-swiggy" href={SITE.swiggy} target="_blank" rel="noreferrer">
          <span className="oo-logo">Swiggy</span>
          <p>Order through the Swiggy app with your saved address and payment.</p>
          <span className="oo-go">Open Swiggy →</span>
        </a>
        <a className="oo-card oo-app oo-zomato" href={SITE.zomato} target="_blank" rel="noreferrer">
          <span className="oo-logo">zomato</span>
          <p>Order through the Zomato app with your saved address and payment.</p>
          <span className="oo-go">Open Zomato →</span>
        </a>
      </div>
    </section>
  )
}

/* Hours, delivery area, address and contact */
export function KitchenInfo() {
  const d = SITE.delivery
  return (
    <section className="ki" id="visit" aria-labelledby="ki-h" data-ambient>
      <h2 id="ki-h">Find the kitchen</h2>
      <div className="ki-grid">
        <div className="ki-block">
          <h3>Hours</h3>
          <OpenBadge />
          <ul className="ki-hours">
            {SITE.hours.map((h) => (
              <li key={h.label}><span>{h.label}</span><b>{fmtTime(h.open)} – {fmtTime(h.close)}</b></li>
            ))}
          </ul>
          <p className="ki-small">{SITE.closedDays.length ? 'Closed on ' + SITE.closedDays.map((x) => ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][x]).join(', ') : 'Open every day'}</p>
        </div>
        <div className="ki-block">
          <h3>We deliver to</h3>
          <ul className="ki-areas">{d.areas.map((a) => <li key={a}>{a}</li>)}</ul>
          <p className="ki-small">
            {d.time} · minimum {rupees(d.minOrder)} · {rupees(d.fee)} delivery, free above {rupees(d.freeAbove)}.
            Not on the list? <a href={waLink(`Hi ${SITE.name}! Do you deliver to my area?`)} target="_blank" rel="noreferrer">Ask us on WhatsApp</a>.
          </p>
        </div>
        <div className="ki-block">
          <h3>Visit or call</h3>
          <p className="ki-address">{SITE.address}</p>
          <div className="ki-links">
            <a href={SITE.mapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a>
            <a href={`tel:+${SITE.whatsapp}`}>Call {SITE.phoneDisplay}</a>
            <a href={waLink(`Hi ${SITE.name}!`)} target="_blank" rel="noreferrer">WhatsApp us</a>
            <a href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a>
          </div>
        </div>
      </div>
    </section>
  )
}
