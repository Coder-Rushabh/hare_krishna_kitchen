import { SITE } from '../content/siteConfig.js'
import { useCart, useOrderUi, rupees } from '../order/CartContext.jsx'
import { fmtTime, waLink } from '../order/lib.js'
import { WaIcon } from '../order/OrderLayer.jsx'
import { OpenBadge } from '../order/OrderSections.jsx'
import DeliveryScooter from './DeliveryScooter.jsx'

/*
  Site footer:
    top     brand + Pure veg / Jain badges · order buttons (WhatsApp, Swiggy, Zomato, and
            "View order" when the cart has items, since the floating buttons tuck away here)
    columns hours (live badge) · delivery · explore links · find us (map + socials)
    payment badges, legal block (business details, FSSAI, policies), copyright
    a giant wordmark to close the page
  All values come from src/content/siteConfig.js.
*/

const LINKS = [
  ['The menu', '#menu'],
  ['Jain kitchen', '#jain'],
  ['Order online', '#order'],
  ['Find us', '#visit'],
  ['How it works', '#steps'],
]

const Icon = {
  instagram: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" /></svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" /></svg>
  ),
  youtube: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" /></svg>
  ),
}

function ViewOrder() {
  const { count, total } = useCart()
  const { openDrawer } = useOrderUi()
  if (!count) return null
  return (
    <button type="button" className="ft-order" onClick={openDrawer}>
      <span className="ft-order-n">{count}</span> View my order · {rupees(total)}
    </button>
  )
}

/* Simple drawn map tile (no third-party embed): roads, a river and a pin */
function MapTile() {
  return (
    <a className="ft-map" href={SITE.mapUrl} target="_blank" rel="noreferrer" aria-label={`Open ${SITE.address} in Google Maps`}>
      <svg viewBox="0 0 240 130" aria-hidden="true">
        <rect width="240" height="130" fill="#6b3a1e" />
        <path d="M-10 92 C 50 70, 90 120, 150 96 S 230 70, 260 84" stroke="#4f7fb3" strokeWidth="10" fill="none" opacity="0.55" />
        <g stroke="#8a5530" strokeWidth="7" fill="none" strokeLinecap="round">
          <path d="M0 40 H240" /><path d="M70 0 V130" /><path d="M170 0 V130" /><path d="M0 0 L120 130" />
        </g>
        <g stroke="#a86c40" strokeWidth="2.5" fill="none">
          <path d="M20 0 V130" /><path d="M120 0 V60" /><path d="M200 60 H240" /><path d="M0 110 H60" />
        </g>
        <g transform="translate(120 46)">
          <ellipse cx="0" cy="30" rx="10" ry="3.5" fill="#000" opacity="0.25" />
          <path d="M0 30 C -4 20 -14 12 -14 0 a14 14 0 0 1 28 0 c0 12 -10 20 -14 30z" fill="#e3a92b" />
          <circle cx="0" cy="0" r="5.5" fill="#5a2f17" />
        </g>
      </svg>
      <span>Open in Google Maps →</span>
    </a>
  )
}

export default function SiteFooter() {
  const d = SITE.delivery
  const socials = ['instagram', 'facebook', 'youtube'].filter((k) => SITE[k])
  const year = new Date().getFullYear()

  return (
    <footer className="footer" id="footer">
      <DeliveryScooter />

      <div className="ft-top">
        <div className="ft-brand">
          <span className="footer-name">{SITE.name}</span>
          <span>Home-style Indian food</span>
          <ul className="ft-marks">
            <li className="ft-veg"><i aria-hidden="true" /> Pure veg</li>
            <li>Jain on request</li>
          </ul>
        </div>
        <div className="ft-cta">
          <ViewOrder />
          <a className="ft-wa" href={waLink(`Hi ${SITE.name}! I'd like to order.`)} target="_blank" rel="noreferrer">
            <WaIcon className="ft-wa-i" /> Order on WhatsApp
          </a>
          <a className="ft-app ft-swiggy" href={SITE.swiggy} target="_blank" rel="noreferrer">Swiggy</a>
          <a className="ft-app ft-zomato" href={SITE.zomato} target="_blank" rel="noreferrer">Zomato</a>
        </div>
      </div>

      <div className="ft-cols">
        <section aria-labelledby="ft-hours">
          <h3 id="ft-hours">Hours</h3>
          <OpenBadge className="ft-badge" />
          <ul className="ft-hours">
            {SITE.hours.map((h) => (
              <li key={h.label}><span>{h.label}</span><b>{fmtTime(h.open)} – {fmtTime(h.close)}</b></li>
            ))}
          </ul>
          <p className="ft-small">{SITE.closedDays.length ? 'Closed some days, see Find us' : 'Open every day'}</p>
        </section>

        <section aria-labelledby="ft-delivery">
          <h3 id="ft-delivery">Delivery</h3>
          <p className="ft-areas">{d.areas.join(' · ')}</p>
          <p className="ft-small">
            {d.time} · minimum {rupees(d.minOrder)} · {rupees(d.fee)} delivery, free above {rupees(d.freeAbove)}
          </p>
          <p className="ft-small">Pickup available during opening hours.</p>
        </section>

        <nav aria-labelledby="ft-explore">
          <h3 id="ft-explore">Explore</h3>
          <ul className="ft-links">
            {LINKS.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
          </ul>
        </nav>

        <section aria-labelledby="ft-find">
          <h3 id="ft-find">Find us</h3>
          <MapTile />
          <p className="ft-small">{SITE.address}</p>
          <p className="ft-small"><a href={`tel:+${SITE.whatsapp}`}>{SITE.phoneDisplay}</a></p>
          {socials.length > 0 && (
            <ul className="ft-social">
              {socials.map((k) => (
                <li key={k}>
                  <a href={SITE[k]} target="_blank" rel="noreferrer" aria-label={k[0].toUpperCase() + k.slice(1)}>{Icon[k]}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {SITE.paymentMethods?.length > 0 && (
        <div className="ft-pay">
          <span>We accept</span>
          <ul>{SITE.paymentMethods.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}

      <div className="footer-legal">
        <p>
          {SITE.legalName} · {SITE.address} · {SITE.phoneDisplay} · <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <br />
          FSSAI licence no. {SITE.fssai}{SITE.gstin && <> · GSTIN {SITE.gstin}</>}
        </p>
        <nav aria-label="Policies">
          <a href="/legal.html#privacy">Privacy</a>
          <a href="/legal.html#terms">Terms</a>
          <a href="/legal.html#refunds">Refunds</a>
          <a href="/legal.html#credits">Credits</a>
        </nav>
      </div>

      <p className="ft-copy">© {year} {SITE.name} · Made with ghee and love</p>
      <p className="ft-giant" aria-hidden="true">{SITE.name}</p>
    </footer>
  )
}
