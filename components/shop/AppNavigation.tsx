"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Compass, ShoppingBag, User, Activity } from "lucide-react"

export function AppNavigation() {
  const pathname = usePathname()

  if (pathname?.startsWith("/admin")) {
    return null
  }

  const desktopNavItems = [
    { label: "Shop", href: "/shop" },
    { label: "T-Shirts", href: "/collections/dri-fit-tshirts" },
    { label: "Shorts", href: "/collections/gym-shorts" },
    { label: "Tracksuits", href: "/collections/tracksuits" },
    { label: "Wholesale", href: "/wholesale" },
    { label: "Blueprint", href: "/quiz" },
    { label: "About", href: "/about" },
  ]

  const mobileNavItems = [
    { label: "Explore", href: "/shop", icon: Compass },
    { label: "Cart", href: "/cart", icon: ShoppingBag },
    { label: "Blueprint", href: "/quiz", icon: Activity },
    { label: "Profile", href: "/account", icon: User },
  ]

  return (
    <>
      {/* 1. ARCHITECTURAL DESKTOP HEADER */}
      <header className="hidden md:flex fixed top-0 left-0 right-0 h-20 border-b border-zinc-100 dark:border-zinc-900 bg-white/80 dark:bg-[#08080A]/80 backdrop-blur-md z-50 items-center justify-between px-6 lg:px-16 transition-all duration-300">
        {/* Brand Monolith */}
        <Link
          href="/"
          className="font-black text-base uppercase tracking-[0.4em] lg:tracking-[0.5em] text-zinc-950 dark:text-white hover:opacity-80 transition-opacity shrink-0"
        >
          Zapatos Cave
        </Link>

        {/* Central Core Navigation Menu */}
        <nav className="flex items-center gap-5 lg:gap-8 text-[10px] uppercase font-black tracking-[0.2em]">
          {desktopNavItems.map((item) => {
            const isActive =
              item.href === "/shop"
                ? pathname === "/shop" || pathname.startsWith("/shop/")
                : pathname === item.href || pathname.startsWith(`${item.href}/`)

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition-colors duration-200 relative py-2 whitespace-nowrap ${
                  isActive
                    ? "text-zinc-950 dark:text-white"
                    : "text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-zinc-950 dark:bg-white" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Action Control Desk */}
        <div className="flex items-center gap-5 text-zinc-400 shrink-0">
          <Link
            href="/cart"
            aria-label="Shopping Cart"
            className="hover:text-zinc-950 dark:hover:text-white transition-colors relative"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
          </Link>
          <Link
            href="/account"
            aria-label="Account Profile"
            className="hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            <User className="w-4 h-4 stroke-[1.5]" />
          </Link>
        </div>
      </header>

      {/* 2. MOBILE APPLICATION TAB BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-zinc-100 dark:border-zinc-900 bg-white/90 dark:bg-[#08080A]/90 backdrop-blur-lg z-50 flex items-center justify-around pb-safe transition-colors duration-300">
        {mobileNavItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center w-16 h-full space-y-1 group"
            >
              <Icon
                className={`h-4 w-4 stroke-[1.5] transition-transform group-active:scale-90 ${
                  isActive
                    ? "text-zinc-950 dark:text-white stroke-[2.2]"
                    : "text-zinc-400 dark:text-zinc-600"
                }`}
              />
              <span
                className={`text-[9px] uppercase font-mono tracking-wider transition-colors ${
                  isActive
                    ? "text-zinc-950 dark:text-white font-bold"
                    : "text-zinc-400 dark:text-zinc-600"
                }`}
              >
                {item.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}