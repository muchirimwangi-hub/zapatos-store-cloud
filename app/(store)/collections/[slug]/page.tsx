import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { ArrowRight } from "lucide-react"
import { createStaticClient } from "@/lib/supabase/static"
import { COLLECTIONS, getCollectionBySlug } from "@/lib/collections"
import { SITE_CONFIG } from "@/lib/site-config"

export const revalidate = 3600
export const dynamicParams = false

interface CollectionPageProps {
  params: Promise<{ slug: string }>
}

interface ProductRow {
  id: string
  slug: string
  name: string
  price: number | null
  images: unknown
  category: string | null
  short_description: string | null
}

function getPrimaryImage(images: unknown): string {
  if (!Array.isArray(images) || images.length === 0) {
    return "/opengraph-image.jpeg"
  }
  const first = images[0]
  if (typeof first === "string" && first.trim()) return first.trim()
  if (first && typeof first === "object" && "url" in first) {
    const url = String((first as { url?: unknown }).url || "").trim()
    if (url) return url
  }
  return "/opengraph-image.jpeg"
}

export async function generateStaticParams() {
  return COLLECTIONS.map((col) => ({ slug: col.slug }))
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params
  const collection = getCollectionBySlug(slug)

  if (!collection) {
    return { title: "Collection Not Found" }
  }

  const canonicalUrl = `${SITE_CONFIG.url}/collections/${collection.slug}`

  return {
    title: collection.title,
    description: collection.metaDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${collection.title} | ${SITE_CONFIG.name}`,
      description: collection.metaDescription,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      locale: "en_KE",
      type: "website",
      images: [{ url: "/opengraph-image.jpeg", width: 1200, height: 630, alt: collection.h1 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${collection.title} | ${SITE_CONFIG.name}`,
      description: collection.metaDescription,
      images: ["/opengraph-image.jpeg"],
    },
  }
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { slug } = await params
  const collection = getCollectionBySlug(slug)

  if (!collection) {
    notFound()
  }

  const supabase = createStaticClient()
  const { data: allProducts } = await supabase
    .from("products")
    .select("id, slug, name, price, images, category, short_description")
    .eq("is_active", true)
    .order("created_at", { ascending: false })

  const products: ProductRow[] = ((allProducts || []) as ProductRow[]).filter((p) => {
    const haystack = `${p.category || ""} ${p.name || ""} ${p.slug || ""}`.toLowerCase()
    return collection.matchKeywords.some((kw) => haystack.includes(kw))
  })

  const canonicalUrl = `${SITE_CONFIG.url}/collections/${collection.slug}`

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_CONFIG.url },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_CONFIG.url}/shop` },
          { "@type": "ListItem", position: 3, name: collection.name, item: canonicalUrl },
        ],
      },
      {
        "@type": "CollectionPage",
        name: collection.title,
        description: collection.metaDescription,
        url: canonicalUrl,
      },
      {
        "@type": "FAQPage",
        mainEntity: collection.faqs.map((faq) => ({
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

      <div className="max-w-6xl mx-auto space-y-14">
        {/* Breadcrumb & Header */}
        <header className="space-y-4 max-w-3xl">
          <nav aria-label="Breadcrumb" className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 flex items-center gap-2">
            <Link href="/" className="hover:text-zinc-900 dark:hover:text-white">Home</Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-zinc-900 dark:hover:text-white">Shop</Link>
            <span>/</span>
            <span className="text-zinc-900 dark:text-white">{collection.name}</span>
          </nav>

          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-zinc-950 dark:text-white">
            {collection.h1}
          </h1>

          <p className="text-sm md:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {collection.intro}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/wholesale"
              className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider px-4 py-2.5 border border-zinc-900 dark:border-white text-zinc-950 dark:text-white hover:bg-zinc-950 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition-colors"
            >
              Bulk / Team Orders (20+ pcs)
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/size-guide"
              className="inline-flex items-center text-xs font-mono uppercase tracking-wider px-4 py-2.5 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              View Size Guide
            </Link>
          </div>
        </header>

        {/* Product Grid */}
        <section aria-label={`${collection.name} products`}>
          {products.length === 0 ? (
            <div className="border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-3">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                No items matched this filter right now. Browse our full catalog instead.
              </p>
              <Link href="/shop" className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider underline">
                Go to Shop All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => {
                const imgSrc = getPrimaryImage(product.images)
                const priceNum = Number(product.price) || 0

                return (
                  <Link
                    key={product.id}
                    href={`/shop/${product.slug}`}
                    className="group border border-zinc-200 dark:border-zinc-800 hover:border-zinc-950 dark:hover:border-white transition-colors flex flex-col bg-white dark:bg-[#0C0C10]"
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                      <img
                        src={imgSrc}
                        alt={`${product.name} – ${SITE_CONFIG.name} Kenya`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white line-clamp-2">
                        {product.name}
                      </h2>
                      <p className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                        {priceNum > 0 ? `KSh ${priceNum.toLocaleString()}` : "View Options"}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* Quick Comparison Table */}
        <section className="space-y-4">
          <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
            Quick Comparison
          </h2>
          <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-zinc-50 dark:bg-zinc-900 font-mono uppercase tracking-wider text-zinc-500">
                <tr>
                  {collection.comparison.headers.map((header) => (
                    <th key={header} className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                {collection.comparison.rows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, cellIdx) => (
                      <td key={cellIdx} className="px-4 py-3">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Collection FAQs */}
        <section className="space-y-4">
          <h2 className="text-sm font-black uppercase tracking-widest text-zinc-950 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {collection.faqs.map((faq) => (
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