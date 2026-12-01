import { useCart, announceAdd } from './CartContext.jsx'

/*
  "+" button for a dish. Once added it turns into a small – qty + stepper.
  item: { id, name, price }
*/
export default function AddButton({ item, className = '' }) {
  const { qtyOf, add, setQty } = useCart()
  const q = qtyOf(item.id)

  if (!q) {
    return (
      <button type="button" className={`ab ab-add ${className}`} onClick={(e) => { announceAdd(e, item.id); add(item) }} aria-label={`Add ${item.name} to your order`}>
        <span aria-hidden="true">+</span>
      </button>
    )
  }
  return (
    <span className={`ab ab-step ${className}`} role="group" aria-label={`${item.name} in your order`}>
      <button type="button" onClick={() => setQty(item.id, q - 1)} aria-label={`One less ${item.name}`}>–</button>
      <span className="ab-n" aria-live="polite">{q}</span>
      <button type="button" onClick={(e) => { announceAdd(e, item.id); add(item) }} aria-label={`One more ${item.name}`}>+</button>
    </span>
  )
}
