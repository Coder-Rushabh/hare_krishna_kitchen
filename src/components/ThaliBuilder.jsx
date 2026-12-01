import { useMemo, useState } from 'react'
import { SITE } from '../content/siteConfig.js'
import { useCart, useOrderUi, rupees, announceAdd } from '../order/CartContext.jsx'

const DISHES = [
  { id: 'dal-tadka', name: 'Dal tadka', kind: 'Dal', color: '#E3A92B' },
  { id: 'dal-makhani', name: 'Dal makhani', kind: 'Dal', color: '#7A4126' },
  { id: 'paneer', name: 'Paneer butter masala', kind: 'Curry', color: '#E0552B' },
  { id: 'bhindi', name: 'Bhindi masala', kind: 'Sabzi', color: '#4F6B2A' },
  { id: 'aloo-gobi', name: 'Aloo gobi', kind: 'Sabzi', color: '#D9A23A' },
  { id: 'jeera-aloo', name: 'Jeera aloo', kind: 'Sabzi', color: '#EDC23F' },
  { id: 'rice', name: 'Jeera rice', kind: 'Rice', color: '#F4EFE4' },
  { id: 'phulka', name: 'Phulka', kind: 'Roti', color: '#D4AE7A' },
  { id: 'raita', name: 'Boondi raita', kind: 'Side', color: '#F7F3EA' },
  { id: 'kachumber', name: 'Kachumber salad', kind: 'Side', color: '#8FBF6A' },
  { id: 'achar', name: 'Mango achar', kind: 'Side', color: '#B4521F' },
  { id: 'gulab-jamun', name: 'Gulab jamun', kind: 'Sweet', color: '#8A3B1B' },
]

const MAX = 8

export default function ThaliBuilder() {
  const [picked, setPicked] = useState(['dal-tadka', 'paneer', 'rice', 'phulka'])

  const toggle = (id) =>
    setPicked((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX ? cur : [...cur, id]
    )

  const chosen = useMemo(
    () => picked.map((id) => DISHES.find((d) => d.id === id)),
    [picked]
  )

  // Price: base price covers the first few bowls, each extra bowl costs a little more
  const t = SITE.thali
  const price = t.basePrice + Math.max(0, chosen.length - t.includedBowls) * t.extraBowl
  const { add, qtyOf } = useCart()
  const { openDrawer } = useOrderUi()
  const id = `thali-${[...picked].sort().join('+')}`
  const inOrder = qtyOf(id)
  const addThali = () => add({ id, name: `Custom thali (${chosen.map((d) => d.name).join(', ')})`, price })

  return (
    <section className="builder" id="build" aria-labelledby="build-h" data-ambient>
      <div className="builder-copy">
        <h2 id="build-h">Build your thali</h2>
        <p>
          Pick up to {MAX} bowls. {rupees(t.basePrice)} for {t.includedBowls} bowls, {rupees(t.extraBowl)} for each extra one.
        </p>
        <ul className="dish-grid">
          {DISHES.map((d) => {
            const on = picked.includes(d.id)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  className={`dish ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  disabled={!on && picked.length >= MAX}
                  onClick={() => toggle(d.id)}
                >
                  <span className="swatch" style={{ background: d.color }} aria-hidden="true" />
                  <span className="dish-name">{d.name}</span>
                  <span className="dish-kind">{d.kind}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="plate-wrap">
        <Plate chosen={chosen} />
        <p className="plate-summary" aria-live="polite">
          {chosen.length
            ? `${chosen.length} bowl${chosen.length > 1 ? 's' : ''}: ${chosen.map((d) => d.name).join(', ')}`
            : 'Your plate is empty. Pick a few bowls.'}
        </p>
        <p className="plate-price">{rupees(price)}</p>
        <div className="plate-ctas">
          <button type="button" className={`btn ${chosen.length ? '' : 'btn-disabled'}`} onClick={(e) => { announceAdd(e, id); addThali() }} disabled={!chosen.length}>
            {inOrder ? `Add another (${inOrder} in order)` : 'Add thali to order'}
          </button>
          {inOrder > 0 && <button type="button" className="btn btn-ghost" onClick={openDrawer}>View order</button>}
        </div>
      </div>
    </section>
  )
}

function Plate({ chosen }) {
  const n = chosen.length
  return (
    <svg className="plate" viewBox="0 0 400 400" role="img" aria-label="Your thali plate">
      <defs>
        <radialGradient id="steel" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#F4F1EC" />
          <stop offset="80%" stopColor="#CFC8BE" />
          <stop offset="100%" stopColor="#A9A196" />
        </radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#3a2414" floodOpacity="0.28" />
        </filter>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#steel)" filter="url(#soft)" />
      <circle cx="200" cy="200" r="168" fill="none" stroke="#B9B1A6" strokeWidth="2" />
      {chosen.map((d, i) => {
        const a = (i / Math.max(n, 1)) * Math.PI * 2 - Math.PI / 2
        const ring = n <= 1 ? 0 : 108
        const x = 200 + Math.cos(a) * ring
        const y = 200 + Math.sin(a) * ring
        const r = n <= 4 ? 52 : n <= 6 ? 44 : 38
        return (
          <g key={d.id} className="bowl" style={{ transformOrigin: `${x}px ${y}px` }}>
            <circle cx={x} cy={y + 3} r={r} fill="#8d8478" opacity="0.35" />
            <circle cx={x} cy={y} r={r} fill="#E9E5DE" stroke="#BDB5AA" strokeWidth="2" />
            <circle cx={x} cy={y} r={r - 8} fill={d.color} />
            <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.18} fill="#fff" opacity="0.22" />
          </g>
        )
      })}
    </svg>
  )
}
