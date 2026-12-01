import Picture from './Picture.jsx'

/*
  DeliveryScooter: the delivery rider rides along the top edge of the footer,
  left to right, on a loop. All motion is CSS (see index.css, "footer scooter"):
  the ride across, a bumpy-road jiggle and flickering speed lines.
  Reduced motion parks it in place.
*/

export default function DeliveryScooter() {
  return (
    <div className="ds-road" aria-hidden="true">
      <div className="ds-ride">
        <svg className="ds-lines" viewBox="0 0 60 80" width="60" height="80">
          <g stroke="#f6eee3" strokeLinecap="round">
            <path d="M8 14H56" strokeWidth="4" />
            <path d="M20 34H58" strokeWidth="3" />
            <path d="M4 54H54" strokeWidth="4" />
            <path d="M22 72H58" strokeWidth="3" />
          </g>
        </svg>
        <div className="ds-jiggle">
          <Picture className="ds-pic" src="/images/delivery-scooter.webp" sizes="150px" placeholder={false} />
        </div>
      </div>
    </div>
  )
}
