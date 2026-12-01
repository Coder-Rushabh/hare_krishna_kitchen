import { useEffect, useRef, useState } from 'react'
import { SITE } from '../content/siteConfig.js'
import { useCart, useOrderUi, rupees } from './CartContext.jsx'
import { deliveryFee, orderMessage, waLink, savedDetails, saveDetails, forgetDetails } from './lib.js'
import './order.css'

/*
  Everything that floats above the page:
    - WhatsApp button + cart pill (bottom right)
    - Cart drawer: quantities, delivery/pickup, details, "Send on WhatsApp"
    - "How would you like to order?" sheet: WhatsApp / Swiggy / Zomato
*/

export function WaIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path fill="currentColor" d="M16 3C8.8 3 3 8.6 3 15.6c0 2.5.8 4.9 2.1 6.9L3.6 29l6.8-1.8c1.7.9 3.6 1.3 5.6 1.3 7.2 0 13-5.6 13-12.6S23.2 3 16 3zm0 23.2c-1.8 0-3.6-.5-5.1-1.4l-.4-.2-4 1.1 1.1-3.8-.3-.4c-1-1.6-1.6-3.5-1.6-5.4C5.7 9.9 10.3 5.4 16 5.4s10.3 4.5 10.3 10.2S21.7 26.2 16 26.2zm5.7-7.6c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1c-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.4z" />
    </svg>
  )
}

/* Modal panel: closes on Esc and backdrop click, focuses itself, restores focus */
function Panel({ open, onClose, className, labelledBy, children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    ref.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [open, onClose])
  return (
    <div className={`ol-backdrop ${open ? 'is-open' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()} aria-hidden={!open}>
      <div className={`ol-panel ${className}`} data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} ref={ref}>
        {open && children}
      </div>
    </div>
  )
}

function AppButtons({ small }) {
  return (
    <div className={`ol-apps ${small ? 'is-small' : ''}`}>
      <a className="ol-app ol-swiggy" href={SITE.swiggy} target="_blank" rel="noreferrer">Swiggy</a>
      <a className="ol-app ol-zomato" href={SITE.zomato} target="_blank" rel="noreferrer">Zomato</a>
    </div>
  )
}

const EMPTY = { name: '', phone: '', address: '', note: '' }

function CartDrawer() {
  const { items, count, total, setQty, clear } = useCart()
  const { drawerOpen, closeDrawer } = useOrderUi()
  const [mode, setMode] = useState('delivery')
  // Details stay in this browser only, and only if the customer ticks
  // "Remember"; they expire after SITE.privacy.rememberDays (see savedDetails).
  const [form, setForm] = useState(() => savedDetails() || EMPTY)
  const [remember, setRemember] = useState(() => !!savedDetails())
  const [agreed, setAgreed] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (remember) saveDetails(form)
    else forgetDetails()
  }, [form, remember])
  useEffect(() => { if (!drawerOpen) setErr('') }, [drawerOpen])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const d = SITE.delivery
  const fee = mode === 'delivery' ? deliveryFee(total) : 0
  const short = mode === 'delivery' && total < d.minOrder

  const send = () => {
    if (!count) return setErr('Your order is empty. Add a few dishes from the menu first.')
    if (short) return setErr(`Delivery orders start at ${rupees(d.minOrder)}. Add ${rupees(d.minOrder - total)} more, or choose pickup.`)
    if (!form.name.trim()) return setErr('Add your name so we know who the order is for.')
    if (mode === 'delivery' && !form.address.trim()) return setErr('Add the delivery address.')
    if (!agreed) return setErr('Please tick the box to agree to our Terms and Privacy Policy.')
    setErr('')
    window.open(waLink(orderMessage({ items, total, mode, ...form, agreed: true })), '_blank', 'noopener')
  }

  return (
    <Panel open={drawerOpen} onClose={closeDrawer} className="ol-drawer" labelledBy="ol-cart-h">
      <header className="ol-head">
        <h2 id="ol-cart-h">Your order</h2>
        <button type="button" className="ol-x" onClick={closeDrawer} aria-label="Close">×</button>
      </header>

      <div className="ol-body">
        {count === 0 ? (
          <div className="ol-empty">
            <p>Nothing here yet.</p>
            <p>Tap <b>+</b> next to any dish in the menu to add it.</p>
            <a href="#menu" className="btn btn-small" onClick={closeDrawer}>Open the menu</a>
          </div>
        ) : (
          <>
            <ul className="ol-items">
              {items.map((i) => (
                <li key={i.id}>
                  <div className="ol-item-name">{i.name}<small>{rupees(i.price)} each</small></div>
                  <span className="ab ab-step">
                    <button type="button" onClick={() => setQty(i.id, i.qty - 1)} aria-label={`One less ${i.name}`}>–</button>
                    <span className="ab-n">{i.qty}</span>
                    <button type="button" onClick={() => setQty(i.id, i.qty + 1)} aria-label={`One more ${i.name}`}>+</button>
                  </span>
                  <span className="ol-item-sum">{rupees(i.qty * i.price)}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="ol-clear" onClick={clear}>Clear order</button>

            <div className="ol-mode" role="radiogroup" aria-label="Delivery or pickup">
              {['delivery', 'pickup'].map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => setMode(m)}>
                  {m === 'delivery' ? '🛵 Delivery' : '🥡 Pickup'}
                </button>
              ))}
            </div>

            <div className="ol-fields">
              <label>Name<input value={form.name} onChange={set('name')} autoComplete="name" placeholder="Your name" /></label>
              <label>Phone (optional)<input value={form.phone} onChange={set('phone')} type="tel" autoComplete="tel" placeholder="+91" /></label>
              {mode === 'delivery' && (
                <label>Delivery address<textarea value={form.address} onChange={set('address')} autoComplete="street-address" rows={2} placeholder="House, street, area" /></label>
              )}
              <label>Note for the kitchen (optional)<input value={form.note} onChange={set('note')} placeholder="e.g. make it Jain, less spicy" /></label>
            </div>

            <div className="ol-consent">
              <label className="ol-check">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>Remember my details on this device for {SITE.privacy.rememberDays} days</span>
              </label>
              {remember && (
                <button type="button" className="ol-forget" onClick={() => { setRemember(false); setForm(EMPTY) }}>
                  Forget my details now
                </button>
              )}
              <label className="ol-check">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                <span>
                  I am 18 or older (or a parent/guardian is placing this order) and I agree to the{' '}
                  <a href="/legal.html#terms" target="_blank" rel="noreferrer">Terms</a>,{' '}
                  <a href="/legal.html#refunds" target="_blank" rel="noreferrer">Refund Policy</a> and{' '}
                  <a href="/legal.html#privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.
                </span>
              </label>
            </div>
          </>
        )}
      </div>

      {count > 0 && (
        <footer className="ol-foot">
          <dl className="ol-totals">
            <div><dt>Items</dt><dd>{rupees(total)}</dd></div>
            {mode === 'delivery' && <div><dt>Delivery</dt><dd>{fee ? rupees(fee) : 'Free'}</dd></div>}
            <div className="ol-grand"><dt>Total</dt><dd>{rupees(total + fee)}</dd></div>
          </dl>
          {mode === 'delivery' && fee > 0 && total >= d.minOrder && (
            <p className="ol-hint">Free delivery above {rupees(d.freeAbove)}</p>
          )}
          {err && <p className="ol-err" role="alert">{err}</p>}
          <button type="button" className="ol-send" onClick={send}>
            <WaIcon className="ol-wa-i" /> Send order on WhatsApp
          </button>
          <p className="ol-or">Prefer an app?</p>
          <AppButtons small />
        </footer>
      )}
    </Panel>
  )
}

function OrderSheet() {
  const { count } = useCart()
  const { sheetOpen, closeSheet, openDrawer } = useOrderUi()
  const goMenu = () => {
    closeSheet()
    if (count) openDrawer()
    else document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <Panel open={sheetOpen} onClose={closeSheet} className="ol-sheet" labelledBy="ol-sheet-h">
      <header className="ol-head">
        <h2 id="ol-sheet-h">How would you like to order?</h2>
        <button type="button" className="ol-x" onClick={closeSheet} aria-label="Close">×</button>
      </header>
      <div className="ol-choices">
        <button type="button" className="ol-choice ol-choice-wa" onClick={goMenu}>
          <WaIcon className="ol-choice-i" />
          <span>
            <b>Order on WhatsApp</b>
            <small>{count ? `Review your ${count} item${count > 1 ? 's' : ''} and send` : 'Pick dishes from our menu, we cook it fresh'}</small>
          </span>
          <em>Direct to our kitchen</em>
        </button>
        <a className="ol-choice ol-choice-swiggy" href={SITE.swiggy} target="_blank" rel="noreferrer">
          <span className="ol-choice-i">S</span>
          <span><b>Order on Swiggy</b><small>Opens our Swiggy page</small></span>
        </a>
        <a className="ol-choice ol-choice-zomato" href={SITE.zomato} target="_blank" rel="noreferrer">
          <span className="ol-choice-i">Z</span>
          <span><b>Order on Zomato</b><small>Opens our Zomato page</small></span>
        </a>
      </div>
      <a className="ol-chat" href={waLink(`Hi ${SITE.name}!`)} target="_blank" rel="noreferrer">Just have a question? Chat with us on WhatsApp</a>
    </Panel>
  )
}

/* Floating WhatsApp button + cart pill. On phones they lift above the
   menu book's tab bar while that section is on screen. */
function Floaters() {
  const { count, total } = useCart()
  const { openDrawer } = useOrderUi()
  const [overBook, setOverBook] = useState(false)
  const [overFooter, setOverFooter] = useState(false)
  const [bump, setBump] = useState(0)
  const prev = useRef(count)
  useEffect(() => {
    if (count > prev.current) setBump((b) => b + 1)
    prev.current = count
  }, [count])
  useEffect(() => {
    const el = document.getElementById('menu')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOverBook(e.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // The footer has its own WhatsApp / "View order" buttons, so the floating
  // ones step aside there instead of covering footer content.
  useEffect(() => {
    const el = document.getElementById('footer')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOverFooter(e.isIntersecting), { rootMargin: '0px 0px -60px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div className={`ol-float ${overBook ? 'is-over-book' : ''} ${overFooter ? 'is-tucked' : ''}`} inert={overFooter ? '' : undefined}>
      {count > 0 && (
        <button type="button" className="ol-pill" key={bump} onClick={openDrawer}>
          <span className="ol-pill-n">{count}</span>
          <span>{count === 1 ? 'item' : 'items'} · {rupees(total)}</span>
          <b>View order →</b>
        </button>
      )}
      <a className="ol-fab" href={waLink(`Hi ${SITE.name}!`)} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
        <WaIcon />
      </a>
    </div>
  )
}

export default function OrderLayer() {
  return (
    <>
      <Floaters />
      <CartDrawer />
      <OrderSheet />
    </>
  )
}

export { AppButtons }

/* Any "Order now" button on the page: opens the WhatsApp / Swiggy / Zomato choice */
export function OrderNowButton({ className = 'btn', children = 'Order now' }) {
  const { openSheet } = useOrderUi()
  return <button type="button" className={`${className} order-now`} onClick={openSheet}>{children}</button>
}
