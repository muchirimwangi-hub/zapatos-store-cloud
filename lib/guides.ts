export interface GuideSection {
  heading: string
  paragraphs: string[]
  bullets?: string[]
  table?: { headers: string[]; rows: string[][] }
}

export interface GuideConfig {
  slug: string
  title: string
  metaDescription: string
  h1: string
  summary: string
  author: string
  publishedAt: string
  updatedAt: string
  ctaLabel: string
  ctaHref: string
  sections: GuideSection[]
  faqs: Array<{ question: string; answer: string }>
}

export const GUIDES: GuideConfig[] = [
  {
    slug: "dri-fit-vs-cotton-gym-wear-kenya",
    title: "Dri-Fit vs Cotton Gym Wear in Kenya: Which Should You Buy?",
    metaDescription:
      "Compare moisture-wicking Dri-Fit polyester blends vs cotton for gym training, running, and football in Kenya's climate.",
    h1: "Dri-Fit vs Cotton Gym Wear in Kenya",
    summary:
      "Choose Dri-Fit activewear for intense gym sessions, running, and football because synthetic moisture-wicking fibers pull sweat away from the skin and dry rapidly. Stick to cotton only for low-sweat lounging or casual wear.",
    author: "Zapatos Cave Team",
    publishedAt: "2026-12-21",
    updatedAt: "2026-12-21",
    ctaLabel: "Shop Dri-Fit T-Shirts",
    ctaHref: "/collections/dri-fit-tshirts",
    sections: [
      {
        heading: "Side-by-Side Comparison",
        paragraphs: [
          "The right fabric depends on how hard you sweat and how frequently you wash your training kit.",
        ],
        table: {
          headers: ["Factor", "Dri-Fit Synthetic", "Standard Cotton"],
          rows: [
            ["Sweat management", "Wicks moisture to evaporate fast", "Absorbs sweat and stays wet"],
            ["Weight during workout", "Stays light throughout", "Gets heavy and clings"],
            ["Dry time after wash", "Fast air-dry", "Slower, especially in cool weather"],
            ["Shape & color retention", "Holds fit & resists fading well", "Shrinks/fades faster with frequent washes"],
            ["Best use", "Gym, HIIT, running, football, team kits", "Casual errands & light stretching"],
          ],
        },
      },
      {
        heading: "When Dri-Fit Is Worth the Extra Shilling",
        paragraphs: [
          "If you train 3–6 days a week, commute straight from the gym, or order kits for a sports team, Dri-Fit reduces chafing, odors, and drying delays between sessions.",
        ],
        bullets: [
          "High-intensity workouts and indoor gyms with limited airflow",
          "Midday outdoor runs, football training, and corporate sports days",
          "Overnight trips where you need a washed tee dry by morning",
        ],
      },
    ],
    faqs: [
      {
        question: "How do I wash Dri-Fit activewear so it lasts longer?",
        answer:
          "Wash in cold or cool water with mild detergent, skip fabric softeners (they clog moisture-wicking fibers), and air-dry in shade instead of using high heat.",
      },
    ],
  },
  {
    slug: "how-to-order-team-and-corporate-sportswear-kenya",
    title: "How to Order Bulk Team & Corporate Sportswear in Kenya",
    metaDescription:
      "Step-by-step checklist for ordering 20, 30, 50, or 100+ Dri-Fit t-shirts, polos, shorts, and tracksuits for events and teams in Kenya.",
    h1: "How to Order Team & Corporate Sportswear in Kenya",
    summary:
      "Lock in bulk sportswear faster by finalizing your garment style, total quantity, color preference, size split, branding plan, and event date before requesting quotes.",
    author: "Zapatos Cave Team",
    publishedAt: "2026-12-21",
    updatedAt: "2026-12-21",
    ctaLabel: "Request a Wholesale Quote",
    ctaHref: "/wholesale",
    sections: [
      {
        heading: "5-Step Bulk Ordering Checklist",
        paragraphs: [
          "Most delays on corporate retreats, marathons, and club orders happen because size splits or deadlines arrive late. Use this sequence to move from inquiry to dispatch smoothly:",
        ],
        bullets: [
          "1. Pick the right garment for the activity: Onli Fresh Dri-Fit tees for active events, Vapor Polos for corporate days, or Tracksuits for travel kits.",
          "2. Confirm headcount plus a small buffer: add 2–3 extra M/L/XL pieces for late sign-ups.",
          "3. Collect sizes early using exact chest/waist ranges from our size guide instead of guessing.",
          "4. Decide on branding lead time: if printing or embroidery is required, confirm artwork and allow extra turnaround days before your event.",
          "5. Choose Nakuru showroom pickup or courier dispatch (allow 1–3 business days for delivery to Nairobi, Mombasa, Kisumu, or Eldoret).",
        ],
      },
    ],
    faqs: [
      {
        question: "What quantities qualify for bulk quotes at Zapatos Cave?",
        answer:
          "Bulk inquiries start at 20 pieces, with tiered pricing for 30, 50, and 100+ piece orders based on live stock and garment type.",
      },
    ],
  },
  {
    slug: "2-in-1-running-shorts-vs-regular-gym-shorts",
    title: "2-in-1 Running Shorts vs Regular Gym Shorts: Which Is Better?",
    metaDescription:
      "Learn the difference between 2-in-1 brief-lined running shorts and single-layer Dri-Fit gym shorts for lifting, cardio, and football.",
    h1: "2-in-1 Running Shorts vs Regular Gym Shorts",
    summary:
      "2-in-1 running shorts add a fitted inner liner that prevents chafing and often includes a secure pocket for your phone, making them ideal for running and leg day. Single-layer Dri-Fit shorts feel looser and cooler for football and casual workouts.",
    author: "Zapatos Cave Team",
    publishedAt: "2026-12-21",
    updatedAt: "2026-12-21",
    ctaLabel: "Shop Gym & Running Shorts",
    ctaHref: "/collections/gym-shorts",
    sections: [
      {
        heading: "Key Differences",
        paragraphs: [
          "Both options use breathable performance fabrics, so the decision comes down to support, pocket stability, and preferred drape.",
        ],
        table: {
          headers: ["Feature", "2-in-1 Lined Shorts", "Regular Dri-Fit Shorts"],
          rows: [
            ["Chafing protection", "High (fitted inner liner)", "Depends on separate underwear"],
            ["Squats & deadlifts", "Added coverage and confidence", "More airy, check length"],
            ["Phone bounce", "Minimal inside liner pocket", "Higher in loose side pockets"],
            ["Feel", "Supportive athletic hug", "Loose, lightweight airflow"],
          ],
        },
      },
    ],
    faqs: [
      {
        question: "Should I size up in 2-in-1 shorts?",
        answer:
          "Most shoppers order their normal waist size for a supportive fit. If you are between sizes or prefer a looser thigh fit, size up once.",
      },
    ],
  },
  {
    slug: "tracksuit-and-activewear-sizing-care-guide-kenya",
    title: "Tracksuit & Activewear Sizing and Care Guide",
    metaDescription:
      "How to measure chest, waist, and length accurately at home plus washing tips to protect Dri-Fit tees, leggings, tracksuits, and jackets.",
    h1: "Tracksuit & Activewear Sizing and Care Guide",
    summary:
      "Measure across your chest and natural waist in inches using a soft tape measure before comparing against our product tables. Wash performance gear cold, avoid fabric softener, and air-dry in shade to preserve stretch and color.",
    author: "Zapatos Cave Team",
    publishedAt: "2026-12-21",
    updatedAt: "2026-12-21",
    ctaLabel: "Open Full Size Guide",
    ctaHref: "/size-guide",
    sections: [
      {
        heading: "How to Measure in 2 Minutes",
        paragraphs: [
          "Never rely strictly on a tag from a different brand — athletic cuts differ across styles.",
        ],
        bullets: [
          "Chest: Wrap the tape around the fullest part of your chest under the arms, keeping it level.",
          "Waist: Measure around your natural waistline where joggers or shorts sit comfortably.",
          "Hips (leggings & capris): Measure around the widest part of your hips and glutes.",
          "Length: Measure from the highest shoulder point next to the collar straight down to the hem.",
        ],
      },
      {
        heading: "Simple Care Rules That Extend Garment Life",
        paragraphs: [
          "Heat and harsh additives are the main causes of worn-out elastic and lingering gym odor.",
        ],
        bullets: [
          "Turn printed tees, jackets, and leggings inside out before washing.",
          "Use cool water and mild liquid detergent — skip bleach and fabric softener.",
          "Hang dry in a shaded, ventilated area rather than direct midday sun.",
        ],
      },
    ],
    faqs: [
      {
        question: "What if an item doesn't fit after delivery?",
        answer:
          "Unworn eligible items with original tags intact qualify for a 5-day goods-for-goods exchange (customer covers return and reshipment courier fees; compression baselayers and undergarments are exempt).",
      },
    ],
  },
]

export function getGuideBySlug(slug: string): GuideConfig | undefined {
  return GUIDES.find((g) => g.slug === slug)
}