"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Package, ShoppingCart, Users, DollarSign, TrendingUp, Eye } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency } from "@/lib/utils"

interface DashboardStats {
  totalProducts: number
  totalOrders: number
  activeOrdersCount: number
  totalCustomers: number
  totalRevenue: number
  totalCollected: number
}

interface RecentOrderItem {
  id: string
  reference: string
  customerName: string
  total: number
  status: string
  created_at: string
}

const EXCLUDED_REVENUE_STATUSES = ["draft", "cancelled", "returned"]

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600",
  reserved: "bg-orange-100 text-orange-800",
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  returned: "bg-red-100 text-red-800",
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    totalOrders: 0,
    activeOrdersCount: 0,
    totalCustomers: 0,
    totalRevenue: 0,
    totalCollected: 0,
  })
  const [recentOrders, setRecentOrders] = useState<RecentOrderItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadStats = async () => {
      const supabase = createClient()

      const [productsRes, ordersRes] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase
          .from("orders")
          .select("id, email, status, total_amount, amount_paid, shipping_address, created_at")
          .order("created_at", { ascending: false }),
      ])

      const allOrders = ordersRes.data || []

      const activeOrders = allOrders.filter(
        (o) => !EXCLUDED_REVENUE_STATUSES.includes((o.status || "").toLowerCase())
      )

      const totalRevenue = activeOrders.reduce(
        (sum, o) => sum + (Number(o.total_amount) || 0),
        0
      )

      const totalCollected = activeOrders.reduce(
        (sum, o) => sum + (Number(o.amount_paid) || 0),
        0
      )

      const uniqueCustomerEmails = new Set(
        allOrders
          .map((o) => (o.email || "").trim().toLowerCase())
          .filter(Boolean)
      )

      setStats({
        totalProducts: productsRes.count || 0,
        totalOrders: allOrders.length,
        activeOrdersCount: activeOrders.length,
        totalCustomers: uniqueCustomerEmails.size,
        totalRevenue,
        totalCollected,
      })

      setRecentOrders(
        allOrders.slice(0, 5).map((o) => {
          const firstName = o.shipping_address?.first_name || ""
          const lastName = o.shipping_address?.last_name || ""
          const fullName = `${firstName} ${lastName}`.trim()

          return {
            id: o.id,
            reference: o.id ? o.id.substring(0, 8).toUpperCase() : "N/A",
            customerName: fullName || o.email || "Guest",
            total: Number(o.total_amount) || 0,
            status: o.status || "pending",
            created_at: o.created_at,
          }
        })
      )
      setIsLoading(false)
    }

    loadStats()
  }, [])

  const statCards = [
    {
      label: "Total Products",
      value: stats.totalProducts,
      subtext: "Catalog listings",
      icon: Package,
      href: "/admin/products",
      color: "bg-blue-500/10 text-blue-600",
    },
    {
      label: "Total Orders",
      value: stats.totalOrders,
      subtext: `${stats.activeOrdersCount} active orders`,
      icon: ShoppingCart,
      href: "/admin/orders",
      color: "bg-green-500/10 text-green-600",
    },
    {
      label: "Customers",
      value: stats.totalCustomers,
      subtext: "Unique buyer emails",
      icon: Users,
      href: "/admin/customers",
      color: "bg-purple-500/10 text-purple-600",
    },
    {
      label: "Net Sales",
      value: formatCurrency(stats.totalRevenue),
      subtext: `Collected: ${formatCurrency(stats.totalCollected)}`,
      icon: DollarSign,
      href: "/admin/orders",
      color: "bg-amber-500/10 text-amber-600",
    },
  ]

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                href={card.href}
                className="block bg-white text-zinc-900 rounded-lg border border-gray-200 p-5 sm:p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-gray-500 mb-1">{card.label}</p>
                    <p className="text-2xl sm:text-3xl font-semibold text-gray-900 truncate">
                      {isLoading ? "—" : card.value}
                    </p>
                    <p className="text-xs font-mono text-gray-400 mt-1.5">
                      {isLoading ? "..." : card.subtext}
                    </p>
                  </div>
                  <div className={`p-3 rounded-lg shrink-0 ${card.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>

      {/* Recent Orders & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white text-zinc-900 rounded-lg border border-gray-200"
        >
          <div className="flex items-center justify-between p-5 sm:p-6 border-b border-gray-100">
            <h3 className="font-medium text-gray-900">Recent Orders</h3>
            <Link
              href="/admin/orders"
              className="text-sm text-zapatos-gold hover:text-zapatos-terracotta transition-colors"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {isLoading ? (
              <div className="p-6 text-center text-gray-400 text-sm">Loading...</div>
            ) : recentOrders.length > 0 ? (
              recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href="/admin/orders"
                  className="px-5 sm:px-6 py-4 flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-mono font-bold text-gray-900">#{order.reference}</p>
                      <span className="text-xs text-gray-600 truncate">{order.customerName}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full capitalize ${
                        statusColors[order.status] || "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-6 text-center text-gray-400 text-sm">No orders yet</div>
            )}
          </div>
        </motion.div>

        {/* Quick Links */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white text-zinc-900 rounded-lg border border-gray-200"
        >
          <div className="p-5 sm:p-6 border-b border-gray-100">
            <h3 className="font-medium text-gray-900">Quick Actions</h3>
          </div>
          <div className="p-5 sm:p-6 space-y-3">
            <Link
              href="/admin/products/new"
              className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-zapatos-gold hover:bg-zapatos-gold/5 transition-all group"
            >
              <div className="p-2 bg-zapatos-gold/10 rounded-lg">
                <Package className="h-5 w-5 text-zapatos-gold" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 group-hover:text-zapatos-gold transition-colors">
                  Add New Product
                </p>
                <p className="text-xs text-gray-400">Create a new product listing</p>
              </div>
              <TrendingUp className="h-4 w-4 text-gray-300" />
            </Link>

            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-zapatos-gold hover:bg-zapatos-gold/5 transition-all group"
            >
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Eye className="h-5 w-5 text-blue-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 group-hover:text-zapatos-gold transition-colors">
                  View Storefront
                </p>
                <p className="text-xs text-gray-400">See your store as customers see it</p>
              </div>
              <TrendingUp className="h-4 w-4 text-gray-300" />
            </Link>

            <Link
              href="/admin/orders"
              className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-zapatos-gold hover:bg-zapatos-gold/5 transition-all group"
            >
              <div className="p-2 bg-green-500/10 rounded-lg">
                <ShoppingCart className="h-5 w-5 text-green-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 group-hover:text-zapatos-gold transition-colors">
                  Manage Orders
                </p>
                <p className="text-xs text-gray-400">View and process orders</p>
              </div>
              <TrendingUp className="h-4 w-4 text-gray-300" />
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}