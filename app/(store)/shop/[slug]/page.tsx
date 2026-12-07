export const revalidate = 60

import { getProductBySlug } from '@/lib/supabase/products'
import { createStaticClient } from '@/lib/supabase/static'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import ProductDisplay from '@/components/shop/ProductDisplay'
import type { Metadata } from 'next'

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

const BASE_URL = 'https://zapatoscave.com'

function formatAttributeValues(variants: any[]): { sizes: string[]; colors: string[] } {
  const sizeSet = new Set<string>()
  const colorSet = new Set<string>()

  variants.forEach((v) => {
    const attrs = v.attributes || {}
    Object.entries(attrs).forEach(([key, val]) => {
      const cleanVal = String(val || '').trim()
      if (!cleanVal) return
      const lowerKey = key.toLowerCase()
      if (lowerKey.includes('size')) sizeSet.add(cleanVal)
      if (lowerKey.includes('color') || lowerKey.includes('colour')) colorSet.add(cleanVal)
    })
  })

  return {
    sizes: Array.from(sizeSet),
    colors: Array.from(colorSet),
  }
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)

  if (!product) {
    return {
      title: 'Product Not Found | Zapatos Cave Kenya',
    }
  }

  const supabase = createStaticClient()
  const { data: variants } = await supabase
    .from('product_variants')
    .select('price')
    .eq('product_id', product.id)

  const prices = (variants || [])
    .map((v: any) => Number(v.price))
    .filter((p: number) => p > 0)
  const minPrice = prices.length > 0 ? Math.min(...prices) : Number(product.price) || 0
  const priceTag = minPrice > 0 ? ` – KSh ${minPrice.toLocaleString()}` : ''

  let ogImage = `${BASE_URL}/icon.jpeg`
  if (Array.isArray(product.images) && product.images.length > 0) {
    ogImage = typeof product.images[0] === 'string' ? product.images[0] : product.images[0].url
    if (ogImage.includes('/object/public/')) {
      ogImage =
        ogImage.replace('/object/public/', '/render/image/public/') +
        '?width=800&height=800&quality=70&resize=contain'
    }
  }

  const rawDesc = (product.short_description || product.description || '').replace(/\s+/g, ' ').trim()
  const metaDescription = rawDesc
    ? `Buy ${product.name} in Kenya${priceTag}. ${rawDesc.slice(0, 115)} Pickup in Nakuru or nationwide delivery across Kenya.`
    : `Buy ${product.name} in Kenya${priceTag} at Zapatos Cave. Authentic sportswear, gym gear & athletic apparel with pickup in Nakuru and fast nationwide delivery.`

  const canonicalUrl = `${BASE_URL}/shop/${slug}`

  return {
    title: `${product.name}${priceTag} | Zapatos Cave Kenya`,
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.name}${priceTag} | Zapatos Cave`,
      description: metaDescription,
      url: canonicalUrl,
      siteName: 'Zapatos Cave',
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 800,
          height: 800,
          alt: `${product.name} – Zapatos Cave Kenya`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name}${priceTag} | Zapatos Cave`,
      description: metaDescription,
      images: [ogImage],
    },
  }
}

export async function generateStaticParams() {
  const supabase = createStaticClient()

  const { data: products } = await supabase
    .from('products')
    .select('slug')
    .eq('is_active', true)

  if (!products) return []

  return (products as Array<{ slug: string }>).map((product) => ({
    slug: product.slug,
  }))
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await getProductBySlug(slug)

  if (!product) {
    notFound()
  }

  const supabase = await createClient()

  const { data: variants } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', product.id)
    .order('sku', { ascending: true })

  const { data: allVariants } = await supabase
    .from('product_variants')
    .select('id, stock_quantity')

  const enrichedVariants = (variants || []).map((v: any) => {
    if (v.bundle_parent_id && allVariants) {
      const parentMatch = allVariants.find((pv: any) => pv.id === v.bundle_parent_id)
      return {
        ...v,
        parent: parentMatch ? [parentMatch] : [],
      }
    }
    return v
  })

  // Compute pricing, stock, and option summaries for JSON-LD and AEO block
  const prices = enrichedVariants
    .map((v: any) => Number(v.price))
    .filter((p: number) => p > 0)
  const lowPrice = prices.length > 0 ? Math.min(...prices) : Number(product.price) || 0
  const highPrice = prices.length > 0 ? Math.max(...prices) : lowPrice

  const totalStock = enrichedVariants.reduce((sum: number, v: any) => {
    const effectiveQty =
      v.bundle_parent_id && Array.isArray(v.parent) && v.parent[0]
        ? Number(v.parent[0].stock_quantity) || 0
        : Number(v.stock_quantity) || 0
    return sum + effectiveQty
  }, 0)

  const { sizes, colors } = formatAttributeValues(enrichedVariants)
  const productUrl = `${BASE_URL}/shop/${slug}`
  const priceDisplay =
    lowPrice === highPrice
      ? `KSh ${lowPrice.toLocaleString()}`
      : `KSh ${lowPrice.toLocaleString()} – KSh ${highPrice.toLocaleString()}`

  const cleanDescription =
    (product.description || product.short_description || '')
      .replace(/\s+/g, ' ')
      .trim() ||
    `${product.name} engineered for gym training, running, outdoor sport, and everyday athletic performance in Kenya.`

  const aeoSummarySentence = [
    `${product.name} is available at Zapatos Cave Kenya for ${priceDisplay}.`,
    sizes.length > 0 ? `Available sizes: ${sizes.join(', ')}.` : '',
    colors.length > 0 ? `Colors: ${colors.join(', ')}.` : '',
    `Available for in-store pickup in Nakuru or fast nationwide courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, and across Kenya.`,
  ]
    .filter(Boolean)
    .join(' ')

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: BASE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Shop',
            item: `${BASE_URL}/shop`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: productUrl,
          },
        ],
      },
      {
        '@type': 'Product',
        name: product.name,
        image: Array.isArray(product.images) ? product.images.filter(Boolean) : [],
        description: `${cleanDescription} ${aeoSummarySentence}`,
        sku: enrichedVariants[0]?.sku || product.slug,
        category: product.category || 'Sportswear & Athletic Gear',
        brand: {
          '@type': 'Brand',
          name: product.name.toLowerCase().includes('nike')
            ? 'Nike'
            : product.name.toLowerCase().includes('adidas')
              ? 'Adidas'
              : product.name.toLowerCase().includes('wilson')
                ? 'Wilson'
                : product.name.toLowerCase().includes('titleist')
                  ? 'Titleist'
                  : 'Zapatos Cave',
        },
        offers:
          lowPrice === highPrice
            ? {
                '@type': 'Offer',
                url: productUrl,
                priceCurrency: 'KES',
                price: lowPrice,
                itemCondition: 'https://schema.org/NewCondition',
                availability:
                  totalStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                seller: {
                  '@type': 'SportingGoodsStore',
                  name: 'Zapatos Cave',
                  address: {
                    '@type': 'PostalAddress',
                    addressLocality: 'Nakuru',
                    addressCountry: 'KE',
                  },
                },
              }
            : {
                '@type': 'AggregateOffer',
                url: productUrl,
                priceCurrency: 'KES',
                lowPrice,
                highPrice,
                offerCount: enrichedVariants.length || 1,
                availability:
                  totalStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                seller: {
                  '@type': 'SportingGoodsStore',
                  name: 'Zapatos Cave',
                  address: {
                    '@type': 'PostalAddress',
                    addressLocality: 'Nakuru',
                    addressCountry: 'KE',
                  },
                },
              },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `How much is ${product.name} in Kenya?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `${product.name} is priced at ${priceDisplay} at Zapatos Cave Kenya, with bulk and corporate team discounts available on multi-piece orders.`,
            },
          },
          {
            '@type': 'Question',
            name: `Where can I buy ${product.name} in Nakuru or Nairobi?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `You can order ${product.name} online at zapatoscave.com for same-day pickup or dispatch in Nakuru, or next-day nationwide delivery to Nairobi, Mombasa, Kisumu, Eldoret, and across Kenya.`,
            },
          },
        ],
      },
    ],
  }

  return (
    <main className="min-h-screen bg-white dark:bg-[#08080A] pt-12 transition-colors duration-500">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <ProductDisplay product={product as any} variants={enrichedVariants as any} />

      {/* Crawlable AEO Product Summary & Kenya Delivery FAQ */}
      <section className="max-w-6xl mx-auto px-6 pb-20 pt-10 border-t border-zinc-200 dark:border-zinc-800 space-y-8">
        <div className="space-y-2">
          <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-400">
            Product Overview & Specifications
          </h2>
          <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-3xl">
            {aeoSummarySentence}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
              How much is {product.name} in Kenya?
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {product.name} retails at <strong>{priceDisplay}</strong> ({totalStock > 0 ? 'In Stock' : 'Made to Order'}). Wholesale and custom branding rates are available for corporate events, marathons, and sports teams.
            </p>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
              Delivery & Store Pickup in Kenya
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Visit the Zapatos Cave retail store in <strong>Nakuru</strong> for immediate pickup, or order online for fast courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, Naivasha, and countrywide.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}