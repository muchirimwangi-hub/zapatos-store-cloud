export const SITE_CONFIG = {
  name: 'Zapatos Cave',
  legalName: 'Zapatos Cave Kenya',
  alternateName: 'Zapatos Caves',
  url: 'https://www.zapatoscave.com',
  phone: '+254720383601',
  phoneDisplay: '+254 720 383601',
  email: 'info@zapatoscave.com',
  streetAddress: 'Lams Business Mall, Shop No. 06, Kenyatta Avenue', // match GBP exactly
  city: 'Nakuru',
  postalCode: '20100',
  country: 'KE',
  hoursDisplay: 'Mon — Sat: 8:30am – 5:30pm (Sunday: Closed)',
  mapsUrl:
    'https://www.google.com/maps/place/Zapatos+Caves/@-0.2840666,36.0671741,17z/data=!3m1!4b1!4m6!3m5!1s0x18298d9a74de6def:0x83c4bc8d66938969!8m2!3d-0.284072!4d36.0720397!16s%2Fg%2F11fb0k4r8d',
  whatsappUrl: (message = "Hi Zapatos Cave, I'm reaching out from your website") =>
    `https://wa.me/254720383601?text=${encodeURIComponent(message)}`,
  socials: {
    instagram: 'https://www.instagram.com/zapatoscave',
    tiktok: 'https://www.tiktok.com/@zapatoscaveske',
    x: 'https://x.com/zapatoscaveske',
    facebook: 'https://www.facebook.com/p/ZapatosCaves-100084245574334/',
  },
} as const