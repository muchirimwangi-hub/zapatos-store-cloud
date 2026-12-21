import type { Metadata } from "next"
import { SITE_CONFIG } from "@/lib/site-config"
import HomePageClient from "./HomePageClient"

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_CONFIG.name} – Dri-Fit Sportswear, Tracksuits & Gym Gear Kenya`,
  },
  description:
    "Shop breathable Dri-Fit t-shirts, compression wear, tracksuits, jackets, and gym gear at Zapatos Cave. Pickup in Nakuru (Lams Business Mall) or fast delivery across Kenya.",
  alternates: { canonical: SITE_CONFIG.url },
}

export default function HomePage() {
  return <HomePageClient />
}