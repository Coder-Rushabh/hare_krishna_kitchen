/*
  Everything the "Open the Book" menu section shows lives here.
  Edit this file to change chapters, dishes, prices, ribbon words and photos.

  NOTE: prices and the tasting menu are placeholders.
  Swap them for the real ones before going live.
*/

// ---------------------------------------------------------------- the book
// Each spread is one opening of the book: a left page and a right page.
// The tab bar under the book lists every spread by its `tab` label.
//
// Page types:
//   cover    – the hard front cover (first spread only, left page is null)
//   welcome  – logo, greeting and a short paragraph
//   photo    – full-bleed photo with a title overlay
//   list     – chapter heading, intro line and dishes [name, note, price, jain?]
//   tasting  – set menu with a price and a "reserve" button
//   thanks   – big thank-you heading, logo and a short note
export const BOOK = {
  eyebrow: 'The menu',
  title: 'Open the',
  titleAccent: 'Book',
  spreads: [
    // The closed book: only the front cover shows (no left page)
    {
      id: 'cover',
      tab: 'Cover',
      left: null,
      right: {
        type: 'cover',
        eyebrow: 'The menu',
        title: 'Hare Krishna',
        titleAccent: 'Kitchen',
        subtitle: 'Home-style Indian & Jain food',
        hint: 'Scroll or swipe to open',
      },
    },
    {
      id: 'farsan',
      tab: 'Farsan',
      left: { type: 'photo', img: '/images/jain/dhokla.webp', title: 'Farsan', subtitle: 'Steamed, rolled and fried' },
      right: {
        type: 'list',
        title: 'Farsan',
        intro: 'The snacks that start every meal.',
        items: [
          ['Khaman Dhokla', 'Steamed gram-flour cake, mustard seed tadka', 90, true],
          ['Khandvi', 'Silky rolls with coconut and coriander', 110, true],
          ['Patra', 'Colocasia leaves rolled with spiced besan', 100, true],
          ['Sev Khamani', 'Crumbled dhokla, pomegranate, fine sev', 90, true],
          ['Handvo', 'Baked lentil and rice cake, sesame crust', 120, false],
          ['Methi Thepla (4)', 'Fenugreek flatbread with chhundo', 80, false],
        ],
      },
    },
    {
      id: 'dal',
      tab: 'Dal & Kadhi',
      left: { type: 'photo', img: '/images/jain/kadhi.webp', title: 'Dal & Kadhi', subtitle: 'Sweet, sour and slow' },
      right: {
        type: 'list',
        title: 'Dal & Kadhi',
        intro: 'The bowls the whole plate is built around.',
        items: [
          ['Khatti Meethi Dal', 'Tuvar dal with jaggery, kokum and peanuts', 140, true],
          ['Dal Dhokli', 'Wheat dumplings in sweet-sour dal', 180, true],
          ['Kadhi', 'Yogurt curry, gently spiced', 130, true],
          ['Dal Tadka', 'Yellow dal, ghee, cumin and red chilli', 150, false],
          ['Kadhi Khichdi', 'Soft rice and moong with a bowl of kadhi', 190, true],
          ['Tuvar Khichdi', 'Rice and tuvar dal, ghee on top', 170, true],
        ],
      },
    },
    {
      id: 'shaak',
      tab: 'Shaak & Rotli',
      left: { type: 'photo', img: '/images/jain/dal-dhokli.webp', title: 'Shaak & Rotli', subtitle: 'Off the tawa, onto the plate' },
      right: {
        type: 'list',
        title: 'Shaak & Rotli',
        intro: 'The sabzi changes with the market.',
        items: [
          ['Sev Tameta nu Shaak', 'Tomato curry finished with crisp sev', 160, true],
          ['Undhiyu', 'Winter vegetables with methi muthiya', 240, false],
          ['Bhindi Sambhariya', 'Okra stuffed with peanut and coconut', 170, true],
          ['Ringan Bataka', 'Brinjal and potato, home masala', 150, false],
          ['Phulka (4)', 'Thin wheat rotis, ghee on request', 60, true],
          ['Bajra Rotla', 'Millet flatbread with white butter', 50, true],
        ],
      },
    },
    {
      id: 'mithai',
      tab: 'Mithai',
      left: { type: 'photo', img: '/images/jain/shrikhand.webp', title: 'Mithai', subtitle: 'Something sweet to end on' },
      right: {
        type: 'list',
        title: 'Mithai',
        intro: 'Made the slow way, with ghee and patience.',
        items: [
          ['Puran Poli', 'Sweet lentil flatbread with ghee', 120, true],
          ['Kesar Shrikhand', 'Hung curd, saffron and pistachio', 110, true],
          ['Moong Dal Halwa', 'Slow-roasted in ghee', 140, true],
          ['Mohanthal', 'Gram-flour fudge with almonds', 100, true],
          ['Basundi', 'Reduced milk with cardamom and nuts', 120, true],
          ['Aamras (seasonal)', 'Fresh mango pulp, served cold', 150, true],
        ],
      },
    },
    {
      id: 'chaas',
      tab: 'Chaas & Sharbat',
      left: { type: 'photo', img: '/images/jain/puran-poli.webp', title: 'Chaas & Sharbat', subtitle: 'Cool glasses for a warm plate' },
      right: {
        type: 'list',
        title: 'Chaas & Sharbat',
        intro: 'Churned, steeped and poured over ice.',
        items: [
          ['Masala Chaas', 'Spiced buttermilk, roasted cumin', 50, true],
          ['Kesar Lassi', 'Thick yogurt, saffron, cardamom', 90, true],
          ['Aam Panna', 'Raw mango, black salt, mint', 70, true],
          ['Kokum Sharbat', 'Tart, ruby-red and cooling', 60, true],
          ['Variyali Sharbat', 'Fennel and rock sugar', 60, true],
          ['Masala Chai', 'Ginger, cardamom, full-cream milk', 40, true],
        ],
      },
    },
    {
      id: 'tasting',
      tab: 'Tasting',
      left: {
        type: 'tasting',
        title: 'The',
        titleAccent: 'Thali',
        titleEnd: 'Tasting',
        courses: [
          'Farsan trio, fresh off the steamer',
          'Dal and kadhi, side by side',
          'Two seasonal shaaks',
          'Phulka, bajra rotla and jeera rice',
          'Masala chaas, poured at the table',
          'Mithai of the day',
        ],
        price: '₹650',
        per: 'per guest',
        priceValue: 650, // ₹, used for the order total
        cta: 'Add to my order',
      },
      right: {
        type: 'thanks',
        title: 'Thank you',
        text: 'Thank you for eating with us. Every plate here is cooked the way our families cook at home, and refilled until you say stop.',
      },
    },
  ],
}

// ------------------------------------------------------------ the ribbons
export const RIBBONS = {
  main: ['Masala Chaas', 'Kesar Lassi', 'Aamras Season', 'Sunday Thali', 'Unlimited Refills', 'Fresh Phulkas'],
  thin: ['Home-style Indian kitchen', 'Jain on request', 'Cooked after you order', 'Family tables welcome'],
}
