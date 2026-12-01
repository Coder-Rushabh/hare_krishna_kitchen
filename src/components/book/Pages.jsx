import { BOOK } from '../../content/bookContent.js'
import AddButton from '../../order/AddButton.jsx'
import { useCart, useOrderUi, slug, announceAdd } from '../../order/CartContext.jsx'
import Picture from '../Picture.jsx'

/*
  Page renderers for the menu book.

  Anything that "writes itself in" is wrapped in <Ink>. The outer element
  carries the faint pencil ghost (shown while the page is blank); the inner
  .ink-t is what gets blurred, clipped and revealed. `g` is the reveal
  group: 1 headings, 2 body / list items, 3 price, 4 button. Groups play
  in order across both pages of the spread.

  <InkPara> holds running text. BookSection splits it into one <Ink> per
  rendered line once fonts have loaded (and again on resize), so each line
  writes in on its own.
*/

export function Ink({ as: Tag = 'span', g = 2, className = '', pop, children }) {
  return (
    <Tag className={`ink ${className}`} data-g={g}>
      <span className="ink-t" data-pop={pop ? '' : undefined}>{children}</span>
    </Tag>
  )
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export function InkPara({ text, g = 2, className = '' }) {
  // React never touches the children after mount (same html string every render)
  return <p className={`ink-para ${className}`} data-g={g} data-text={text} dangerouslySetInnerHTML={{ __html: esc(text) }} />
}

const Logo = ({ className }) => <img className={className} src="/logo/logo-mark.svg" alt="" width="200" height="200" />

function Cover({ p }) {
  return (
    <div className="pg-cover">
      <div className="pg-cover-frame">
        <Logo className="pg-cover-logo" />
        <p className="pg-cover-eyebrow">{p.eyebrow}</p>
        <h3 className="pg-cover-title">{p.title}<br /><em>{p.titleAccent}</em></h3>
        <p className="pg-cover-sub">{p.subtitle}</p>
        <p className="pg-cover-hint" aria-hidden="true">{p.hint}</p>
      </div>
    </div>
  )
}

function Welcome({ p }) {
  return (
    <div className="pg-paper pg-welcome">
      <span className="ink-img pg-welcome-logo"><Logo /></span>
      <Ink as="h3" g={1} className="pg-h pg-h-xl">{p.title} <em>{p.titleAccent}</em></Ink>
      <InkPara text={p.text} className="pg-body" />
    </div>
  )
}

function Photo({ p, eager }) {
  return (
    <div className="pg-photo">
      <span className="ink-img pg-photo-img"><Picture src={p.img} sizes="(max-width: 900px) 90vw, 45vw" {...(eager ? { loading: 'eager' } : {})} /></span>
      <div className="pg-photo-copy">
        <Ink as="h3" g={1} className="pg-photo-title">{p.title}</Ink>
        <Ink as="p" g={2} className="pg-photo-sub">{p.subtitle}</Ink>
      </div>
    </div>
  )
}

function List({ p, n }) {
  return (
    <div className="pg-paper pg-list">
      <div className="pg-list-head">
        <div>
          <Ink as="p" g={1} className="pg-kicker">Chapter {String(n).padStart(2, '0')}</Ink>
          <Ink as="h3" g={1} className="pg-h">{p.title}</Ink>
        </div>
      </div>
      <Ink as="p" g={2} className="pg-intro">{p.intro}</Ink>
      <ul className="pg-items">
        {p.items.map(([name, note, price, jain]) => (
          <li key={name}>
            <span className="pg-bullet" aria-hidden="true" />
            <div className="pg-item-main">
              <Ink g={2} className="pg-item-name">
                {name}
                {jain && <b className="pg-j" title="Can be made Jain">J</b>}
              </Ink>
              <Ink g={2} className="pg-item-note">{note}</Ink>
            </div>
            <span className="pg-item-buy">
              <Ink g={3} className="pg-item-price">₹{price}</Ink>
              <AddButton item={{ id: `menu-${slug(name)}`, name, price }} className="ab-book" />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Tasting({ p }) {
  const { add, qtyOf } = useCart()
  const { openDrawer } = useOrderUi()
  const item = { id: 'menu-thali-tasting', name: 'Thali Tasting (per guest)', price: p.priceValue }
  const q = qtyOf(item.id)
  return (
    <div className="pg-paper pg-tasting">
      <Ink as="h3" g={1} className="pg-h pg-h-center">{p.title} <em>{p.titleAccent}</em> {p.titleEnd}</Ink>
      <ol className="pg-courses">
        {p.courses.map((c, i) => (
          <li key={c}>
            <Ink g={2}><b>{String(i + 1).padStart(2, '0')}</b> {c}</Ink>
          </li>
        ))}
      </ol>
      <div className="pg-price">
        <Ink g={3} className="pg-price-n">{p.price}</Ink>
        <Ink g={3} className="pg-price-per">{p.per}</Ink>
      </div>
      <span className="ink pg-cta-wrap" data-g={4}>
        <button type="button" className="ink-t pg-cta" data-pop="" onClick={(e) => { announceAdd(e, item.id); add(item) }}>
          {q ? `Added × ${q} · add one more` : p.cta}
        </button>
      </span>
      {q > 0 && (
        <button type="button" className="pg-view" onClick={openDrawer}>View my order →</button>
      )}
    </div>
  )
}

function Thanks({ p }) {
  return (
    <div className="pg-paper pg-thanks">
      <Ink as="h3" g={1} className="pg-h pg-thanks-title">{p.title}</Ink>
      <span className="ink-img pg-thanks-logo"><Logo /></span>
      <InkPara text={p.text} className="pg-body pg-body-center" />
    </div>
  )
}

const RENDER = { cover: Cover, welcome: Welcome, photo: Photo, list: List, tasting: Tasting, thanks: Thanks }

export function Page({ spread, side, copy }) {
  const s = BOOK.spreads[spread]
  const p = s[side]
  const Comp = RENDER[p.type]
  const folio = spread * 2 + (side === 'right' ? 1 : 0)
  return (
    <div className={`kb-pg kb-pg-${side}${copy ? '' : ' is-blank'}`} data-spread={spread} data-side={side} data-type={p.type}>
      {/* chapter number = spread index (spread 0 is the closed cover) */}
      <Comp p={p} n={spread} eager={copy} />
      {spread > 0 && p.type !== 'photo' && <span className="pg-folio">{folio}</span>}
      <span className="kb-shade" />
      <span className="kb-cast" />
    </div>
  )
}
