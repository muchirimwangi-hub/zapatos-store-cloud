import type { Metadata, Viewport } from "next"
import { Montserrat } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import Script from "next/script"
import "./globals.css"
import { cn } from "@/lib/utils"
import { AppNavigation } from "@/components/shop/AppNavigation"
import { HolidaySeasonOverlay } from "@/components/HolidaySeasonOverlay"
import { SITE_CONFIG } from "@/lib/site-config"

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-montserrat",
  display: "swap",
})

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: "Zapatos Cave Kenya | Dri-Fit Gym Wear & Activewear",
    template: "%s | Zapatos Cave",
  },
  description: `Shop breathable Dri-Fit gym wear, 2-in-1 running shorts, tracksuits & jackets in Kenya. Visit ${SITE_CONFIG.name} ${SITE_CONFIG.city} or order for fast countrywide delivery.`,
  keywords: [
    "Dri-Fit gym wear Kenya",
    "Dri-Fit shorts Kenya",
    "2-in-1 men's shorts Kenya",
    "gym wear Nairobi",
    "sportswear Nakuru",
    "tracksuits Kenya",
    "compression gear Kenya",
    "running shorts Kenya",
    "activewear Kenya",
    "wholesale sportswear Kenya",
    "Zapatos Cave",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/icon.jpeg",
    apple: "/icon.jpeg",
  },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: SITE_CONFIG.url,
    title: "Zapatos Cave Kenya | Dri-Fit Gym Wear & Activewear",
    description:
      "Shop breathable Dri-Fit gym wear, 2-in-1 running shorts, tracksuits, compression gear & outdoor jackets in Kenya. Pickup in Nakuru or fast nationwide delivery.",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: "/opengraph-image.jpeg",
        width: 1200,
        height: 630,
        alt: "Zapatos Cave Kenya – Dri-Fit Activewear & Sportswear",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Zapatos Cave Kenya | Dri-Fit Gym Wear & Activewear",
    description:
      "Breathable Dri-Fit activewear, gym shorts, tracksuits & outdoor gear in Kenya. Pickup in Nakuru or fast courier delivery countrywide.",
    images: ["/opengraph-image.jpeg"],
  },
}

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SportingGoodsStore",
      "@id": `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      legalName: SITE_CONFIG.legalName,
      alternateName: SITE_CONFIG.alternateName,
      url: SITE_CONFIG.url,
      logo: `${SITE_CONFIG.url}/icon.jpeg`,
      image: `${SITE_CONFIG.url}/opengraph-image.jpeg`,
      telephone: SITE_CONFIG.phone,
      email: SITE_CONFIG.email,
      priceRange: "KES 1,500 - KES 6,500",
      currenciesAccepted: "KES",
      paymentAccepted: "M-Pesa, Pesapal",
      hasMap: SITE_CONFIG.mapsUrl,
      address: {
        "@type": "PostalAddress",
        streetAddress: SITE_CONFIG.streetAddress,
        addressLocality: SITE_CONFIG.city,
        postalCode: SITE_CONFIG.postalCode,
        addressCountry: SITE_CONFIG.country,
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: -0.284072,
        longitude: 36.0720397,
      },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
          ],
          opens: "08:30",
          closes: "17:30",
        },
      ],
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "KE",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 5,
        returnMethod: [
          "https://schema.org/ReturnByMail",
          "https://schema.org/ReturnInStore",
        ],
        returnFees: "https://schema.org/ReturnShippingFees",
        refundType: "https://schema.org/ExchangeRefund",
      },
      areaServed: {
        "@type": "Country",
        name: "Kenya",
      },
      sameAs: Object.values(SITE_CONFIG.socials),
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_CONFIG.url}/#website`,
      url: SITE_CONFIG.url,
      name: SITE_CONFIG.name,
      publisher: {
        "@id": `${SITE_CONFIG.url}/#organization`,
      },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_CONFIG.url}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const fbPixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID

  return (
    <html lang="en" className={cn(montserrat.variable, "h-full scroll-smooth")}>
      <body className="font-sans antialiased bg-background text-foreground min-h-full flex flex-col overflow-x-hidden pb-16 md:pb-0">
        {fbPixelId && (
          <Script id="facebook-pixel" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${fbPixelId}');
              fbq('track', 'PageView');
            `}
          </Script>
        )}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />

        <AppNavigation />
        <HolidaySeasonOverlay />

        <main className="flex-1 w-full">{children}</main>

        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}