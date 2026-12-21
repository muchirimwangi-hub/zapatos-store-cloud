import type { Metadata } from "next"
import { SITE_CONFIG } from "@/lib/site-config"

export const metadata: Metadata = {
  title: "Contact Studio – Nakuru Showroom & Support",
  description: `Visit Zapatos Cave at ${SITE_CONFIG.streetAddress}, ${SITE_CONFIG.city}, or reach our team on WhatsApp, phone, and email for sizing, orders, and bulk inquiries.`,
  alternates: { canonical: `${SITE_CONFIG.url}/contact` },
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}