import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

/*
  Order state shared by the whole site.

  Two contexts so that components which only *open* things (buttons in the
  hero, header, etc.) never re-render when the cart changes:
    OrderUi – open/close the cart drawer and the "how to order" sheet
    Cart    – the items, quantities and totals
  The cart is saved in localStorage so a refresh does not lose it.
*/

const CartCtx = createContext(null)
const UiCtx = createContext(null)
const KEY = 'hkk-cart-v1'

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY))
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const [drawer, setDrawer] = useState(false)
  const [sheet, setSheet] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* private mode */ }
    window.dispatchEvent(new Event('hkk:cart')) // e.g. the 3D book refreshes its page pictures
  }, [items])

  const add = useCallback((item, n = 1) => {
    setItems((cur) => {
      const found = cur.find((i) => i.id === item.id)
      if (found) return cur.map((i) => (i.id === item.id ? { ...i, qty: i.qty + n } : i))
      return [...cur, { id: item.id, name: item.name, price: item.price, qty: n }]
    })
  }, [])
  const setQty = useCallback((id, qty) => {
    setItems((cur) => (qty <= 0 ? cur.filter((i) => i.id !== id) : cur.map((i) => (i.id === id ? { ...i, qty } : i))))
  }, [])
  const clear = useCallback(() => setItems([]), [])

  const cart = useMemo(() => {
    const count = items.reduce((n, i) => n + i.qty, 0)
    const total = items.reduce((n, i) => n + i.qty * i.price, 0)
    return { items, count, total, add, setQty, clear, qtyOf: (id) => items.find((i) => i.id === id)?.qty || 0 }
  }, [items, add, setQty, clear])

  const ui = useMemo(() => ({
    drawerOpen: drawer,
    sheetOpen: sheet,
    openDrawer: () => { setSheet(false); setDrawer(true) },
    closeDrawer: () => setDrawer(false),
    openSheet: () => setSheet(true),
    closeSheet: () => setSheet(false),
  }), [drawer, sheet])

  return (
    <UiCtx.Provider value={ui}>
      <CartCtx.Provider value={cart}>{children}</CartCtx.Provider>
    </UiCtx.Provider>
  )
}

export const useCart = () => useContext(CartCtx)
export const useOrderUi = () => useContext(UiCtx)

/* Tell the 3D order moment where a dish was added from (the tapped button) */
export function announceAdd(e, id) {
  const el = e?.currentTarget
  if (!el?.getBoundingClientRect) return
  const r = el.getBoundingClientRect()
  window.dispatchEvent(new CustomEvent('hkk:add', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, id } }))
}

export const rupees = (n) => `₹${n.toLocaleString('en-IN')}`
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
