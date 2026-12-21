import React from "react"
import type { Metadata } from "next"
import { SITE_CONFIG } from "@/lib/site-config"

export const metadata: Metadata = {
  title: "FAQ – Payments, Delivery, Sizing & Exchanges",
  description:
    "Frequently asked questions about Zapatos Cave shipping, M-Pesa (IntaSend) and Pesapal payments, exchanges, and sportswear sizing in Kenya.",
  alternates: { canonical: `${SITE_CONFIG.url}/faq` },
}

const faqs = [
  {
    category: "Orders & Payments",
    q: "How do I pay for my order?",
    a: "We accept secure payments via M-Pesa (powered by IntaSend) and Pesapal (card and mobile money payments) directly on zapatoscave.com.",
  },
  {
    category: "Shipping & Location",
    q: "Where is the Zapatos Cave physical store located?",
    a: `Our physical retail studio is located at ${SITE_CONFIG.streetAddress}, ${SITE_CONFIG.city}. You can shop in-store or pick up your online orders here.`,
  },
  {
    category: "Shipping & Location",
    q: "Do you offer nationwide delivery in Kenya?",
    a: "Yes. We ship our athletic wear, tracksuits, and accessories across Kenya. Orders are typically processed and dispatched within 24 hours of confirming payment.",
  },
  {
    category: "Returns & Exchanges",
    q: "Can I return or exchange an item if it doesn't fit?",
    a: "We enforce a strict goods-for-goods exchange-only policy valid within 5 business days of delivery. We do not issue cash refunds. To qualify for an exchange, the item must be unworn, in its original condition with factory tags intact, and the customer covers return and replacement shipping costs.",
  },
  {
    category: "Products & Sizing",
    q: "How do I know which size to order?",
    a: "We provide comprehensive measurements for all men's, women's, and unisex apparel. Please refer to our Size Guide located in the website footer for exact chest, waist, and length measurements in inches.",
  },
  {
    category: "Products & Sizing",
    q: "Are your products authentic and high quality?",
    a: "Absolutely. Zapatos Cave imports sportswear, activewear, and turf football cleats directly from verified international suppliers to ensure high-performance quality and durability for your training systems.",
  },
]

export default function FAQPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  }

  return (
    <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 pt-32 pb-20 md:pb-8 min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="max-w-4xl mx-auto px-6 lg:px-12">
        <div className="text-center mb-20">
          <h1 className="tracking-[0.5em] uppercase font-black text-zinc-950 dark:text-white text-2xl md:text-3xl">
            FAQ
          </h1>
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 mt-4">
            Frequently Asked Questions
          </p>
          <div className="w-8 h-[1px] bg-zinc-900 dark:bg-zinc-800 mx-auto mt-6" />
        </div>

        <div className="space-y-12">
          {faqs.map((faq, index) => (
            <div key={index} className="border-b border-zinc-100 dark:border-zinc-900 pb-8">
              <span className="text-[9px] font-mono uppercase tracking-[0.2em] font-bold text-zinc-400 dark:text-zinc-600 mb-3 block">
                {faq.category}
              </span>
              <h2 className="text-sm md:text-base font-black uppercase tracking-wider text-zinc-950 dark:text-white mb-4">
                {faq.q}
              </h2>
              <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
                {faq.a}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-20 p-8 border border-zinc-100 dark:border-zinc-900 bg-zinc-50/50 dark:bg-[#0C0C10]/20 text-center">
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-950 dark:text-white mb-2">
            Still require assistance?
          </h3>
          <p className="text-xs text-zinc-500 mb-6">
            Reach out to our studio directly for further inquiries.
          </p>
          <div className="flex justify-center gap-4">
            <a
              href={SITE_CONFIG.whatsappUrl("Hi Zapatos Cave, I have a question.")}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[10px] font-mono uppercase tracking-widest font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}