import type { Metadata } from "next"
import { SITE_CONFIG } from "@/lib/site-config"

export const metadata: Metadata = {
  title: "Athletic Blueprint Quiz – Match Your Training Gear",
  description:
    "Take the Zapatos Cave diagnostic quiz to match your workout style and environment with the right Dri-Fit gear, shorts, compression wear, or tracksuit.",
  alternates: { canonical: `${SITE_CONFIG.url}/quiz` },
}

export default function QuizLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}