"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  Truck,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { SITE_CONFIG } from "@/lib/site-config"
import { formatCurrency } from "@/lib/utils"

interface OrderLineItem {
  product_id: string | null
  product_variant_id: string | null
  quantity: number
  price: number
  product_name: string
  variant_name: string
}

interface CustomerOrder {
  id: string
  created_at: string | null
  status: string
  total_amount: number
  shipping_cost: number
  discount_amount: number
  amount_paid: number
  tracking_number: string | null
  order_number: string | null
  region: string
  address: string
  payment_gateway: string | null
  items: OrderLineItem[]
}

function getStatusMeta(rawStatus: string) {
  const status = rawStatus.toLowerCase()
  if (status === "delivered" || status === "completed") {
    return {
      label: status === "completed" ? "Completed" : "Delivered",
      className:
        "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400",
    }
  }
  if (
    status === "shipped" ||
    status === "dispatched" ||
    status === "in_transit"
  ) {
    return {
      label: status.replace(/_/g, " "),
      className:
        "border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400",
    }
  }
  if (
    status === "payment_review" ||
    status === "stock_review" ||
    status === "pending"
  ) {
    return {
      label:
        status === "payment_review"
          ? "Payment Review"
          : status === "stock_review"
          ? "Stock Review"
          : "Pending",
      className:
        "border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400",
    }
  }
  if (status === "cancelled" || status === "refunded" || status === "failed") {
    return {
      label: status.replace(/_/g, " "),
      className:
        "border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-400",
    }
  }
  return {
    label: status.replace(/_/g, " ") || "Processing",
    className:
      "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300",
  }
}

function formatOrderDate(isoDate?: string | null) {
  if (!isoDate) return null
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function formatGateway(gateway?: string | null) {
  if (!gateway) return null
  const key = gateway.toLowerCase()
  if (key === "pesapal") return "Pesapal"
  if (key === "intasend") return "IntaSend"
  return gateway
}

export default function OrdersPage() {
  const router = useRouter()
  const [userEmail, setUserEmail] = useState<string>("")
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [unverifiedEmail, setUnverifiedEmail] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchOrders = useCallback(async () => {
    setErrorMessage(null)
    try {
      const res = await fetch("/api/orders", { cache: "no-store" })
      if (res.status === 401) {
        router.replace("/signin")
        return
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMessage(data?.error || "Could not load your orders right now.")
        return
      }
      setOrders(Array.isArray(data.orders) ? data.orders : [])
      setUnverifiedEmail(Boolean(data.unverifiedEmail))
    } catch {
      setErrorMessage("Network error while loading your orders.")
    } finally {
      setIsLoading(false)
    }
  }, [router])

  useEffect(() => {
    let isMounted = true
    const supabase = createClient()

    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!isMounted) return

      if (!user) {
        router.replace("/signin")
        return
      }

      setUserEmail(user.email ?? "")
      await fetchOrders()
    }

    init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return
      if (!session?.user) {
        router.replace("/signin")
        return
      }
      setUserEmail(session.user.email ?? "")
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [router, fetchOrders])

  if (isLoading) {
    return (
      <div className="w-full bg-white dark:bg-[#08080A] min-h-screen flex items-center justify-center px-6">
        <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
          Loading orders...
        </p>
      </div>
    )
  }

  const whatsappNumber = SITE_CONFIG.phone.replace(/\D/g, "")
  const generalWhatsappMessage = encodeURIComponent(
    `Hi ${SITE_CONFIG.name}, I would like to check on an order placed with ${
      userEmail || "my account"
    }.`
  )

  return (
    <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 pt-16 md:pt-24 pb-24 min-h-screen">
      <div className="max-w-5xl mx-auto px-6 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-zinc-100 dark:border-zinc-900">
          <div>
            <Link
              href="/account"
              className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 hover:text-zinc-950 dark:text-zinc-500 dark:hover:text-white transition-colors mb-4"
            >
              <ArrowLeft className="h-3.5 w-3.5 stroke-[1.6]" />
              Back to Account
            </Link>
            <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.2em] text-zinc-950 dark:text-white">
              My Orders
            </h1>
            {userEmail && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                Signed in as {userEmail}
              </p>
            )}
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-[10px] font-mono font-bold uppercase tracking-[0.2em] hover:opacity-85 transition-opacity shrink-0"
          >
            Shop Activewear
            <ArrowRight className="h-3.5 w-3.5 stroke-[1.8]" />
          </Link>
        </div>

        {errorMessage ? (
          <div className="mt-10 border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-16 text-center">
            <h2 className="text-sm font-black uppercase tracking-[0.25em] text-zinc-950 dark:text-white">
              Unable to Load Orders
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 max-w-md mx-auto">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true)
                fetchOrders()
              }}
              className="mt-6 inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-[10px] font-mono font-bold uppercase tracking-[0.2em] hover:opacity-85 transition-opacity"
            >
              <RefreshCw className="h-3.5 w-3.5 stroke-[1.8]" />
              Try Again
            </button>
          </div>
        ) : unverifiedEmail ? (
          <div className="mt-10 border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-16 text-center">
            <div className="inline-flex items-center justify-center h-14 w-14 border border-zinc-200 dark:border-zinc-800 mb-6">
              <Mail className="h-6 w-6 text-zinc-950 dark:text-white stroke-[1.4]" />
            </div>
            <h2 className="text-sm font-black uppercase tracking-[0.25em] text-zinc-950 dark:text-white">
              Verify Your Email
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 max-w-md mx-auto leading-relaxed">
              Please verify your email address before we display orders matched
              to {userEmail}. Check your inbox for the confirmation link or sign
              in with Google.
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-10 border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-16 md:py-20 text-center">
            <div className="inline-flex items-center justify-center h-14 w-14 border border-zinc-200 dark:border-zinc-800 mb-6">
              <Package className="h-6 w-6 text-zinc-950 dark:text-white stroke-[1.4]" />
            </div>

            <h2 className="text-sm font-black uppercase tracking-[0.25em] text-zinc-950 dark:text-white">
              No Orders Found Yet
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 max-w-md mx-auto leading-relaxed">
              Orders placed with {userEmail} will appear here automatically. If
              you checked out using a different email address, reach out with
              your order number or M-Pesa confirmation code for an update.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8">
              <a
                href={`https://wa.me/${whatsappNumber}?text=${generalWhatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-[10px] font-mono font-bold uppercase tracking-[0.2em] hover:opacity-85 transition-opacity"
              >
                <MessageCircle className="h-3.5 w-3.5 stroke-[1.8]" />
                Track via WhatsApp
              </a>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white text-[10px] font-mono font-bold uppercase tracking-[0.2em] hover:border-zinc-950 dark:hover:border-white transition-colors"
              >
                <Mail className="h-3.5 w-3.5 stroke-[1.8]" />
                {SITE_CONFIG.email}
              </a>
            </div>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {orders.map((order) => {
              const displayRef =
                order.order_number || order.id.slice(0, 8).toUpperCase()
              const dateLabel = formatOrderDate(order.created_at)
              const statusMeta = getStatusMeta(order.status)
              const gatewayLabel = formatGateway(order.payment_gateway)
              const orderWhatsappMsg = encodeURIComponent(
                `Hi ${SITE_CONFIG.name}, I have a question about order ${displayRef}.`
              )

              return (
                <div
                  key={order.id}
                  className="border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10]"
                >
                  {/* Order Header */}
                  <div className="px-6 py-5 border-b border-zinc-100 dark:border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm font-mono font-bold tracking-[0.14em] text-zinc-950 dark:text-white">
                          {displayRef}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-1 border text-[9px] font-mono uppercase tracking-[0.2em] ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400 dark:text-zinc-500">
                        {dateLabel && <span>{dateLabel}</span>}
                        {gatewayLabel && <span>Paid via {gatewayLabel}</span>}
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500">
                        Total
                      </p>
                      <p className="text-sm font-mono font-bold text-zinc-950 dark:text-white mt-0.5">
                        {formatCurrency(order.total_amount)}
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
                  {order.items.length > 0 && (
                    <div className="px-6 divide-y divide-zinc-100 dark:divide-zinc-900">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${order.id}-${item.product_variant_id || idx}`}
                          className="py-4 flex items-start justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-[0.1em] text-zinc-950 dark:text-white">
                              {item.quantity} × {item.product_name}
                            </p>
                            {item.variant_name && (
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                {item.variant_name}
                              </p>
                            )}
                          </div>
                          <p className="text-xs font-mono text-zinc-950 dark:text-white shrink-0">
                            {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Footer / Delivery & Summary */}
                  <div className="px-6 py-4 bg-zinc-50/70 dark:bg-[#08080A] border-t border-zinc-100 dark:border-zinc-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {(order.region || order.address) && (
                        <p className="inline-flex items-start gap-2">
                          <MapPin className="h-3.5 w-3.5 stroke-[1.6] mt-0.5 shrink-0" />
                          <span>
                            {[order.region, order.address]
                              .filter(Boolean)
                              .join(" — ")}
                          </span>
                        </p>
                      )}
                      {order.tracking_number && (
                        <p className="flex items-center gap-2 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                          <Truck className="h-3.5 w-3.5 stroke-[1.6] shrink-0" />
                          Tracking: {order.tracking_number}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">
                        {order.discount_amount > 0 && (
                          <span>
                            Discount: -{formatCurrency(order.discount_amount)}
                          </span>
                        )}
                        {order.shipping_cost > 0 && (
                          <span>
                            Shipping: {formatCurrency(order.shipping_cost)}
                          </span>
                        )}
                        {order.amount_paid > 0 &&
                          Math.abs(order.amount_paid - order.total_amount) >
                            1 && (
                            <span>Paid: {formatCurrency(order.amount_paid)}</span>
                          )}
                      </div>
                    </div>

                    <a
                      href={`https://wa.me/${whatsappNumber}?text=${orderWhatsappMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-zinc-200 dark:border-zinc-800 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-zinc-950 dark:text-white hover:border-zinc-950 dark:hover:border-white transition-colors shrink-0"
                    >
                      <MessageCircle className="h-3.5 w-3.5 stroke-[1.8]" />
                      Order Help
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-8 p-6 border border-zinc-100 dark:border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500">
            5-day goods-for-goods exchange policy applies to unworn items
          </p>
          <Link
            href="/shipping"
            className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white underline underline-offset-4 transition-colors shrink-0"
          >
            Shipping &amp; Exchanges
          </Link>
        </div>
      </div>
    </div>
  )
}