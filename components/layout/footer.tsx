import Link from "next/link"
import { Phone, MapPin, Clock, Mail } from "lucide-react"
import { SITE_CONFIG } from "@/lib/site-config"

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const whatsappFooterUrl = SITE_CONFIG.whatsappUrl(
    "Hi Zapatos Cave, I'm reaching out from your website."
  )

  return (
    <footer className="w-full bg-white dark:bg-[#08080A] border-t border-zinc-100 dark:border-zinc-900 transition-colors duration-500 mt-32 pb-20 md:pb-8">
      <div className="max-w-6xl mx-auto px-6 lg:px-12 py-16">
        {/* 1. BRAND MONOLITH LOGO */}
        <div className="text-center mb-16">
          <h2 className="tracking-[0.5em] uppercase font-black text-zinc-950 dark:text-white text-lg">
            {SITE_CONFIG.name}
          </h2>
          <p className="text-[9px] font-mono uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-600 mt-2">
            Premium Training Systems
          </p>
          <div className="w-8 h-[1px] bg-zinc-900 dark:bg-zinc-800 mx-auto mt-6" />
        </div>

        {/* 2. NAVIGATION GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-16 text-left max-w-5xl mx-auto">
          {/* COLLECTIONS INDEX */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-zinc-400 dark:text-zinc-600">
              COLLECTIONS
            </h3>
            <ul className="space-y-2.5 text-xs font-black uppercase tracking-wider">
              <li>
                <Link href="/shop" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Shop All
                </Link>
              </li>
              <li>
                <Link href="/collections/dri-fit-tshirts" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Dri-Fit T-Shirts
                </Link>
              </li>
              <li>
                <Link href="/collections/gym-shorts" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Gym Shorts
                </Link>
              </li>
              <li>
                <Link href="/collections/compression-wear" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Compression Wear
                </Link>
              </li>
              <li>
                <Link href="/collections/tracksuits" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Premium Tracksuits
                </Link>
              </li>
              <li>
                <Link href="/collections/jackets" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Jackets
                </Link>
              </li>
            </ul>
          </div>

          {/* CUSTOMER ASSISTANCE */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-zinc-400 dark:text-zinc-600">
              ASSISTANCE
            </h3>
            <ul className="space-y-2.5 text-xs font-black uppercase tracking-wider">
              <li>
                <Link href="/wholesale" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Wholesale &amp; Bulk
                </Link>
              </li>
              <li>
                <Link href="/guides" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Buyer Guides
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Contact Studio
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link href="/size-guide" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Size Guide
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* LEGAL & COMPLIANCE */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-zinc-400 dark:text-zinc-600">
              LEGAL
            </h3>
            <ul className="space-y-2.5 text-xs font-black uppercase tracking-wider">
              <li>
                <Link href="/privacy" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* VISIT US & WORKING DAYS */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-zinc-400 dark:text-zinc-600">
              VISIT US
            </h3>
            <ul className="space-y-3 text-xs font-black uppercase tracking-wider">
              <li>
                <a
                  href={SITE_CONFIG.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-2 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 stroke-[1.75]" />
                  <span>
                    {SITE_CONFIG.streetAddress}
                    <span className="block text-[10px] font-mono font-normal tracking-widest text-zinc-400 dark:text-zinc-500 mt-0.5">
                      {SITE_CONFIG.city}, Kenya
                    </span>
                  </span>
                </a>
              </li>
              <li className="flex items-start gap-2 text-zinc-500 dark:text-zinc-400">
                <Clock className="h-3.5 w-3.5 mt-0.5 shrink-0 stroke-[1.75]" />
                <span>
                  Mon — Sat: 8:30am – 5:30pm
                  <span className="block text-[10px] font-mono font-normal tracking-widest text-zinc-400 dark:text-zinc-500 mt-0.5">
                    Sunday: Closed
                  </span>
                </span>
              </li>
              <li>
                <a
                  href={`tel:${SITE_CONFIG.phone}`}
                  className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
                  <span>{SITE_CONFIG.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="inline-flex items-center gap-2 lowercase font-mono text-[11px] font-normal tracking-normal text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
                  <span>{SITE_CONFIG.email}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* 3. LOWER STATUS BAR */}
        <div className="pt-8 border-t border-zinc-100 dark:border-zinc-900 text-center space-y-4">
          <div className="flex justify-center gap-3">
            {/* X (Twitter) */}
            <a
              href={SITE_CONFIG.socials.x}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-[#0C0C10] hover:border-zinc-950 dark:hover:border-white hover:-translate-y-0.5 transition-all"
              aria-label="X"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-950 dark:text-white">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>

            {/* Instagram */}
            <a
              href={SITE_CONFIG.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-[#0C0C10] hover:border-[#dc2743] hover:-translate-y-0.5 transition-all"
              aria-label="Instagram"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <defs>
                  <linearGradient id="footer-ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f09433" />
                    <stop offset="25%" stopColor="#e6683c" />
                    <stop offset="50%" stopColor="#dc2743" />
                    <stop offset="75%" stopColor="#cc2366" />
                    <stop offset="100%" stopColor="#bc1888" />
                  </linearGradient>
                </defs>
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" stroke="url(#footer-ig-grad)" strokeWidth="2" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" stroke="url(#footer-ig-grad)" strokeWidth="2" />
                <circle cx="17.5" cy="6.5" r="1.2" fill="url(#footer-ig-grad)" />
              </svg>
            </a>

            {/* TikTok */}
            <a
              href={SITE_CONFIG.socials.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-[#0C0C10] hover:border-[#FE2C55] hover:-translate-y-0.5 transition-all"
              aria-label="TikTok"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <path
                  d="M15.8 2h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.26 0 .51.04.75.11V8.7a5.75 5.75 0 1 0 4.95 5.7V8.1a7.4 7.4 0 0 0 4.3 1.38V6.35A4.3 4.3 0 0 1 15.8 2z"
                  fill="#25F4EE"
                  transform="translate(-0.8, -0.8)"
                />
                <path
                  d="M15.8 2h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.26 0 .51.04.75.11V8.7a5.75 5.75 0 1 0 4.95 5.7V8.1a7.4 7.4 0 0 0 4.3 1.38V6.35A4.3 4.3 0 0 1 15.8 2z"
                  fill="#FE2C55"
                  transform="translate(0.8, 0.8)"
                />
                <path
                  d="M15.8 2h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.26 0 .51.04.75.11V8.7a5.75 5.75 0 1 0 4.95 5.7V8.1a7.4 7.4 0 0 0 4.3 1.38V6.35A4.3 4.3 0 0 1 15.8 2z"
                  className="fill-zinc-950 dark:fill-white"
                />
              </svg>
            </a>

            {/* WhatsApp */}
            <a
              href={whatsappFooterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-[#0C0C10] hover:border-[#25D366] hover:-translate-y-0.5 transition-all"
              aria-label="WhatsApp"
            >
              <svg viewBox="0 0 24 24" fill="#25D366" className="h-4 w-4">
                <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.459 3.475 1.331 4.988L2 22l5.188-1.361a9.93 9.93 0 0 0 4.843 1.258h.004c5.515 0 9.969-4.453 9.969-9.969A9.933 9.933 0 0 0 19.08 4.92 9.914 9.914 0 0 0 12.031 2zm5.82 14.267c-.246.693-1.434 1.326-1.988 1.408-.508.076-1.15.108-1.856-.116-.428-.136-.977-.318-1.682-.622-2.961-1.278-4.895-4.258-5.043-4.455-.148-.197-1.205-1.602-1.205-3.056 0-1.454.762-2.169 1.033-2.465.271-.296.591-.37.788-.37.197 0 .394.002.566.01.182.009.425-.069.665.507.246.591.837 2.044.911 2.192.074.148.123.32.025.517-.099.197-.148.32-.296.493-.148.172-.311.385-.444.517-.148.148-.302.308-.13.604.172.296.766 1.264 1.645 2.048 1.13 1.008 2.083 1.32 2.379 1.468.296.148.468.123.64-.074.172-.197.739-.862.936-1.158.197-.296.394-.246.665-.148.271.099 1.724.813 2.02.961.296.148.493.222.566.345.074.123.074.714-.172 1.407z" />
              </svg>
            </a>

            {/* Phone Call */}
            <a
              href={`tel:${SITE_CONFIG.phone}`}
              className="p-2 border border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-[#0C0C10] hover:border-sky-500 hover:-translate-y-0.5 transition-all"
              aria-label="Call Us"
            >
              <Phone className="h-4 w-4 text-sky-500 stroke-[2]" />
            </a>
          </div>
          <p className="text-[10px] font-mono text-zinc-400 dark:text-zinc-600 uppercase tracking-widest">
            © {currentYear} {SITE_CONFIG.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}