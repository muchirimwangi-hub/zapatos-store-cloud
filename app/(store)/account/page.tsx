"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Gift,
  Heart,
  LogOut,
  Mail,
  Package,
  ShoppingBag,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface AccountUser {
  email: string
  fullName: string
  createdAt?: string
  provider?: string
}

const quickLinks = [
  {
    href: "/orders",
    label: "My Orders",
    description: "Track deliveries and review your order history.",
    icon: Package,
  },
  {
    href: "/wishlist",
    label: "Wishlist",
    description: "View saved Dri-Fit pieces and add them to your cart.",
    icon: Heart,
  },
  {
    href: "/account/gifts",
    label: "Gifts",
    description: "Access your saved gift selections and curator picks.",
    icon: Gift,
  },
  {
    href: "/shop",
    label: "Shop All",
    description: "Browse activewear, compression wear, and tracksuits.",
    icon: ShoppingBag,
  },
]

function getInitials(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")

  return initials || "ZC"
}

function formatMemberDate(isoDate?: string) {
  if (!isoDate) return null
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return null

  return date.toLocaleDateString("en-KE", {
    month: "short",
    year: "numeric",
  })
}

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<AccountUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSigningOut, setIsSigningOut] = useState(false)

  useEffect(() => {
    let isMounted = true
    const supabase = createClient()

    const loadUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()

      if (!isMounted) return

      if (!authUser) {
        router.replace("/signin")
        return
      }

      const email = authUser.email ?? ""
      const fullName =
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        email.split("@")[0] ||
        "Athlete"

      setUser({
        email,
        fullName,
        createdAt: authUser.created_at,
        provider: authUser.app_metadata?.provider,
      })
      setIsLoading(false)
    }

    loadUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return

      if (!session?.user) {
        setUser(null)
        router.replace("/signin")
        return
      }

      const email = session.user.email ?? ""
      const fullName =
        session.user.user_metadata?.full_name ||
        session.user.user_metadata?.name ||
        email.split("@")[0] ||
        "Athlete"

      setUser({
        email,
        fullName,
        createdAt: session.user.created_at,
        provider: session.user.app_metadata?.provider,
      })
      setIsLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [router])

  const handleSignOut = async () => {
    setIsSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  if (isLoading) {
    return (
      <div className="w-full bg-white dark:bg-[#08080A] min-h-screen flex items-center justify-center px-6">
        <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
          Loading account...
        </p>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const memberSince = formatMemberDate(user.createdAt)
  const providerLabel =
    user.provider === "google" ? "Google Account" : "Email & Password"

  return (
    <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 pt-16 md:pt-20 pb-24 min-h-screen">
      <div className="max-w-5xl mx-auto px-6 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-10 border-b border-zinc-100 dark:border-zinc-900">
          <div className="flex items-center gap-5">
            <div className="h-14 w-14 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center text-sm font-black tracking-widest uppercase shrink-0">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
                My Account
              </p>
              <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.12em] text-zinc-950 dark:text-white mt-1 truncate">
                {user.fullName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {user.email && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Mail className="h-3.5 w-3.5 stroke-[1.6] shrink-0" />
                    {user.email}
                  </span>
                )}
                {memberSince && (
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-600">
                    Member since {memberSince}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-zinc-200 dark:border-zinc-800 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors disabled:opacity-50 shrink-0"
          >
            <LogOut className="h-3.5 w-3.5 stroke-[1.8]" />
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10">
          {quickLinks.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group p-6 border border-zinc-100 dark:border-zinc-900 hover:border-zinc-950 dark:hover:border-white transition-colors bg-white dark:bg-[#0C0C10]"
              >
                <div className="flex items-start justify-between gap-4">
                  <Icon className="h-5 w-5 text-zinc-950 dark:text-white stroke-[1.6]" />
                  <ArrowRight className="h-4 w-4 text-zinc-300 dark:text-zinc-700 group-hover:text-zinc-950 dark:group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-950 dark:text-white mt-5">
                  {item.label}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                  {item.description}
                </p>
              </Link>
            )
          })}
        </div>

        <div className="mt-10 p-6 border border-zinc-100 dark:border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500">
              Sign-in Method
            </p>
            <p className="text-xs font-bold text-zinc-950 dark:text-white mt-1 uppercase tracking-wider">
              {providerLabel}
            </p>
          </div>
          <Link
            href="/size-guide"
            className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white underline underline-offset-4 transition-colors"
          >
            View Size Guide
          </Link>
        </div>
      </div>
    </div>
  )
}