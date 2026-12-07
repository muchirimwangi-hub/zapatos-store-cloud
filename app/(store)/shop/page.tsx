export const revalidate = 60

import { Suspense } from 'react'
import type { Metadata } from 'next'
import { createStaticClient } from '@/lib/supabase/static'
import { ShopCatalogClient } from '@/components/shop/ShopCatalogClient'

const BASE_URL = 'https://www.zapatoscave.com'

export const metadata: Metadata = {
  title: 'Shop Dri-Fit Gym Wear, Shorts, Tracksuits & Activewear Kenya | Zapatos Cave',
  description:
    'Browse Zapatos Cave’s full collection of Dri-Fit gym shorts, 2-in-1 running shorts, dri-fit joggers, tracksuits, compression tops & 2-layer jackets in Kenya. Pickup in Nakuru or 1–3 day delivery to Nairobi, Mombasa, Kisumu & countrywide.',
  alternates: {
    canonical: `${BASE_URL}/shop`,
  },
  openGraph: {
    title: 'Shop Dri-Fit Gym Wear, Shorts & Activewear Kenya | Zapatos Cave',
    description:
      'Breathable Dri-Fit activewear, gym shorts, tracksuits & outdoor gear in Kenya. In-store pickup in Nakuru or fast nationwide courier delivery.',
    url: `${BASE_URL}/shop`,
    siteName: 'Zapatos Cave',
    type: 'website',
    images: [
      {
        url: `${BASE_URL}/opengraph-image.jpeg`,
        width: 1200,
        height: 630,
        alt: 'Zapatos Cave Shop – Dri-Fit Activewear Kenya',
      },
    ],
  },
}

export default async function ShopPage() {
  const supabase = createStaticClient()
  const { data } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .order('created_at', { ascending: false })

  const initialProducts = (data || []).filter((p: any) => p.is_active !== false)

  const collectionJsonLd = {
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
            name: 'Shop Dri-Fit Activewear Kenya',
            item: `${BASE_URL}/shop`,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        '@id': `${BASE_URL}/shop#collection`,
        url: `${BASE_URL}/shop`,
        name: 'Shop Dri-Fit Gym Wear, Shorts, Tracksuits & Activewear Kenya',
        description:
          'Official Zapatos Cave online store featuring Dri-Fit gym shorts, 2-in-1 running shorts, tracksuits, compression wear, and outdoor jackets in Kenya.',
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: initialProducts.length,
          itemListElement: initialProducts.slice(0, 50).map((product: any, idx: number) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${BASE_URL}/shop/${product.slug}`,
            name: product.name,
          })),
        },
      },
    ],
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#08080A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <Suspense
        fallback={
          <div className="min-h-screen bg-white dark:bg-[#08080A] flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-400">
            Loading Activewear Catalog...
          </div>
        }
      >
        <ShopCatalogClient initialProducts={initialProducts} />
      </Suspense>

      <section className="max-w-6xl mx-auto px-6 lg:px-12 pb-20 pt-10 border-t border-zinc-100 dark:border-zinc-900 space-y-4">
        <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-400">
          Dri-Fit Sportswear &amp; Gym Apparel in Kenya
        </h2>
        <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-4xl">
          Zapatos Cave supplies moisture-wicking Dri-Fit gym shorts, 2-in-1 athletic shorts, dri-fit joggers, tracksuits, compression shirts, and weather-resistant 2-layer jackets for retail and wholesale customers across Kenya. Visit our physical shop at <strong>Lams Building, Shop No. 06, Kenyatta Avenue, Nakuru</strong> for same-day pickup, or order online for 1–3 business day courier delivery to Nairobi, Mombasa, Kisumu, Eldoret, and major towns countrywide.
        </p>
      </section>
    </div>
  )
}