/*
  Business details used across the site: ordering links, hours, delivery.

  ⚠ DEMO DATA. Every value below is a placeholder. Replace them before
  the site goes live. Orders sent on WhatsApp go to `whatsapp`.
*/
export const SITE = {
  name: 'Hare Krishna Kitchen',

  // WhatsApp number that receives orders: country code + number, digits only.
  whatsapp: '910000000000', // DEMO: 91 (India) + 10-digit mobile
  phoneDisplay: '+91 00000 00000', // DEMO, shown on the page

  // Your restaurant pages on the delivery apps
  swiggy: 'https://www.swiggy.com/', // DEMO: paste your Swiggy restaurant link
  zomato: 'https://www.zomato.com/', // DEMO: paste your Zomato restaurant link
  instagram: 'https://www.instagram.com/', // DEMO
  facebook: 'https://www.facebook.com/', // DEMO, set to '' to hide
  youtube: 'https://www.youtube.com/', // DEMO, set to '' to hide

  address: 'Shop 4, Demo Market Road, Your City 400001', // DEMO

  // Shown in the footer and on /legal.html. Indian law requires the FSSAI
  // licence/registration number to be displayed by food businesses selling online.
  legalName: 'Hare Krishna Kitchen (proprietor: YOUR NAME)', // DEMO
  fssai: '00000000000000', // DEMO: your 14-digit FSSAI number
  gstin: '', // optional, if registered
  email: 'hello@example.com', // DEMO
  // Grievance officer for privacy and order complaints (DPDP Act 2023 / Consumer Protection (E-Commerce) Rules 2020)
  grievance: { name: 'YOUR NAME', email: 'hello@example.com' }, // DEMO

  // How customers pay for WhatsApp orders (shown in the Terms)
  payment: 'UPI or cash, on delivery or at pickup', // DEMO
  paymentMethods: ['UPI', 'Cash'], // DEMO: badges in the footer
  // Where disputes go (Terms → governing law)
  jurisdiction: 'Your City', // DEMO

  // Your choices, quoted in the policies. Change to match what you actually do.
  policy: {
    chatKeepDays: 90, // delete customers' address/phone from order chats after this
    complaintHours: 2, // report a wrong/missing/spoiled item within this many hours
    refundDays: 7, // refunds reach the customer within this many days
    replyDays: 7, // reply to privacy / grievance requests within this many days
  },
  // Set true only after a lawyer (or you) has checked /legal.html against how the
  // kitchen really works. Until then the page shows a "draft" banner.
  legalReviewed: false,

  privacy: {
    version: '2026-12-01', // bump when the Terms / policies change; quoted in each WhatsApp order
    rememberDays: 30, // how long "Remember my details" keeps them in the customer's browser
  },
  mapUrl: 'https://maps.google.com/', // DEMO: your Google Maps link

  // Opening hours, the same every day (24h "HH:MM", local kitchen time)
  timezone: 'Asia/Kolkata',
  hours: [
    { label: 'Lunch', open: '11:30', close: '15:30' },
    { label: 'Dinner', open: '19:00', close: '22:30' },
  ],
  closedDays: [], // e.g. [1] to close on Mondays (0 = Sunday)

  delivery: {
    areas: ['Demo Nagar', 'Station Road', 'Old City', 'Lake View', 'College Area'], // DEMO
    time: '35–45 min',
    minOrder: 199, // ₹, delivery orders only
    fee: 30, // ₹
    freeAbove: 499, // ₹, free delivery from this order value
  },
}
