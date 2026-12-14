import type { Metadata, Viewport } from "next"
import { Montserrat } from "next/font/google"
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from "@vercel/speed-insights/next"
import "./globals.css"
import { cn } from "@/lib/utils"
import { AppNavigation } from "@/components/shop/AppNavigation"
import { HolidaySeasonOverlay } from "@/components/HolidaySeasonOverlay"
import Script from 'next/script'

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-montserrat",
  display: "swap",
})

// Locks down mobile browsers to prevent pinch-zooming and browser chrome bouncing
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  metadataBase: new URL("https://www.zapatoscave.com"),
  title: "Zapatos Cave Kenya | Dri-Fit Gym Wear, Shorts, Tracksuits & Activewear",
  description:
    "Shop breathable Dri-Fit gym wear, 2-in-1 running shorts, tracksuits, compression gear & outdoor jackets in Kenya. Visit Zapatos Cave in Nakuru (Lams Building, Kenyatta Ave) or order online for fast delivery to Nairobi, Mombasa, Kisumu & countrywide.",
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
    "Zapatos Cave",
  ],
  alternates: {
    canonical: "https://www.zapatoscave.com",
  },
  icons: {
    icon: "/icon.jpeg",
  },
  openGraph: {
    type: "website",
    url: "https://www.zapatoscave.com",
    title: "Zapatos Cave Kenya | Dri-Fit Gym Wear, Shorts, Tracksuits & Activewear",
    description:
      "Shop breathable Dri-Fit gym wear, 2-in-1 running shorts, tracksuits, compression gear & outdoor jackets in Kenya. Pickup in Nakuru or fast nationwide delivery.",
    siteName: "Zapatos Cave",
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
    title: "Zapatos Cave Kenya | Dri-Fit Gym Wear, Shorts & Activewear",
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
      "@id": "https://www.zapatoscave.com/#organization",
      name: "Zapatos Cave",
      url: "https://www.zapatoscave.com",
      logo: "https://www.zapatoscave.com/icon.jpeg",
      image: "https://www.zapatoscave.com/opengraph-image.jpeg",
      telephone: "+254720383601",
      email: "info@zapatoscave.com",
      priceRange: "KES 1,500 - KES 6,500",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Lams Building, Shop No. 06, Kenyatta Avenue",
        addressLocality: "Nakuru",
        postalCode: "20100",
        addressCountry: "KE",
      },
      areaServed: {
        "@type": "Country",
        name: "Kenya",
      },
      sameAs: [
        "https://www.instagram.com/zapatoscave",
        "https://www.tiktok.com/@zapatoscaveske",
        "https://www.x.com/zapatoscaveske",
        "https://www.facebook.com/p/ZapatosCaves-100084245574334/",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.zapatoscave.com/#website",
      url: "https://www.zapatoscave.com",
      name: "Zapatos Cave Kenya",
      publisher: {
        "@id": "https://www.zapatoscave.com/#organization",
      },
      potentialAction: {
        "@type": "SearchAction",
        target: "https://www.zapatoscave.com/shop?q={search_term_string}",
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
  return (
    <html lang="en" className={cn(montserrat.variable, "h-full scroll-smooth")}>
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
          fbq('init', '${process.env.NEXT_PUBLIC_FB_PIXEL_ID}');
          fbq('track', 'PageView');
        `}
      </Script>
      <body className="font-sans antialiased bg-background text-foreground min-h-full flex flex-col overflow-x-hidden pb-16 md:pb-0">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />

        {/* Dynamic Nav Shell Component */}
        <AppNavigation />

        {/* Lightweight Seasonal 2D/3D Holiday & New Year Layer */}
        <HolidaySeasonOverlay />

        {/* Main Content Area */}
        <main className="flex-1 w-full">
          {children}
        </main>

        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}