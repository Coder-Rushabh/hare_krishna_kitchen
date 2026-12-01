import HeroAnimation from './components/HeroAnimation.jsx'
import ThaliBuilder from './components/ThaliBuilder.jsx'
import JainMenu from './components/JainMenu.jsx'
import DeliveryScooter from './components/DeliveryScooter.jsx'
import BookSection from './components/book/BookSection.jsx'

export default function App() {
  return (
    <>
      <header className="nav">
        <a href="#top" className="wordmark">Hare Krishna Kitchen</a>
        <a href="#build" className="btn btn-small">Order your thali</a>
      </header>

      <main id="top">
        <HeroAnimation />
        <JainMenu />
        <BookSection />

        <section className="intro">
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
              Pick the bowls you want on your plate below, and we will cook it fresh.
            </p>
          </div>
        </section>

        <ThaliBuilder />

        <section className="steps" id="steps" aria-labelledby="steps-h">
          <h2 id="steps-h">From our stove to your table</h2>
          <ol>
            <li>
              <h3>Pick your bowls</h3>
              <p>Dal, sabzi, rice, roti, something sweet. Your plate, your call.</p>
            </li>
            <li>
              <h3>We cook it fresh</h3>
              <p>Nothing sits under a heat lamp. Your thali is made after you order.</p>
            </li>
            <li>
              <h3>Sit down and eat</h3>
              <p>Packed hot and sent to you, ready the moment the lid comes off.</p>
            </li>
          </ol>
        </section>

        <section className="close">
          <div className="close-inner">
            <h2>Dinner is already on the stove.</h2>
            <p>Tell us what goes on your plate.</p>
            <a href="#build" className="btn btn-light">Order your thali</a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <DeliveryScooter />
        <span>Hare Krishna Kitchen</span>
        <span>Home-style Indian food</span>
      </footer>
    </>
  )
}
