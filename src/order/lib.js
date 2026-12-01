import { SITE } from '../content/siteConfig.js'
import { rupees } from './CartContext.jsx'

/* Link that opens WhatsApp with `text` already typed into a chat with the kitchen */
export const waLink = (text) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`

/* Delivery fee for an order value (0 when free) */
export function deliveryFee(total) {
  const d = SITE.delivery
  return total >= d.freeAbove ? 0 : d.fee
}

/* The WhatsApp message for an order */
export function orderMessage({ items, total, mode, name, phone, address, note, agreed }) {
  const lines = [`Hi ${SITE.name}! I'd like to order:`, '']
  for (const i of items) lines.push(`• ${i.qty} × ${i.name} — ${rupees(i.qty * i.price)}`)
  lines.push('')
  if (mode === 'delivery') {
    const fee = deliveryFee(total)
    lines.push(`Items: ${rupees(total)}`)
    lines.push(`Delivery: ${fee ? rupees(fee) : 'Free'}`)
    lines.push(`*Total: ${rupees(total + fee)}*`)
    lines.push('')
    lines.push(`🛵 Delivery to: ${name}`)
    lines.push(address)
  } else {
    lines.push(`*Total: ${rupees(total)}*`)
    lines.push('')
    lines.push(`🥡 Pickup by: ${name}`)
  }
  if (phone) lines.push(`Phone: ${phone}`)
  if (note) lines.push(`Note: ${note}`)
  // The chat is the order record, so the acceptance (and which version of the
  // policies) is written into it.
  if (agreed) lines.push('', `✓ I agree to the Terms, Refund and Privacy Policy (v${SITE.privacy.version}) and am 18+ or ordering as a parent/guardian.`)
  return lines.join('\n')
}

/* ---------- customer details saved on this device (opt-in) ---------- */
const DETAILS_KEY = 'hkk-details'
const DAY = 24 * 60 * 60 * 1000

/* Saved details, or null when none / expired. Expired and old-format
   entries are deleted on read. */
export function savedDetails() {
  try {
    const raw = JSON.parse(localStorage.getItem(DETAILS_KEY))
    if (raw?.savedAt && Date.now() - raw.savedAt < SITE.privacy.rememberDays * DAY) return raw.details
    localStorage.removeItem(DETAILS_KEY)
  } catch { /* private mode */ }
  return null
}
export function saveDetails(details) {
  try { localStorage.setItem(DETAILS_KEY, JSON.stringify({ savedAt: Date.now(), details })) } catch { /* ignore */ }
}
export function forgetDetails() {
  try { localStorage.removeItem(DETAILS_KEY) } catch { /* ignore */ }
}

/* ---------- opening hours ---------- */
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
export const fmtTime = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  const h12 = ((h + 11) % 12) + 1
  return `${h12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`
}

/* Current day and minute-of-day in the kitchen's time zone */
function kitchenNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SITE.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (t) => parts.find((p) => p.type === t)?.value
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { day, min: Number(get('hour')) * 60 + Number(get('minute')) }
}

/* { open: bool, text: 'Open now · until 3:30 PM' | 'Closed · opens 7 PM' } */
export function openStatus() {
  const { day, min } = kitchenNow()
  const closedToday = SITE.closedDays.includes(day)
  const slots = SITE.hours
  if (!closedToday) {
    const cur = slots.find((s) => min >= toMin(s.open) && min < toMin(s.close))
    if (cur) return { open: true, text: `Open now · until ${fmtTime(cur.close)}` }
    const next = slots.find((s) => min < toMin(s.open))
    if (next) return { open: false, text: `Closed · opens ${fmtTime(next.open)}` }
  }
  // next opening on a later day
  for (let k = 1; k <= 7; k++) {
    const d = (day + k) % 7
    if (!SITE.closedDays.includes(d)) {
      const label = k === 1 ? 'tomorrow' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]
      return { open: false, text: `Closed · opens ${label} ${fmtTime(slots[0].open)}` }
    }
  }
  return { open: false, text: 'Closed' }
}
