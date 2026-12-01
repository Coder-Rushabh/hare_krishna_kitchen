import React from 'react'
import { createRoot } from 'react-dom/client'
import { SITE } from './content/siteConfig.js'
import { rupees } from './order/CartContext.jsx'
import { waLink } from './order/lib.js'
import './legal.css'

/*
  /legal.html: Privacy Policy, Terms, Refund Policy, business details and
  credits. Every business fact comes from src/content/siteConfig.js, so the
  page and the rest of the site never disagree.

  Written to describe what this site actually does: no accounts, no cookies,
  no analytics or ads, orders sent by the customer over WhatsApp. If that
  changes (online payments, a newsletter, analytics), this page must change too.
*/

const P = SITE.policy
const D = SITE.delivery

const PHOTOS = [
  ['Khaman Dhokla', 'Sushant savla', 'by-sa', 'https://commons.wikimedia.org/wiki/File:Khaman_Dhokla_-_1.jpg'],
  ['Khandvi', 'Geeta ram2003', 'by-sa', 'https://commons.wikimedia.org/wiki/File:Khandvi_presentation.jpg'],
  ['Dal Dhokli', 'KartikMistry', 'by-sa', 'https://commons.wikimedia.org/wiki/File:Dal_Dhokali.jpg'],
  ['Kadhi', 'Nizil Shah', 'by-sa', 'https://commons.wikimedia.org/wiki/File:Gujarati_Kadhi_in_Brass_bowl_01.jpg'],
  ['Puran Poli', 'Pratha Bopche', 'by-sa', 'https://commons.wikimedia.org/wiki/File:Puran_Poli_with_Ghee.jpg'],
  ['Shrikhand', 'Miansari66', 'cc0', 'https://commons.wikimedia.org/wiki/File:Shrikhand.JPG'],
  ['Moong Dal Halwa', 'Miansari66', 'cc0', 'https://commons.wikimedia.org/wiki/File:Moong_Dal_Ka_Halwa.JPG'],
]
const LICENSES = {
  'by-sa': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  cc0: ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
}

const A = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>
const Mail = ({ to }) => <a href={`mailto:${to}`}>{to}</a>

function Legal() {
  return (
    <>
      <header className="lg-head">
        <a href="/" className="lg-back">← {SITE.name}</a>
        <nav aria-label="On this page">
          <a href="#privacy">Privacy</a>
          <a href="#terms">Terms</a>
          <a href="#refunds">Refunds</a>
          <a href="#contact">Contact</a>
          <a href="#credits">Credits</a>
        </nav>
      </header>

      <main className="lg">
        {!SITE.legalReviewed && (
          <p className="lg-draft" role="note">
            <b>Draft.</b> These policies have not been reviewed yet and some details are placeholders.
          </p>
        )}
        <h1>Policies</h1>
        <p className="lg-meta">Version {SITE.privacy.version}. Each WhatsApp order quotes the version the customer agreed to.</p>

        {/* ------------------------------------------------------------ */}
        <section id="privacy" aria-labelledby="privacy-h">
          <h2 id="privacy-h">Privacy Policy</h2>
          <p>
            This policy explains what personal data {SITE.legalName} (“we”) handles when you use this website
            or order from us, and the choices you have. It is written for India’s Digital Personal Data
            Protection Act, 2023.
          </p>

          <h3>The short version</h3>
          <ul>
            <li>No accounts, no cookies, no analytics, no advertising or tracking pixels on this website.</li>
            <li>We only receive your details when you send us an order or message on WhatsApp.</li>
            <li>We use them to cook, deliver and talk to you about that order. We do not sell them, use them for marketing, or use them to train AI models.</li>
          </ul>

          <h3>What we collect and why</h3>
          <ul>
            <li><b>Your order message</b>: name, the dishes you chose, delivery address (for delivery), phone number (optional) and any note. Used to prepare, deliver and confirm your order.</li>
            <li><b>Your WhatsApp number and profile name</b>, because the order arrives as a WhatsApp chat. Used to reply about the order.</li>
          </ul>
          <p>We ask only for what the order needs. Phone and notes are optional; pickup orders do not ask for an address.</p>

          <h3>What stays in your own browser</h3>
          <ul>
            <li><b>Your cart</b> is saved in your browser’s local storage so a page refresh does not lose it. It is not sent to us. Clear it with “Clear order”.</li>
            <li><b>Your name, phone and address</b> are saved in your browser only if you tick “Remember my details”. They are deleted automatically {SITE.privacy.rememberDays} days after you last changed them, or straight away with “Forget my details now”.</li>
          </ul>
          <p>This is local storage on your device, not cookies, and nothing in it reaches us until you press “Send order on WhatsApp”.</p>

          <h3>Other services involved</h3>
          <ul>
            <li><b>WhatsApp (Meta)</b> carries your order message to us. <A href="https://www.whatsapp.com/legal/privacy-policy">WhatsApp’s privacy policy</A> applies to that.</li>
            <li><b>Google Fonts</b>: your browser downloads this site’s fonts from Google’s servers, which receive your IP address. See <A href="https://policies.google.com/privacy">Google’s privacy policy</A>.</li>
            <li><b>Swiggy, Zomato, Instagram and Google Maps</b> are only links. If you follow one, that service’s own policies apply.</li>
          </ul>

          <h3>How long we keep it</h3>
          <p>
            We delete your address and phone number from our order chats {P.chatKeepDays} days after your order.
            We keep the order itself (dishes, amount, date) for as long as Indian tax law requires us to keep business records.
          </p>

          <h3>Your rights</h3>
          <p>
            You can ask us to show you the personal data we hold about you, correct it, or delete it, and you can
            withdraw consent at any time (we will then stop using it, except for records the law requires us to keep).
            Message us on WhatsApp or email the grievance officer below. We reply within {P.replyDays} days.
            If you are not satisfied, you can complain to the Data Protection Board of India.
          </p>

          <h3>Children</h3>
          <p>
            This website is not meant for children. Orders should be placed by someone aged 18 or over, or by a parent
            or guardian on a child’s behalf. If you believe a child has sent us their details, tell us and we will delete them.
          </p>

          <h3>Messages from us</h3>
          <p>
            We only message you about orders you place. We do not send offers or newsletters. If we ever do,
            it will be only to people who opt in separately, and replying STOP will end them.
          </p>
        </section>

        {/* ------------------------------------------------------------ */}
        <section id="terms" aria-labelledby="terms-h">
          <h2 id="terms-h">Terms of Ordering</h2>
          <ol>
            <li><b>Placing an order.</b> Sending your order on WhatsApp is a request. It becomes an order once we reply to confirm it. If a dish is not available we will tell you before we cook, and you can change or cancel at no cost.</li>
            <li><b>Prices and charges.</b> Prices are in Indian rupees as shown on the menu. Delivery costs {rupees(D.fee)}, and is free on orders of {rupees(D.freeAbove)} or more. Delivery orders start at {rupees(D.minOrder)}. The total in your order message is what you pay: we add no other charges. If anything would change that total, we will tell you first and you can cancel.</li>
            <li><b>Payment.</b> {SITE.payment}. This website does not take payments.</li>
            <li><b>Delivery.</b> We deliver to {D.areas.join(', ')}. The delivery time of about {D.time} is an estimate, not a promise; busy times and traffic can make it longer. Pickup orders are ready when we tell you on chat.</li>
            <li><b>Food.</b> Our kitchen is pure vegetarian: no meat, fish or eggs. Jain dishes (no onion, garlic or root vegetables) are made on request. We use dairy, wheat, nuts, sesame and other common allergens, so we cannot promise any dish is free of them. Tell us about allergies before ordering.</li>
            <li><b>Delivery apps.</b> Orders on Swiggy or Zomato are made under those apps’ terms, including their payment, delivery and refund rules.</li>
            <li><b>Website content.</b> The text and design of this site belong to {SITE.name}. Photos credited below belong to their authors and are used under the licences shown.</li>
            <li><b>Our responsibility.</b> If something goes wrong with an order, our responsibility is limited to the value of that order, except where the law does not allow such a limit.</li>
            <li><b>Changes.</b> We may update these terms. Each order is covered by the version quoted in its WhatsApp message.</li>
            <li><b>Law.</b> These terms are governed by Indian law. Disputes go to the courts of {SITE.jurisdiction}, without affecting your rights under the Consumer Protection Act, 2019.</li>
          </ol>
        </section>

        {/* ------------------------------------------------------------ */}
        <section id="refunds" aria-labelledby="refunds-h">
          <h2 id="refunds-h">Cancellation and Refund Policy</h2>
          <ul>
            <li><b>Before we confirm</b> or start cooking, you can cancel for free. Just message us.</li>
            <li><b>Once cooking has started</b>, we cannot cancel, because the food is made fresh for you.</li>
            <li><b>Wrong, missing or spoiled item?</b> Message us within {P.complaintHours} hours of delivery or pickup, with a photo if you can. We will replace the item or refund it, as you prefer.</li>
            <li><b>Refunds</b> go back the way you paid and reach you within {P.refundDays} days.</li>
            <li><b>Swiggy and Zomato orders</b> are refunded through the app you ordered on.</li>
          </ul>
        </section>

        {/* ------------------------------------------------------------ */}
        <section id="contact" aria-labelledby="contact-h">
          <h2 id="contact-h">Business details and contact</h2>
          <dl className="lg-dl">
            <div><dt>Business</dt><dd>{SITE.legalName}</dd></div>
            <div><dt>Address</dt><dd>{SITE.address}</dd></div>
            <div><dt>Phone / WhatsApp</dt><dd><a href={waLink(`Hi ${SITE.name}!`)} target="_blank" rel="noreferrer">{SITE.phoneDisplay}</a></dd></div>
            <div><dt>Email</dt><dd><Mail to={SITE.email} /></dd></div>
            <div><dt>FSSAI licence no.</dt><dd>{SITE.fssai}</dd></div>
            {SITE.gstin && <div><dt>GSTIN</dt><dd>{SITE.gstin}</dd></div>}
            <div><dt>Grievance officer</dt><dd>{SITE.grievance.name}, <Mail to={SITE.grievance.email} /></dd></div>
          </dl>
        </section>

        {/* ------------------------------------------------------------ */}
        <section id="credits" aria-labelledby="credits-h">
          <h2 id="credits-h">Credits</h2>
          <h3>Photos</h3>
          <p>From Wikimedia Commons. We cropped, resized and converted them to WebP/AVIF; no other changes.</p>
          <ul>
            {PHOTOS.map(([dish, who, lic, url]) => (
              <li key={dish}>
                <A href={url}>{dish}</A> by {who}, <A href={LICENSES[lic][1]}>{LICENSES[lic][0]}</A>
              </li>
            ))}
          </ul>
          <h3>Fonts</h3>
          <p>Anton, Caveat, Inter and Manrope from Google Fonts, under the <A href="https://openfontlicense.org">SIL Open Font License 1.1</A>.</p>
          <h3>Software</h3>
          <p>
            Built with <A href="https://react.dev">React</A>, <A href="https://threejs.org">three.js</A> and <A href="https://lenis.darkroom.engineering">Lenis</A> (MIT License)
            and <A href="https://gsap.com">GSAP</A> (<A href="https://gsap.com/standard-license">GSAP Standard License</A>).
          </p>
        </section>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')).render(<React.StrictMode><Legal /></React.StrictMode>)
