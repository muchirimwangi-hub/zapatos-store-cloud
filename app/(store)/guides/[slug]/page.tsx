import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { ArrowRight } from "lucide-react"
import { GUIDES, getGuideBySlug } from "@/lib/guides"
import { SITE_CONFIG } from "@/lib/site-config"

export const revalidate = false
export const dynamicParams = false

interface GuidePageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params
  const guide = getGuideBySlug(slug)

  if (!guide) {
    return { title: "Guide Not Found" }
  }

  const canonicalUrl = `${SITE_CONFIG.url}/guides/${guide.slug}`

  return {
    title: guide.title,
    description: guide.metaDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${guide.title} | ${SITE_CONFIG.name}`,
      description: guide.metaDescription,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      locale: "en_KE",
      type: "article",
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt,
      images: [{ url: "/opengraph-image.jpeg", width: 1200, height: 630, alt: guide.h1 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${guide.title} | ${SITE_CONFIG.name}`,
      description: guide.metaDescription,
      images: ["/opengraph-image.jpeg"],
    },
  }
}

export default async function GuidePage({ params }: GuidePageProps) {
  const { slug } = await params
  const guide = getGuideBySlug(slug)

  if (!guide) {
    notFound()
  }

  const canonicalUrl = `${SITE_CONFIG.url}/guides/${guide.slug}`

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_CONFIG.url },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_CONFIG.url}/guides` },
          { "@type": "ListItem", position: 3, name: guide.h1, item: canonicalUrl },
        ],
      },
      {
        "@type": "Article",
        headline: guide.h1,
        description: guide.metaDescription,
        datePublished: guide.publishedAt,
        dateModified: guide.updatedAt,
        author: { "@type": "Organization", name: guide.author },
        publisher: {
          "@type": "Organization",
          name: SITE_CONFIG.name,
          logo: { "@type": "ImageObject", url: `${SITE_CONFIG.url}/icon.jpeg` },
        },
        mainEntityOfPage: canonicalUrl,
      },
      {
        "@type": "FAQPage",
        mainEntity: guide.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  }

  return (
    <main className="min-h-screen bg-white dark:bg-[#08080A] pt-24 pb-20 px-6 transition-colors duration-500">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <article className="max-w-3xl mx-auto space-y-10">
        <header className="space-y-4">
          <nav aria-label="Breadcrumb" className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 flex items-center gap-2">
            <Link href="/" className="hover:text-zinc-900 dark:hover:text-white">Home</Link>
            <span>/</span>
            <Link href="/guides" className="hover:text-zinc-900 dark:hover:text-white">Guides</Link>
          </nav>

          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-zinc-950 dark:text-white">
            {guide.h1}
          </h1>

          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
            By {guide.author} · Last updated {guide.updatedAt}
          </p>

          {/* Direct Answer Summary (AEO/GEO) */}
          <div className="border-l-2 border-zinc-950 dark:border-white bg-zinc-50 dark:bg-[#0C0C10] p-5">
            <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1.5">
              Quick Answer
            </p>
            <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
              {guide.summary}
            </p>
          </div>
        </header>

        {guide.sections.map((section) => (
          <section key={section.heading} className="space-y-4">
            <h2 className="text-lg font-black uppercase tracking-tight text-zinc-950 dark:text-white">
              {section.heading}
            </h2>
            {section.paragraphs.map((p, i) => (
              <p key={i} className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {p}
              </p>
            ))}
            {section.bullets && (
              <ul className="list-disc list-inside space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                {section.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
            {section.table && (
              <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-zinc-50 dark:bg-zinc-900 font-mono uppercase tracking-wider text-zinc-500">
                    <tr>
                      {section.table.headers.map((h) => (
                        <th key={h} className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                    {section.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-3">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}

        {/* FAQs */}
        <section className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
            Frequently Asked Questions
          </h2>
          {guide.faqs.map((faq) => (
            <div key={faq.question} className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
                {faq.question}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {faq.answer}
              </p>
            </div>
          ))}
        </section>

        {/* CTA */}
        <div className="pt-4">
          <Link
            href={guide.ctaHref}
            className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider px-5 py-3 bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 transition-opacity"
          >
            {guide.ctaLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </article>
    </main>
  )
}