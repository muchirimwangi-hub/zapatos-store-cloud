import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight } from "lucide-react"
import { GUIDES } from "@/lib/guides"
import { SITE_CONFIG } from "@/lib/site-config"

export const revalidate = false

export const metadata: Metadata = {
  title: "Activewear & Sportswear Buyer Guides",
  description:
    "Practical guides on choosing Dri-Fit vs cotton gym wear, 2-in-1 running shorts, sizing/care, and bulk team sportswear orders in Kenya.",
  alternates: { canonical: `${SITE_CONFIG.url}/guides` },
}

export default function GuidesIndexPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#08080A] pt-24 pb-20 px-6 transition-colors duration-500">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="space-y-3 max-w-2xl">
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-zinc-950 dark:text-white">
            Buyer Guides
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Straightforward comparisons, fit advice, care tips, and bulk ordering checklists from {SITE_CONFIG.name}.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="border border-zinc-200 dark:border-zinc-800 hover:border-zinc-950 dark:hover:border-white p-6 space-y-3 transition-colors bg-white dark:bg-[#0C0C10]"
            >
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                Updated {guide.updatedAt}
              </p>
              <h2 className="text-base font-black uppercase tracking-tight text-zinc-950 dark:text-white">
                {guide.h1}
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {guide.summary}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white pt-1">
                Read Guide <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}