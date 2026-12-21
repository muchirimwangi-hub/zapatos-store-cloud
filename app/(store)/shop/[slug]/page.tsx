export const revalidate = 300

import { getProductBySlug } from "@/lib/supabase/products"
import { createStaticClient } from "@/lib/supabase/static"
import { notFound } from "next/navigation"
import ProductDisplay from "@/components/shop/ProductDisplay"
import { SITE_CONFIG } from "@/lib/site-config"
import type { Metadata } from "next"

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

function getImageUrls(images: unknown): string[] {
  if (!Array.isArray(images)) return []
  return images
    .map((img) => {
      if (typeof img === "string") return img.trim()
      if (img && typeof img === "object" && "url" in img) {
        return String((img as { url?: unknown }).url || "").trim()
      }
      return ""
    })
    .filter(Boolean)
}

function formatAttributeValues(variants: any[]): { sizes: string[]; colors: string[] } {
  const sizeSet = new Set<string>()
  const colorSet = new Set<string>()

  variants.forEach((v) => {
    const attrs = v.attributes || {}
    Object.entries(attrs).forEach(([key, val]) => {
      const cleanVal = String(val || "").trim()
      if (!cleanVal) return
      const lowerKey = key.toLowerCase()
      if (lowerKey.includes("size")) sizeSet.add(cleanVal)
      if (lowerKey.includes("color") || lowerKey.includes("colour")) colorSet.add(cleanVal)
    })
  })

  return {
    sizes: Array.from(sizeSet),
    colors: Array.from(colorSet),
  }
}

function detectBrand(productName: string): string {
  const lower = productName.toLowerCase()
  if (lower.includes("nike")) return "Nike"
  if (lower.includes("adidas")) return "Adidas"
  if (lower.includes("wilson")) return "Wilson"
  if (lower.includes("titleist")) return "Titleist"
  if (lower.includes("baykar")) return "Baykar"
  if (lower.includes("90 degree")) return "90 Degree by Reflex"
  if (lower.includes("levi")) return "Levi's"
  if (lower.includes("ta sport")) return "TA Sport"
  if (lower.includes("naq")) return "NAQ"
  return SITE_CONFIG.name
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)

  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    }
  }

  const supabase = createStaticClient()
  const { data: variants } = await supabase
    .from("product_variants")
    .select("price")
    .eq("product_id", product.id)

  const prices = (variants || [])
    .map((v: any) => Number(v.price))
    .filter((p: number) => p > 0)
  const lowPrice = prices.length > 0 ? Math.min(...prices) : Number(product.price) || 0
  const highPrice = prices.length > 0 ? Math.max(...prices) : lowPrice

  const priceTag =
    lowPrice <= 0
      ? ""
      : lowPrice === highPrice
        ? ` – KSh ${lowPrice.toLocaleString()}`
        : ` – From KSh ${lowPrice.toLocaleString()}`

  const imageUrls = getImageUrls(product.images)
  const ogImage = imageUrls[0] || `${SITE_CONFIG.url}/opengraph-image.jpeg`

  const hasDriFit =
    product.name.toLowerCase().includes("dri-fit") ||
    product.name.toLowerCase().includes("drifit")
  const seoSuffix = hasDriFit ? "Kenya" : "Dri-Fit Gym & Running Activewear Kenya"

  const rawDesc = (product.short_description || product.description || "")
    .replace(/\s+/g, " ")
    .trim()
  const metaDescription = rawDesc
    ? `Buy ${product.name} in Kenya${priceTag}. ${rawDesc.slice(0, 105)} Pickup in Nakuru or fast delivery to Nairobi & countrywide.`
    : `Buy ${product.name} in Kenya${priceTag} at ${SITE_CONFIG.name}. Breathable Dri-Fit sportswear with pickup in Nakuru and fast delivery to Nairobi, Mombasa, Kisumu & across Kenya.`

  const canonicalUrl = `${SITE_CONFIG.url}/shop/${slug}`

  return {
    title: `${product.name} – ${seoSuffix}${priceTag}`,
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.name}${priceTag} | ${SITE_CONFIG.legalName}`,
      description: metaDescription,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      type: "website",
      locale: "en_KE",
      images: [
        {
          url: ogImage,
          alt: `${product.name} – ${SITE_CONFIG.name} Activewear Kenya`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name}${priceTag} | ${SITE_CONFIG.legalName}`,
      description: metaDescription,
      images: [ogImage],
    },
  }
}

export async function generateStaticParams() {
  const supabase = createStaticClient()

  const { data: products } = await supabase
    .from("products")
    .select("slug")
    .eq("is_active", true)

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

  const supabase = createStaticClient()

  const { data: variants } = await supabase
    .from("product_variants")
    .select("*")
    .eq("product_id", product.id)
    .order("sku", { ascending: true })

  const variantIds = (variants || []).map((v: any) => v.id)

  type ChildVariantRow = {
    id: string
    stock_quantity: number | null
    bundle_parent_id: string | null
  }

  let childVariants: ChildVariantRow[] = []
  if (variantIds.length > 0) {
    const { data } = await (supabase.from("product_variants") as any)
      .select("id, stock_quantity, bundle_parent_id")
      .in("bundle_parent_id", variantIds)

    childVariants = (data || []) as ChildVariantRow[]
  }

  const childrenByParentId = new Map<string, Array<{ id: string; stock_quantity: number }>>()
  for (const cv of childVariants) {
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
  const imageUrls = getImageUrls(product.images)
  const productUrl = `${SITE_CONFIG.url}/shop/${slug}`
  const priceDisplay =
    lowPrice === highPrice
      ? `KSh ${lowPrice.toLocaleString()}`
      : `KSh ${lowPrice.toLocaleString()} – KSh ${highPrice.toLocaleString()}`

  const cleanDescription =
    (product.description || product.short_description || "")
      .replace(/\s+/g, " ")
      .trim() ||
    `${product.name} made with breathable, moisture-wicking Dri-Fit performance fabric for gym workouts, running, football training, and everyday activewear in Kenya.`

  const aeoSummarySentence = [
    `${product.name} is available at ${SITE_CONFIG.legalName} for ${priceDisplay}.`,
    `Designed for gym training, running, fitness workouts, and outdoor sport in Kenya.`,
    sizes.length > 0 ? `Available sizes: ${sizes.join(", ")}.` : "",
    colors.length > 0 ? `Colors: ${colors.join(", ")}.` : "",
    `Available for store pickup in ${SITE_CONFIG.city} (${SITE_CONFIG.streetAddress}) or 1–3 business day courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, and across Kenya.`,
  ]
    .filter(Boolean)
    .join(" ")

  const offerPolicyFields = {
    priceCurrency: "KES",
    priceValidUntil: "2027-12-31",
    itemCondition: "https://schema.org/NewCondition",
    availability:
      totalStock > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    seller: {
      "@type": "SportingGoodsStore",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      telephone: SITE_CONFIG.phone,
      email: SITE_CONFIG.email,
      address: {
        "@type": "PostalAddress",
        streetAddress: SITE_CONFIG.streetAddress,
        addressLocality: SITE_CONFIG.city,
        postalCode: SITE_CONFIG.postalCode,
        addressCountry: SITE_CONFIG.country,
      },
    },
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: {
        "@type": "MonetaryAmount",
        value: "500",
        currency: "KES",
      },
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: SITE_CONFIG.country,
      },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: {
          "@type": "QuantitativeValue",
          minValue: 0,
          maxValue: 1,
          unitCode: "DAY",
        },
        transitTime: {
          "@type": "QuantitativeValue",
          minValue: 1,
          maxValue: 3,
          unitCode: "DAY",
        },
      },
    },
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: SITE_CONFIG.country,
      returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
    },
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_CONFIG.url },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_CONFIG.url}/shop` },
          { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
        ],
      },
      {
        "@type": "Product",
        name: product.name,
        image: imageUrls,
        description: `${cleanDescription} ${aeoSummarySentence}`,
        sku: enrichedVariants[0]?.sku || product.slug,
        category: product.category || "Dri-Fit Sportswear & Gym Activewear",
        brand: {
          "@type": "Brand",
          name: detectBrand(product.name),
        },
        offers:
          lowPrice === highPrice
            ? {
                "@type": "Offer",
                url: productUrl,
                price: lowPrice,
                ...offerPolicyFields,
              }
            : {
                "@type": "AggregateOffer",
                url: productUrl,
                lowPrice,
                highPrice,
                offerCount: enrichedVariants.length || 1,
                ...offerPolicyFields,
              },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `How much is ${product.name} in Kenya?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `${product.name} is priced at ${priceDisplay} at ${SITE_CONFIG.legalName}, with bulk and team pricing available on orders of 20+ pieces via /wholesale.`,
            },
          },
          {
            "@type": "Question",
            name: `Where can I buy ${product.name} in Nakuru or Nairobi?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `You can pick up ${product.name} in person at ${SITE_CONFIG.name}, ${SITE_CONFIG.streetAddress} in ${SITE_CONFIG.city}, or order online at zapatoscave.com for 1 to 3 business day delivery to Nairobi, Mombasa, Kisumu, Eldoret, and across Kenya.`,
            },
          },
          {
            "@type": "Question",
            name: `What is the exchange policy for ${product.name}?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `${SITE_CONFIG.name} offers a 5-day goods-for-goods size or item exchange window for unworn items with original tags intact, with return and reshipment courier fees covered by the customer. No cash refunds are issued.`,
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
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <ProductDisplay product={product as any} variants={enrichedVariants as any} />

      <section className="max-w-6xl mx-auto px-6 pb-20 pt-10 border-t border-zinc-200 dark:border-zinc-800 space-y-8">
        <div className="space-y-2">
          <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-400">
            Product Overview &amp; Specifications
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
              {product.name} retails at <strong>{priceDisplay}</strong> ({totalStock > 0 ? "In Stock" : "Check Availability"}). Bulk rates are available for corporate events, marathons, and sports teams.
            </p>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
              Where can I buy {product.name} in Nakuru or Nairobi?
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Visit {SITE_CONFIG.name} at <strong>{SITE_CONFIG.streetAddress}, {SITE_CONFIG.city}</strong> for immediate pickup, or order online for 1–3 business day courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, and countrywide.
            </p>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 p-5 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
              What is the exchange policy for {product.name}?
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Enjoy a <strong>5-day goods-for-goods exchange</strong> for unworn items with original tags intact (customer covers courier fees; no cash refunds).
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}