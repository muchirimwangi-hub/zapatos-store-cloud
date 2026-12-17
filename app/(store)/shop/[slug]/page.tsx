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

const BASE_URL = 'https://www.zapatoscave.com'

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

  const hasDriFit =
    product.name.toLowerCase().includes('dri-fit') ||
    product.name.toLowerCase().includes('drifit')
  const seoSuffix = hasDriFit ? 'Kenya' : 'Dri-Fit Gym & Running Activewear Kenya'

  const rawDesc = (product.short_description || product.description || '').replace(/\s+/g, ' ').trim()
  const metaDescription = rawDesc
    ? `Buy ${product.name} in Kenya${priceTag}. ${rawDesc.slice(0, 105)} Dri-Fit gym, running & sportswear with pickup in Nakuru or fast delivery to Nairobi & countrywide.`
    : `Buy ${product.name} in Kenya${priceTag} at Zapatos Cave. Breathable Dri-Fit sportswear, gym wear & running gear with pickup in Nakuru and fast delivery to Nairobi, Mombasa, Kisumu & across Kenya.`

  const canonicalUrl = `${BASE_URL}/shop/${slug}`

  return {
    title: `${product.name} – ${seoSuffix}${priceTag} | Zapatos Cave`,
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.name}${priceTag} | Zapatos Cave Kenya`,
      description: metaDescription,
      url: canonicalUrl,
      siteName: 'Zapatos Cave',
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 800,
          height: 800,
          alt: `${product.name} – Zapatos Cave Activewear Kenya`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name}${priceTag} | Zapatos Cave Kenya`,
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

  const variantIds = (variants || []).map((v: any) => v.id)

  const { data: childVariants } = variantIds.length > 0
    ? await supabase
        .from('product_variants')
        .select('id, stock_quantity, bundle_parent_id')
        .in('bundle_parent_id', variantIds)
    : { data: [] }

  const childrenByParentId = new Map<string, Array<{ id: string; stock_quantity: number }>>()
  for (const cv of childVariants || []) {
    if (!cv.bundle_parent_id) continue
    const list = childrenByParentId.get(cv.bundle_parent_id) || []
    list.push({ id: cv.id, stock_quantity: Number(cv.stock_quantity) || 0 })
    childrenByParentId.set(cv.bundle_parent_id, list)
  }

  const enrichedVariants = (variants || []).map((v: any) => {
    const children = childrenByParentId.get(v.id) || []
    const effective_stock =
      children.length >= 2
        ? Math.max(0, Math.min(...children.map((c) => c.stock_quantity)))
        : Math.max(0, Number(v.stock_quantity) || 0)

    return {
      ...v,
      bundle_children: children,
      effective_stock,
    }
  })

  const prices = enrichedVariants
    .map((v: any) => Number(v.price))
    .filter((p: number) => p > 0)
  const lowPrice = prices.length > 0 ? Math.min(...prices) : Number(product.price) || 0
  const highPrice = prices.length > 0 ? Math.max(...prices) : lowPrice

  const totalStock = enrichedVariants.reduce(
    (sum: number, v: any) => sum + (Number(v.effective_stock) || 0),
    0
  )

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
    `${product.name} made with breathable, moisture-wicking Dri-Fit performance fabric for gym workouts, running, football training, and everyday activewear in Kenya.`

  const aeoSummarySentence = [
    `${product.name} is available at Zapatos Cave Kenya for ${priceDisplay}.`,
    `Designed for gym training, running, fitness workouts, and outdoor sport in Kenya.`,
    sizes.length > 0 ? `Available sizes: ${sizes.join(', ')}.` : '',
    colors.length > 0 ? `Colors: ${colors.join(', ')}.` : '',
    `Available for same-day store pickup in Nakuru (Lams Building, Shop No. 06, Kenyatta Avenue) or 1–3 day courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, and across Kenya.`,
  ]
    .filter(Boolean)
    .join(' ')

  const offerPolicyFields = {
    priceCurrency: 'KES',
    priceValidUntil: '2027-12-31',
    itemCondition: 'https://schema.org/NewCondition',
    availability:
      totalStock > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    seller: {
      '@type': 'SportingGoodsStore',
      name: 'Zapatos Cave',
      url: BASE_URL,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Lams Building, Shop No. 06, Kenyatta Avenue',
        addressLocality: 'Nakuru',
        postalCode: '20100',
        addressCountry: 'KE',
      },
    },
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: '500',
        currency: 'KES',
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: 'KE',
      },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 0,
          maxValue: 1,
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 3,
          unitCode: 'DAY',
        },
      },
    },
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'KE',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    },
  }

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
            name: 'Shop Activewear Kenya',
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
        category: product.category || 'Dri-Fit Sportswear & Gym Activewear',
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
                price: lowPrice,
                ...offerPolicyFields,
              }
            : {
                '@type': 'AggregateOffer',
                url: productUrl,
                lowPrice,
                highPrice,
                offerCount: enrichedVariants.length || 1,
                ...offerPolicyFields,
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
              text: `${product.name} is priced at ${priceDisplay} at Zapatos Cave Kenya, with wholesale and corporate team discounts available on bulk orders.`,
            },
          },
          {
            '@type': 'Question',
            name: `Where can I buy ${product.name} in Nakuru or Nairobi?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `You can pick up ${product.name} in person at Zapatos Cave, Lams Building, Shop No. 06, Kenyatta Avenue in Nakuru, or order online at zapatoscave.com for 1 to 3 business day delivery to Nairobi, Mombasa, Kisumu, Eldoret, and across Kenya.`,
            },
          },
          {
            '@type': 'Question',
            name: `What is the exchange policy for ${product.name}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Zapatos Cave offers a 5-day goods-for-goods size or item exchange window for unworn items with original tags intact, with return and reshipment courier fees covered by the customer.`,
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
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
              Where can I buy {product.name} in Nakuru or Nairobi?
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Visit the Zapatos Cave retail store at <strong>Lams Building, Shop No. 06, Kenyatta Avenue, Nakuru</strong> for immediate pickup, or order online for 1–3 day courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, and countrywide.
            </p>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
              What is the exchange policy for {product.name}?
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Enjoy a <strong>5-day goods-for-goods exchange</strong> for unworn items with original tags intact (customer covers courier fees for exchanges).
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}