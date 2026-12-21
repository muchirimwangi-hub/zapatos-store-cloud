import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight, Check, MapPin, Phone, Clock, Mail } from "lucide-react"
import { SITE_CONFIG } from "@/lib/site-config"

export const revalidate = false

const canonicalUrl = `${SITE_CONFIG.url}/wholesale`

export const metadata: Metadata = {
  title: "Wholesale & Bulk Sportswear Orders in Kenya (20–100+ pcs)",
  description: `Order bulk Dri-Fit t-shirts, polos, gym shorts, tracksuits, and jackets in Kenya from ${SITE_CONFIG.name}. Ideal for teams, marathons, corporate events & resellers. Nakuru pickup or nationwide delivery.`,
  alternates: { canonical: canonicalUrl },
  openGraph: {
    title: `Wholesale & Bulk Sportswear Kenya | ${SITE_CONFIG.name}`,
    description:
      "Bulk pricing on Dri-Fit t-shirts, shorts, polos, tracksuits, and jackets for teams, corporate events, marathons & resellers across Kenya.",
    url: canonicalUrl,
    siteName: SITE_CONFIG.name,
    locale: "en_KE",
    type: "website",
    images: [{ url: "/opengraph-image.jpeg", width: 1200, height: 630, alt: "Zapatos Cave Wholesale Sportswear Kenya" }],
  },
}

const WHOLESALE_FAQS = [
  {
    question: "What is the minimum order quantity (MOQ) for wholesale pricing?",
    answer:
      "Bulk quotes start from 20 pieces per inquiry, with tiered pricing for 30, 50, and 100+ piece orders depending on style, color availability, and fabric line.",
  },
  {
    question: "Can we inspect samples before placing a bulk order?",
    answer: `Yes. Visit our showroom at ${SITE_CONFIG.streetAddress}, ${SITE_CONFIG.city} (${SITE_CONFIG.hoursDisplay}) to inspect fabrics, stitching, and sizing in person.`,
  },
  {
    question: "Do you handle custom logos, printing, or embroidery?",
    answer:
      "We supply unbranded sportswear ready for printing or embroidery and can recommend vetted third-party branding partners when you need corporate logos, event names, or team numbering.",
  },
  {
    question: "How long does bulk fulfillment take and do you deliver outside Nakuru?",
    answer:
      "Ready in-stock quantities dispatch within 1–2 business days via courier across Kenya (Nairobi, Mombasa, Kisumu, Eldoret, and major towns). Large custom-sourced orders depend on colorway and stock lead times, confirmed before payment.",
  },
  {
    question: "How do wholesale payments work?",
    answer:
      "Orders can be settled via M-Pesa (IntaSend / direct till/paybill confirmation) or Pesapal once your size breakdown and stock availability are confirmed.",
  },
]

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_CONFIG.url },
        { "@type": "ListItem", position: 2, name: "Wholesale & Bulk Orders", item: canonicalUrl },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: WHOLESALE_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ],
}

export default function WholesalePage() {
  const quoteUrl = SITE_CONFIG.whatsappUrl(
    "Hi Zapatos Cave, I'd like a bulk/wholesale quote.\n- Product(s): \n- Quantity (20/30/50/100+): \n- Colors & Sizes: \n- Needed By: \n- Delivery Town: "
  )

  return (
    <main className="min-h-screen bg-white dark:bg-[#08080A] pt-24 pb-20 px-6 transition-colors duration-500">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="max-w-5xl mx-auto space-y-16">
        {/* Hero */}
        <header className="space-y-5 max-w-3xl">
          <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-zinc-400">
            Corporate · Sports Teams · Events · Resellers
          </p>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-zinc-950 dark:text-white">
            Wholesale &amp; Bulk Sportswear in Kenya
          </h1>
          <p className="text-sm md:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {SITE_CONFIG.name} supplies bulk Dri-Fit t-shirts, polos, 2-in-1 running shorts, tracksuits, joggers, and jackets from our Nakuru showroom to teams, corporate retreats, marathons, gyms, and retail partners nationwide. Quotes start at <strong>20 pieces</strong>.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={quoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider px-5 py-3 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 transition-opacity"
            >
              Request Bulk Quote on WhatsApp
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/size-guide"
              className="inline-flex items-center text-xs font-mono uppercase tracking-wider px-5 py-3 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-950 dark:hover:border-white transition-colors"
            >
              Check Size Guide
            </Link>
          </div>
        </header>

        {/* Quantity Tiers */}
        <section className="space-y-4">
          <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
            Bulk Quantity Tiers
          </h2>
          <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-zinc-50 dark:bg-zinc-900 font-mono uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">Order Volume</th>
                  <th className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">Best Suited For</th>
                  <th className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">Pricing Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                <tr>
                  <td className="px-4 py-3 font-bold">20 – 29 pcs</td>
                  <td className="px-4 py-3">Small teams, gyms &amp; starter resellers</td>
                  <td className="px-4 py-3">Quoted from live stock per style</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold">30 – 49 pcs</td>
                  <td className="px-4 py-3">Corporate retreats, clubs &amp; local tournaments</td>
                  <td className="px-4 py-3">Tiered bulk rate based on size/color mix</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold">50 – 99 pcs</td>
                  <td className="px-4 py-3">Marathons, institutions &amp; multi-branch teams</td>
                  <td className="px-4 py-3">Priority wholesale rate + batch dispatch</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold">100+ pcs</td>
                  <td className="px-4 py-3">Large campaigns &amp; regional retail distribution</td>
                  <td className="px-4 py-3">Custom sourcing &amp; volume quote</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Core Bulk Lines & Checklist */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="border border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
              Core Bulk Product Lines
            </h2>
            <ul className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300">
              {[
                { label: "Dri-Fit T-Shirts & Polos (S–3XL)", href: "/collections/dri-fit-tshirts" },
                { label: "Gym & 2-in-1 Running Shorts", href: "/collections/gym-shorts" },
                { label: "Tracksuits & Joggers", href: "/collections/tracksuits" },
                { label: "Compression Wear & Leggings", href: "/collections/compression-wear" },
                { label: "1-Layer & 2-Layer Trailwind Jackets", href: "/collections/jackets" },
              ].map((item) => (
                <li key={item.href} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-zinc-950 dark:text-white" />
                    {item.label}
                  </span>
                  <Link href={item.href} className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-zinc-950 dark:hover:text-white underline">
                    View
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
              What to Send for a Fast Quote
            </h2>
            <ol className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300 list-decimal list-inside">
              <li>Product style (e.g., Onli Fresh Dri-Fit tee, Vapor Polo, or 2-in-1 shorts)</li>
              <li>Total quantity needed (20, 30, 50, 100+ pcs)</li>
              <li>Preferred color(s) and size split (S to 3XL / 4XL)</li>
              <li>Event date or target delivery deadline</li>
              <li>Pickup in Nakuru or delivery town (Nairobi, Mombasa, Kisumu, etc.)</li>
            </ol>
          </div>
        </section>

        {/* Showroom Details */}
        <section className="border border-zinc-200 dark:border-zinc-800 p-6 bg-zinc-50 dark:bg-[#0C0C10] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> Showroom
            </p>
            <p className="text-zinc-800 dark:text-zinc-200 font-semibold">{SITE_CONFIG.streetAddress}, {SITE_CONFIG.city}</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> Hours
            </p>
            <p className="text-zinc-800 dark:text-zinc-200 font-semibold">{SITE_CONFIG.hoursDisplay}</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" /> Phone / WhatsApp
            </p>
            <p className="text-zinc-800 dark:text-zinc-200 font-semibold">{SITE_CONFIG.phoneDisplay}</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" /> Email
            </p>
            <p className="text-zinc-800 dark:text-zinc-200 font-semibold">{SITE_CONFIG.email}</p>
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-4">
          <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
            Wholesale FAQs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {WHOLESALE_FAQS.map((faq) => (
              <div key={faq.question} className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
                  {faq.question}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}