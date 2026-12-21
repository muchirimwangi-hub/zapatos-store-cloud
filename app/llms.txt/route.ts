import { NextResponse } from "next/server"
import { SITE_CONFIG } from "@/lib/site-config"
import { COLLECTIONS } from "@/lib/collections"
import { GUIDES } from "@/lib/guides"

export async function GET() {
  // Verify the title/name field matches your lib/collections.ts and lib/guides.ts types
  const collectionLines = COLLECTIONS.map(
    (col) => `- [${col.slug}](${SITE_CONFIG.url}/collections/${col.slug})`
  ).join("\n")

  const guideLines = GUIDES.map(
    (guide) => `- [${guide.slug}](${SITE_CONFIG.url}/guides/${guide.slug})`
  ).join("\n")

  const socialLines = Object.entries(SITE_CONFIG.socials)
    .map(([platform, url]) => `- ${platform}: ${url}`)
    .join("\n")

  const body = `# ${SITE_CONFIG.name}

> ${SITE_CONFIG.name} is a Kenyan sportswear and technical activewear retailer based in Nakuru, offering retail and bulk/wholesale Dri-Fit t-shirts, gym shorts, tracksuits, compression wear, and jackets with nationwide courier delivery across Kenya.

## Store Details
- Location: ${SITE_CONFIG.streetAddress}, ${SITE_CONFIG.city}, Kenya
- Hours: ${SITE_CONFIG.hoursDisplay}
- Phone / WhatsApp: ${SITE_CONFIG.phoneDisplay}
- Email: ${SITE_CONFIG.email}
- Payments: M-Pesa (via IntaSend) and Pesapal
- Delivery: Same-day pickup in Nakuru; 1–3 business day courier delivery nationwide (plus regional overland & DHL options)
- Exchanges: 5-day goods-for-goods exchange for unworn items with original tags (customer covers exchange courier fees; no cash refunds)

## Key Pages
- [Shop All](${SITE_CONFIG.url}/shop)
- [Wholesale & Bulk Orders](${SITE_CONFIG.url}/wholesale)
- [Size Guide](${SITE_CONFIG.url}/size-guide)
- [Shipping & Returns](${SITE_CONFIG.url}/shipping)
- [FAQ](${SITE_CONFIG.url}/faq)
- [About](${SITE_CONFIG.url}/about)
- [Contact](${SITE_CONFIG.url}/contact)

## Collections
${collectionLines}

## Guides
${guideLines}

## Machine-Readable Feeds
- Sitemap: ${SITE_CONFIG.url}/sitemap.xml
- Product Feed: ${SITE_CONFIG.url}/feed.xml

## Official Profiles
${socialLines}
`

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=3600",
    },
  })
}