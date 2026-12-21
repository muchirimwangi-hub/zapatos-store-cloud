export interface CollectionConfig {
  slug: string
  name: string
  title: string
  metaDescription: string
  h1: string
  intro: string
  updatedAt: string
  matchKeywords: string[]
  comparison: {
    headers: string[]
    rows: string[][]
  }
  faqs: Array<{ question: string; answer: string }>
}

export const COLLECTIONS: CollectionConfig[] = [
  {
    slug: "dri-fit-tshirts",
    name: "Dri-Fit T-Shirts & Polos",
    title: "Dri-Fit T-Shirts & Polos in Kenya",
    metaDescription:
      "Shop breathable Dri-Fit gym t-shirts, running tops, and Vapor Polo shirts in Kenya. Sizes S–3XL. Pickup in Nakuru or 1–3 day delivery to Nairobi & countrywide.",
    h1: "Dri-Fit T-Shirts & Polos",
    intro:
      "Lightweight, quick-dry training tees and collared polos built for gyms, football pitches, road runs, and corporate team-building events across Kenya. Available individually or in bulk quantities from our Nakuru showroom with countrywide courier delivery.",
    updatedAt: "2026-12-21",
    matchKeywords: ["tshirt", "t-shirt", "polo", "top", "crop", "long-sleeve"],
    comparison: {
      headers: ["Style", "Best For", "Typical Price", "Available Fit"],
      rows: [
        ["Onli Fresh Unisex Dri-Fit Tee", "Daily gym, football & running", "KSh 2,100 – KSh 2,500", "S–3XL (Short / Long / Sleeveless)"],
        ["Men's Vapor Polo", "Golf, corporate & team events", "KSh 2,500", "M–2XL"],
        ["Run Division Crop Top", "Studio & warm-weather training", "KSh 1,500", "Athletic cropped fit"],
      ],
    },
    faqs: [
      {
        question: "Do you sell Dri-Fit t-shirts in bulk for teams or companies?",
        answer:
          "Yes. We supply orders of 20, 30, 50, and 100+ pieces for marathons, corporate team-building, gyms, and resellers. Visit /wholesale or message us on WhatsApp with your sizes, colors, and deadline for a tiered quote.",
      },
      {
        question: "How fast is delivery to Nairobi, Mombasa, Kisumu, or Eldoret?",
        answer:
          "In-stock orders can be picked up at our Nakuru store or dispatched for 1–3 business day courier delivery across Kenya.",
      },
    ],
  },
  {
    slug: "gym-shorts",
    name: "Gym & Running Shorts",
    title: "Gym Shorts & 2-in-1 Running Shorts in Kenya",
    metaDescription:
      "Shop breathable Dri-Fit gym shorts, 2-in-1 brief-lined running shorts, and biker shorts in Kenya. Nakuru pickup & 1–3 day delivery nationwide.",
    h1: "Gym & Running Shorts",
    intro:
      "Moisture-wicking athletic shorts for lifting, running, football, and everyday training in Kenya. Choose between 2-in-1 liner styles for added support and phone storage, or lightweight single-layer Dri-Fit cuts for maximum airflow.",
    updatedAt: "2026-12-21",
    matchKeywords: ["short", "biker"],
    comparison: {
      headers: ["Type", "Built-In Liner", "Best For"],
      rows: [
        ["2-in-1 Brief-Lined Shorts", "Yes", "Running, HIIT, leg day & carrying phones securely"],
        ["Single-Layer Dri-Fit Shorts", "No", "Football, warm-weather workouts & relaxed wear"],
        ["Pocket Biker Shorts", "Compression fit", "Studio, cycling & outdoor jogging"],
      ],
    },
    faqs: [
      {
        question: "Are bulk shorts available for clubs and resellers?",
        answer:
          "Yes. We fulfill bulk requests for 20–100+ shorts subject to live stock and colorway selection. Check /wholesale to request availability.",
      },
      {
        question: "Can I exchange shorts if I pick the wrong size?",
        answer:
          "Unworn shorts with original tags intact qualify for a 5-day goods-for-goods exchange (customer covers courier fees; no cash refunds).",
      },
    ],
  },
  {
    slug: "tracksuits",
    name: "Premium Tracksuits & Joggers",
    title: "Tracksuits & Joggers in Kenya",
    metaDescription:
      "Shop Hooded Division tracksuits, joggers, and golf trousers in Kenya. Tailored athletic fit with Nakuru pickup and fast nationwide courier delivery.",
    h1: "Premium Tracksuits & Joggers",
    intro:
      "Structured synthetic tracksuits and athletic joggers balanced for cool mornings, travel, warm-ups, and clean off-pitch wear in Kenya. Designed to hold shape without bulky excess fabric.",
    updatedAt: "2026-12-21",
    matchKeywords: ["tracksuit", "jogger", "trouser"],
    comparison: {
      headers: ["Item", "Typical Price", "Best For"],
      rows: [
        ["Hooded Division Tracksuit (Full Set)", "KSh 6,500", "Travel, warm-ups & coordinated team kits"],
        ["Hooded Division Joggers", "KSh 3,500", "Daily training, commuting & casual wear"],
        ["Men's Titleist Golf Trousers", "See product page", "Smart-athletic & course wear"],
      ],
    },
    faqs: [
      {
        question: "What sizes do your tracksuits and joggers come in?",
        answer:
          "Men's and unisex jogger waist sizing typically spans M (28–30\") through 2XL (34–38\"). Always confirm exact garment measurements on our /size-guide page.",
      },
    ],
  },
  {
    slug: "compression-wear",
    name: "Compression Wear & Leggings",
    title: "Compression Wear, Tights & Leggings in Kenya",
    metaDescription:
      "Shop men's compression tights, high-waist gym leggings, and capris in Kenya. Supportive stretch fabric with Nakuru pickup and countrywide delivery.",
    h1: "Compression Wear & Leggings",
    intro:
      "High-tension compression tights and supportive studio leggings engineered to stay put during squats, sprints, and long training blocks without restricting range of motion.",
    updatedAt: "2026-12-21",
    matchKeywords: ["compression", "tight", "legging", "capri"],
    comparison: {
      headers: ["Style", "Typical Price", "Notes"],
      rows: [
        ["Run Division Onli Fresh Leggings", "KSh 1,800", "Pocketed active fit, high stretch"],
        ["Men's Compression Gym Tights", "See product page", "Base-layer support for lifting & running"],
        ["Capri & 3/4 Tights", "See product page", "Cropped below-knee breathable coverage"],
      ],
    },
    faqs: [
      {
        question: "Are compression baselayers eligible for exchange?",
        answer:
          "Under our hygiene policy, targeted muscular compression baselayers, athletic socks, and undergarments are final sale and exempt from exchanges. Check /size-guide carefully before ordering.",
      },
    ],
  },
  {
    slug: "jackets",
    name: "Training & Trailwind Jackets",
    title: "Running & Outdoor Jackets in Kenya",
    metaDescription:
      "Shop lightweight 1-layer hooded jackets, 2-layer Trailwind jackets, and packable windrunners in Kenya. Nakuru pickup & nationwide delivery.",
    h1: "Training & Trailwind Jackets",
    intro:
      "Packable wind-resistant layers built for chilly Nakuru mornings, trail runs, hiking trips, and wet-weather commutes across Kenya without overheating.",
    updatedAt: "2026-12-21",
    matchKeywords: ["jacket", "wind-runner", "windrunner", "trailwind"],
    comparison: {
      headers: ["Model", "Layering", "Typical Price", "Best For"],
      rows: [
        ["Hooded Division 1-Layer Jacket", "Single shell", "KSh 3,000", "Warm-ups & light wind protection"],
        ["2-Layer Trailwind Jacket", "Dual layer", "KSh 3,500", "Cool mornings, travel & hiking"],
        ["Packable Windrunner", "Ultra-light", "See product page", "Road runs & easy bag storage"],
      ],
    },
    faqs: [
      {
        question: "How do I choose between a 1-layer and 2-layer jacket?",
        answer:
          "Pick a 1-layer jacket for active cardio and mild wind where breathability comes first. Choose a 2-layer Trailwind jacket if you want extra warmth for early mornings, travel, or highland weather.",
      },
    ],
  },
]

export function getCollectionBySlug(slug: string): CollectionConfig | undefined {
  return COLLECTIONS.find((c) => c.slug === slug)
}