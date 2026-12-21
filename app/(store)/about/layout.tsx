import type { Metadata } from "next"
import { SITE_CONFIG } from "@/lib/site-config"

export const metadata: Metadata = {
  title: "About Us – Performance Sportswear Since 2018",
  description:
    "Founded in August 2018 in Nakuru, Kenya, Zapatos Cave engineers ONLI_FRESH Dri-Fit compression wear, Essentials tracksuits, and bulk corporate athletic apparel.",
  alternates: { canonical: `${SITE_CONFIG.url}/about` },
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}