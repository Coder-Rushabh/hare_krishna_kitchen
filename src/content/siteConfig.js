/*
  Business details used across the site: ordering links, hours, delivery.

  ⚠ DEMO DATA. Every value below is a placeholder. Replace them before
  the site goes live. Orders sent on WhatsApp go to `whatsapp`.
*/
export const SITE = {
  name: 'Hare Krishna Kitchen',

  // WhatsApp number that receives orders: country code + number, digits only.
  whatsapp: '919876543210', // DEMO
  phoneDisplay: '+91 98765 43210', // DEMO, shown on the page

  // Your restaurant pages on the delivery apps
  swiggy: 'https://www.swiggy.com/', // DEMO: paste your Swiggy restaurant link
  zomato: 'https://www.zomato.com/', // DEMO: paste your Zomato restaurant link
  instagram: 'https://www.instagram.com/', // DEMO

  address: 'Shop 4, Demo Market Road, Your City 400001', // DEMO

  // Shown in the footer and on /legal.html. Indian law requires the FSSAI
  // licence/registration number to be displayed by food businesses selling online.
  legalName: 'Hare Krishna Kitchen (proprietor: YOUR NAME)', // DEMO
  fssai: '00000000000000', // DEMO: your 14-digit FSSAI number
  gstin: '', // optional, if registered
  email: 'hello@example.com', // DEMO
  // Grievance officer for privacy and order complaints (DPDP Act 2023 / Consumer Protection (E-Commerce) Rules 2020)
  grievance: { name: 'YOUR NAME', email: 'hello@example.com' }, // DEMO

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

  // Built-your-own thali price (Thali builder section)
  thali: { basePrice: 199, includedBowls: 4, extraBowl: 30 },
}
