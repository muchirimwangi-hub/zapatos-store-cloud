import { NextResponse } from 'next/server'
import { SITE_CONFIG } from '@/lib/site-config'

export async function GET() {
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
`

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}