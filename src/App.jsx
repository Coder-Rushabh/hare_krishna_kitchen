import HeroAnimation from './components/HeroAnimation.jsx'
import ThaliBuilder from './components/ThaliBuilder.jsx'
import JainMenu from './components/JainMenu.jsx'
import FreshVeg from './components/FreshVeg.jsx'
import DeliveryScooter from './components/DeliveryScooter.jsx'
import BookSection from './components/book/BookSection.jsx'
import OrderLayer, { OrderNowButton, AppButtons, WaIcon } from './order/OrderLayer.jsx'
import { OrderOptions, KitchenInfo, OpenBadge } from './order/OrderSections.jsx'
import { SITE } from './content/siteConfig.js'
import { waLink } from './order/lib.js'
import AmbientSpices from './three/AmbientSpices.jsx'
import OrderMoment from './three/OrderMoment.jsx'

export default function App() {
  return (
    <>
      <AmbientSpices />
      <header className="nav">
        <a href="#top" className="wordmark">Hare Krishna Kitchen</a>
        <div className="nav-right">
          <OpenBadge className="nav-badge" />
          <OrderNowButton className="btn btn-small">Order now</OrderNowButton>
        </div>
      </header>

      <main id="top">
        <HeroAnimation />
        <JainMenu />
        <BookSection />
        <FreshVeg />

        <section className="intro" data-ambient>
          <div className="intro-lead">
            <h2>Cooked the way a home cooks it.</h2>
          </div>
          <div className="intro-body">
            <p>
              Dal tempered in ghee, phulkas off the tawa, sabzi that changes with the
              market. Hare Krishna Kitchen makes the food you grew up eating, in a kitchen
              that runs like a family one.
            </p>
            <p>
              Add dishes from the menu or build your own thali below, then send the
              order to us on WhatsApp. We cook it fresh.
            </p>
          </div>
        </section>

        <ThaliBuilder />
        <OrderOptions />

        <section className="steps" id="steps" aria-labelledby="steps-h" data-ambient>
          <h2 id="steps-h">From our stove to your table</h2>
          <ol>
            <li>
              <h3>Pick your food</h3>
              <p>Tap + on any dish in the menu, or build your own thali. Your plate, your call.</p>
            </li>
            <li>
              <h3>Send it on WhatsApp</h3>
              <p>Your order goes straight to our kitchen. We confirm on chat and start cooking.</p>
            </li>
            <li>
              <h3>Hot at your door</h3>
              <p>Packed hot and sent to you, or ready for pickup. Prefer an app? We are on Swiggy and Zomato too.</p>
            </li>
          </ol>
        </section>

        <KitchenInfo />

        <section className="close">
          <div className="close-inner">
            <h2>Dinner is already on the stove.</h2>
            <p>Tell us what goes on your plate.</p>
            <OrderNowButton className="btn btn-light">Order now</OrderNowButton>
          </div>
        </section>
      </main>

      <footer className="footer">
        <DeliveryScooter />
        <div className="footer-brand">
          <span className="footer-name">Hare Krishna Kitchen</span>
          <span>Home-style Indian food</span>
        </div>
        <nav className="footer-links" aria-label="Order and contact">
          <a href={waLink(`Hi ${SITE.name}!`)} target="_blank" rel="noreferrer"><WaIcon className="footer-wa" /> WhatsApp</a>
          <a href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a href={SITE.mapUrl} target="_blank" rel="noreferrer">Directions</a>
        </nav>
        <AppButtons small />
      </footer>

      <OrderLayer />
      <OrderMoment />
    </>
  )
}
