"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Eye, Plus, Trash2, Edit2, Search, ArrowLeftRight, UserCheck, X, Check, PackagePlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency } from "@/lib/utils"
import { sendDispatchNotification } from "@/app/actions/email"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

interface PaymentLog {
  id: string
  amount: number
  date: string
  note?: string
}

interface OrderRow {
  id: string
  email: string
  status: string
  total_amount: number
  shipping_cost: number
  discount_amount?: number
  discount_code?: string | null
  discount_percent?: number | null
  amount_paid?: number
  payment_logs?: PaymentLog[]
  tax: number
  created_at: string
  tracking_number?: string
  shipping_address: {
    first_name?: string
    last_name?: string
    address?: string
    phone?: string
    discount_usage_counted?: boolean
    [key: string]: any
  }
}

interface AppliedPromoPreview {
  code: string
  name: string
  percent: number
  minOrderKes: number
  maxDiscountKes: number | null
}

interface OrderItem {
  id: string
  order_id: string
  product_variant_id: string | null
  quantity: number
  price: number
  products?: { name: string }
  product_variants?: { attributes?: Record<string, string> }
}

interface ProductVariantSelection {
  id: string
  product_id: string
  product_name: string
  variant_name: string
  price: number
  stock_quantity: number      // sellable qty (MIN of children for bundle parents)
  raw_stock_quantity: number  // actual DB stock_quantity on this row
  bundle_parent_id: string | null
  component_ids: string[]     // linked child IDs for parents; [id] otherwise
  is_bundle_parent: boolean
}

interface ManualOrderLineItem {
  uid: string
  isCustom?: boolean
  variantId?: string
  customName?: string
  customVariant?: string
  customPrice?: number
  quantity: number
  discount?: number
}

interface KnownCustomer {
  email: string
  first_name: string
  last_name: string
  phone: string
  address: string
  order_count: number
}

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

function getTodayDateInput(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatPaymentDate(dateStr: string): string {
  if (!dateStr) return ""
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [search, setSearch] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isEmployee, setIsEmployee] = useState(false)

  const [selectedOrder, setSelectedOrder] = useState<OrderRow | null>(null)
  const [selectedOrderItems, setSelectedOrderItems] = useState<OrderItem[]>([])
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditingItems, setIsEditingItems] = useState(false)
  const [isEditingTracking, setIsEditingTracking] = useState(false)
  const [trackingInput, setTrackingInput] = useState("")

  const [extraDiscountInput, setExtraDiscountInput] = useState<string>("0")
  const [isSavingDiscount, setIsSavingDiscount] = useState(false)
  const [detailPromoInput, setDetailPromoInput] = useState<string>("")
  const [detailPromoLoading, setDetailPromoLoading] = useState(false)
  const [detailPromoError, setDetailPromoError] = useState<string | null>(null)
  const [detailPromoNotice, setDetailPromoNotice] = useState<string | null>(null)

  const [paymentAmountInput, setPaymentAmountInput] = useState<string>("")
  const [paymentDateInput, setPaymentDateInput] = useState<string>(getTodayDateInput())
  const [paymentNoteInput, setPaymentNoteInput] = useState<string>("")
  const [isSavingPayment, setIsSavingPayment] = useState(false)

  const [allVariants, setAllVariants] = useState<ProductVariantSelection[]>([])
  const [shippingRates, setShippingRates] = useState<any[]>([])
  const [knownCustomers, setKnownCustomers] = useState<KnownCustomer[]>([])

  const [customerSearchQuery, setCustomerSearchQuery] = useState("")
  const [linkedCustomerEmail, setLinkedCustomerEmail] = useState<string | null>(null)

  const [variantSearchQuery, setVariantSearchQuery] = useState("")
  const [shippingSearchQuery, setShippingSearchQuery] = useState("")
  const [selectedShippingLabel, setSelectedShippingLabel] = useState("")

  const [newOrderEmail, setNewOrderEmail] = useState("")
  const [newOrderFirstName, setNewOrderFirstName] = useState("")
  const [newOrderLastName, setNewOrderLastName] = useState("")
  const [newOrderPhone, setNewOrderPhone] = useState("")
  const [newOrderAddress, setNewOrderAddress] = useState("")
  const [newOrderShippingCost, setNewOrderShippingCost] = useState(0)

  const [newOrderItems, setNewOrderItems] = useState<ManualOrderLineItem[]>([])
  const [newOrderStatus, setNewOrderStatus] = useState("reserved")

  // Promo code state for new manual/in-house orders
  const [newOrderPromoInput, setNewOrderPromoInput] = useState("")
  const [appliedNewOrderPromo, setAppliedNewOrderPromo] = useState<AppliedPromoPreview | null>(null)
  const [newOrderPromoLoading, setNewOrderPromoLoading] = useState(false)
  const [newOrderPromoError, setNewOrderPromoError] = useState<string | null>(null)

  // On-the-go Custom / Sourcing Item Builder States
  const [isAddingCustomItem, setIsAddingCustomItem] = useState(false)
  const [customItemName, setCustomItemName] = useState("")
  const [customItemVariant, setCustomItemVariant] = useState("")
  const [customItemPrice, setCustomItemPrice] = useState("")
  const [customItemQty, setCustomItemQty] = useState(1)

  const supabase = createClient()

  const getAuthHeaders = async () => {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }

  const loadOrders = async () => {
    setIsLoading(true)
    const { data } = await supabase.from("orders").select("*").order("created_at", { ascending: false })
    if (data) {
      setOrders(data as OrderRow[])
      const custMap = new Map<string, KnownCustomer>()

      data.forEach((o) => {
        if (!o.email) return
        const emailKey = o.email.trim().toLowerCase()
        if (!custMap.has(emailKey)) {
          custMap.set(emailKey, {
            email: emailKey,
            first_name: o.shipping_address?.first_name || "",
            last_name: o.shipping_address?.last_name || "",
            phone: o.shipping_address?.phone || "",
            address: o.shipping_address?.address || "",
            order_count: 1,
          })
        } else {
          const existing = custMap.get(emailKey)!
          existing.order_count += 1
          if (!existing.first_name && o.shipping_address?.first_name) existing.first_name = o.shipping_address.first_name
          if (!existing.last_name && o.shipping_address?.last_name) existing.last_name = o.shipping_address.last_name
          if (!existing.phone && o.shipping_address?.phone) existing.phone = o.shipping_address.phone
          if (!existing.address && o.shipping_address?.address) existing.address = o.shipping_address.address
        }
      })

      setKnownCustomers(Array.from(custMap.values()))
    }
    setIsLoading(false)
  }

  const loadCatalog = async () => {
    const { data } = await supabase
      .from("product_variants")
      .select(`id, product_id, price, stock_quantity, bundle_parent_id, attributes, products(name)`)

    if (!data) return

    const childrenByParent = new Map<string, any[]>()
    data.forEach((v: any) => {
      if (!v.bundle_parent_id) return
      const list = childrenByParent.get(v.bundle_parent_id) || []
      list.push(v)
      childrenByParent.set(v.bundle_parent_id, list)
    })

    const formatted: ProductVariantSelection[] = data.map((v: any) => {
      const children = childrenByParent.get(v.id) || []
      const isBundleParent = children.length >= 2
      const rawStock = Math.max(0, Number(v.stock_quantity) || 0)
      const resolvedStock = isBundleParent
        ? Math.max(0, Math.min(...children.map((c: any) => Number(c.stock_quantity) || 0)))
        : rawStock

      return {
        id: v.id,
        product_id: v.product_id,
        product_name: v.products?.name || "Unknown Product",
        variant_name: v.attributes ? Object.values(v.attributes).join(" / ") : "Standard",
        price: v.price,
        stock_quantity: resolvedStock,
        raw_stock_quantity: rawStock,
        bundle_parent_id: v.bundle_parent_id || null,
        component_ids: isBundleParent ? children.map((c: any) => c.id) : [v.id],
        is_bundle_parent: isBundleParent,
      }
    })
    setAllVariants(formatted)
  }

  const loadShippingRates = async () => {
    const { data } = await supabase.from("shipping_rates").select("*").order("name", { ascending: true })
    if (data) setShippingRates(data)
  }

  // Adjust each physical component row independently using fresh DB values
  // and keep any affected parent's cached stock_quantity synced to MIN(children)
  const adjustComponentStocks = async (deltas: Map<string, number>) => {
    const ids = Array.from(deltas.keys())
    if (ids.length === 0) return

    const { data: currentRows, error: readErr } = await supabase
      .from("product_variants")
      .select("id, stock_quantity, bundle_parent_id")
      .in("id", ids)

    if (readErr || !currentRows) {
      alert(`Failed to read stock levels: ${readErr?.message || "Unknown error"}`)
      return
    }

    const affectedParents = new Set<string>()
    for (const row of currentRows) {
      const delta = deltas.get(row.id) || 0
      const nextStock = Math.max(0, (Number(row.stock_quantity) || 0) + delta)
      const { error: updErr } = await supabase
        .from("product_variants")
        .update({ stock_quantity: nextStock })
        .eq("id", row.id)

      if (updErr) {
        alert(`Failed to update variant stock: ${updErr.message}`)
        continue
      }

      if (row.bundle_parent_id) {
        affectedParents.add(row.bundle_parent_id)
      }
    }

    if (affectedParents.size > 0) {
      const parentIds = Array.from(affectedParents)
      const { data: siblingRows } = await supabase
        .from("product_variants")
        .select("stock_quantity, bundle_parent_id")
        .in("bundle_parent_id", parentIds)

      const grouped = new Map<string, number[]>()
      for (const s of siblingRows || []) {
        if (!s.bundle_parent_id) continue
        const list = grouped.get(s.bundle_parent_id) || []
        list.push(Math.max(0, Number(s.stock_quantity) || 0))
        grouped.set(s.bundle_parent_id, list)
      }

      for (const [parentId, stocks] of grouped.entries()) {
        if (stocks.length >= 2) {
          await supabase
            .from("product_variants")
            .update({ stock_quantity: Math.min(...stocks) })
            .eq("id", parentId)
        }
      }
    }
  }

  // Validates total demand across shared components (e.g., Tracksuit + standalone Jacket in one order)
  const checkComponentAvailability = (items: ManualOrderLineItem[]): string | null => {
    const usedByComponent = new Map<string, number>()
    for (const item of items) {
      if (item.isCustom || !item.variantId) continue
      const match = allVariants.find((v) => v.id === item.variantId)
      if (!match) continue
      for (const compId of match.component_ids) {
        usedByComponent.set(compId, (usedByComponent.get(compId) || 0) + item.quantity)
      }
    }

    for (const [compId, needed] of usedByComponent.entries()) {
      const comp = allVariants.find((v) => v.id === compId)
      const available = comp?.raw_stock_quantity ?? 0
      if (needed > available) {
        return `Insufficient stock for ${comp?.product_name || "item"} (${comp?.variant_name || ""}): need ${needed}, only ${available} in stock.`
      }
    }
    return null
  }

  useEffect(() => {
    const checkUserRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const isDomainEmployee = user?.email?.endsWith("@zapatoscave.com") && user?.email !== "admin@zapatoscave.com"
      const isMetadataEmployee = user?.user_metadata?.role === "employee"

      if (isDomainEmployee || isMetadataEmployee) {
        setIsEmployee(true)
      }
    }

    checkUserRole()
    loadOrders()
    loadCatalog()
    loadShippingRates()
  }, [])

  const newOrderRawGoods = newOrderItems.reduce((acc, item) => {
    const basePrice = item.isCustom
      ? Number(item.customPrice) || 0
      : allVariants.find((v) => v.id === item.variantId)?.price || 0
    return acc + Math.max(0, basePrice * item.quantity)
  }, 0)

  const newOrderManualSubtotal = newOrderItems.reduce((acc, item) => {
    const basePrice = item.isCustom
      ? Number(item.customPrice) || 0
      : allVariants.find((v) => v.id === item.variantId)?.price || 0
    const lineTotal = basePrice * item.quantity - (item.discount || 0)
    return acc + Math.max(0, lineTotal)
  }, 0)

  const newOrderPromoMeetsMin = appliedNewOrderPromo
    ? newOrderRawGoods >= appliedNewOrderPromo.minOrderKes
    : false

  const newOrderPromoDiscount =
    appliedNewOrderPromo && newOrderPromoMeetsMin
      ? (() => {
          const raw = Math.round((newOrderRawGoods * appliedNewOrderPromo.percent) / 100)
          return appliedNewOrderPromo.maxDiscountKes !== null
            ? Math.min(raw, appliedNewOrderPromo.maxDiscountKes)
            : raw
        })()
      : 0

  const newOrderGoodsDisplay = appliedNewOrderPromo
    ? newOrderRawGoods
    : newOrderManualSubtotal

  const newOrderFinalTotal = Math.max(
    0,
    newOrderGoodsDisplay - newOrderPromoDiscount + newOrderShippingCost
  )

  const handlePreviewNewOrderPromo = async () => {
    const code = newOrderPromoInput.trim().toUpperCase()
    setNewOrderPromoError(null)
    if (!code) {
      return setNewOrderPromoError("Enter a promo code.")
    }
    if (newOrderRawGoods <= 0) {
      return setNewOrderPromoError("Add items to the order first.")
    }

    setNewOrderPromoLoading(true)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch("/api/admin/orders/discount", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "preview",
          code,
          goodsSubtotal: newOrderRawGoods,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setAppliedNewOrderPromo(null)
        setNewOrderPromoError(json.error || "Invalid promo code.")
        return
      }

      setAppliedNewOrderPromo({
        code: json.promo.code,
        name: json.promo.name,
        percent: json.promo.percent,
        minOrderKes: json.promo.minOrderKes,
        maxDiscountKes: json.promo.maxDiscountKes,
      })
      setNewOrderPromoInput(json.promo.code)
      // Single-discount rule: clear per-item manual discounts so they never stack
      setNewOrderItems((prev) => prev.map((i) => ({ ...i, discount: 0 })))
    } catch {
      setNewOrderPromoError("Could not validate promo code.")
    } finally {
      setNewOrderPromoLoading(false)
    }
  }

  const handleClearNewOrderPromo = () => {
    setAppliedNewOrderPromo(null)
    setNewOrderPromoInput("")
    setNewOrderPromoError(null)
  }

  const handleSelectExistingCustomer = (cust: KnownCustomer) => {
    setNewOrderEmail(cust.email)
    setNewOrderFirstName(cust.first_name)
    setNewOrderLastName(cust.last_name)
    setNewOrderPhone(cust.phone)
    setNewOrderAddress(cust.address)
    setLinkedCustomerEmail(cust.email)
    setCustomerSearchQuery("")
  }

  const handleClearLinkedCustomer = () => {
    setLinkedCustomerEmail(null)
    setNewOrderEmail("")
    setNewOrderFirstName("")
    setNewOrderLastName("")
    setNewOrderPhone("")
    setNewOrderAddress("")
  }

  const handleAddCustomItemToOrder = () => {
    const trimmedName = customItemName.trim()
    const parsedPrice = parseFloat(customItemPrice)

    if (!trimmedName) {
      return alert("Enter a custom product name.")
    }
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return alert("Enter a valid unit price (0 or greater).")
    }

    const newCustomLine: ManualOrderLineItem = {
      uid: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      isCustom: true,
      customName: trimmedName,
      customVariant: customItemVariant.trim() || "Custom Order",
      customPrice: parsedPrice,
      quantity: Math.max(1, Number(customItemQty) || 1),
      discount: 0,
    }

    setNewOrderItems((prev) => [...prev, newCustomLine])
    setCustomItemName("")
    setCustomItemVariant("")
    setCustomItemPrice("")
    setCustomItemQty(1)
    setIsAddingCustomItem(false)
  }

  const matchingCustomers = customerSearchQuery.trim()
    ? knownCustomers.filter((c) => {
        const searchTerms = customerSearchQuery.toLowerCase().split(" ").filter(Boolean)
        const searchableText = `${c.first_name} ${c.last_name} ${c.email} ${c.phone}`.toLowerCase()
        return searchTerms.every((term) => searchableText.includes(term))
      })
    : []

  const exactEmailMatch =
    !linkedCustomerEmail && newOrderEmail.trim()
      ? knownCustomers.find((c) => c.email === newOrderEmail.trim().toLowerCase())
      : null

  const handleViewDetails = async (order: OrderRow) => {
    setSelectedOrder(order)
    setExtraDiscountInput(String(Number(order.discount_amount) || 0))
    setDetailPromoInput("")
    setDetailPromoError(null)
    setDetailPromoNotice(null)
    setPaymentAmountInput("")
    setPaymentDateInput(getTodayDateInput())
    setPaymentNoteInput("")
    setIsDetailOpen(true)
    setIsEditingItems(false)
    setSelectedOrderItems([])

    const { data, error } = await supabase.from("order_items").select(`*`).eq("order_id", order.id)

    if (error) {
      alert(`SUPABASE ERROR:\n${error.message || JSON.stringify(error)}`)
      return
    }

    if (data) {
      const formatted = data.map((item: any) => {
        const catalogMatch = item.product_variant_id
          ? allVariants.find((v) => v.id === item.product_variant_id)
          : null

        return {
          id: item.id,
          order_id: item.order_id,
          product_variant_id: item.product_variant_id || null,
          quantity: item.quantity,
          price: item.price,
          products: { name: item.product_name || catalogMatch?.product_name || "UNAVAILABLE GHOST ITEM" },
          product_variants: { attributes: { label: item.variant_name || catalogMatch?.variant_name || "Standard" } },
        }
      })
      setSelectedOrderItems(formatted)
    }
  }

  const selectedOrderItemsSubtotal = selectedOrderItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  )
  const selectedOrderGrossAmount = selectedOrder
    ? selectedOrderItems.length > 0
      ? selectedOrderItemsSubtotal + (Number(selectedOrder.shipping_cost) || 0)
      : (Number(selectedOrder.total_amount) || 0) + (Number(selectedOrder.discount_amount) || 0)
    : 0

  const parsedExtraDiscount = Math.max(0, parseFloat(extraDiscountInput) || 0)
  const liveNetPayable = Math.max(0, selectedOrderGrossAmount - parsedExtraDiscount)
  const savedPaymentLogs: PaymentLog[] = Array.isArray(selectedOrder?.payment_logs) ? selectedOrder!.payment_logs : []
  const totalPaidAmount =
    savedPaymentLogs.length > 0
      ? savedPaymentLogs.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      : Number(selectedOrder?.amount_paid) || 0
  const liveBalanceDue = Math.max(0, liveNetPayable - totalPaidAmount)

  const handleApplyDetailPromo = async (codeOverride?: string) => {
    if (!selectedOrder) return
    const code = (codeOverride ?? detailPromoInput).trim().toUpperCase()
    setDetailPromoError(null)
    setDetailPromoNotice(null)
    if (!code) {
      return setDetailPromoError("Enter a promo code.")
    }

    setDetailPromoLoading(true)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch("/api/admin/orders/discount", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "commit",
          orderId: selectedOrder.id,
          code,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setDetailPromoError(json.error || "Could not apply promo code.")
        return
      }

      const updatedOrder = json.order as OrderRow
      setSelectedOrder(updatedOrder)
      setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)))
      setExtraDiscountInput(String(Number(updatedOrder.discount_amount) || 0))
      setDetailPromoInput("")
      setDetailPromoNotice(
        `Applied ${updatedOrder.discount_code} (${updatedOrder.discount_percent}% off goods).`
      )
    } catch {
      setDetailPromoError("Failed to apply promo code.")
    } finally {
      setDetailPromoLoading(false)
    }
  }

  const handleRemoveDetailPromo = async () => {
    if (!selectedOrder?.discount_code) return
    if (
      !confirm(
        `Remove promo code "${selectedOrder.discount_code}" from this order?`
      )
    )
      return

    setDetailPromoError(null)
    setDetailPromoNotice(null)
    setDetailPromoLoading(true)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch("/api/admin/orders/discount", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "remove",
          orderId: selectedOrder.id,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setDetailPromoError(json.error || "Could not remove promo code.")
        return
      }

      const updatedOrder = json.order as OrderRow
      setSelectedOrder(updatedOrder)
      setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)))
      setExtraDiscountInput("0")
      setDetailPromoNotice("Promo code removed.")
    } catch {
      setDetailPromoError("Failed to remove promo code.")
    } finally {
      setDetailPromoLoading(false)
    }
  }

  const handleSaveExtraDiscount = async () => {
    if (!selectedOrder) return
    if (selectedOrder.discount_code) {
      return alert("Remove the approved promo code first to enter a manual discount.")
    }

    let discountVal = Math.max(0, parseFloat(extraDiscountInput) || 0)
    if (isEmployee && discountVal > 200) {
      discountVal = 200
      setExtraDiscountInput("200")
    }

    const updatedNetTotal = Math.max(0, selectedOrderGrossAmount - discountVal)
    setIsSavingDiscount(true)

    const { error } = await supabase
      .from("orders")
      .update({
        discount_amount: discountVal,
        total_amount: updatedNetTotal,
      })
      .eq("id", selectedOrder.id)

    setIsSavingDiscount(false)

    if (error) {
      return alert(`Failed to update discount: ${error.message}`)
    }

    const updatedOrder: OrderRow = {
      ...selectedOrder,
      discount_amount: discountVal,
      total_amount: updatedNetTotal,
    }
    setSelectedOrder(updatedOrder)
    setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? updatedOrder : o)))
  }

  const handleRecordPayment = async (customAmount?: number) => {
    if (!selectedOrder) return
    const amount = customAmount !== undefined ? customAmount : parseFloat(paymentAmountInput) || 0
    if (amount <= 0) return alert("Enter a valid payment amount greater than 0.")
    if (!paymentDateInput) return alert("Select a payment date.")

    const newLog: PaymentLog = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      amount,
      date: paymentDateInput,
      note: paymentNoteInput.trim() || undefined,
    }

    const updatedLogs = [...savedPaymentLogs, newLog]
    const updatedAmountPaid = updatedLogs.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    setIsSavingPayment(true)
    const { error } = await supabase
      .from("orders")
      .update({
        payment_logs: updatedLogs,
        amount_paid: updatedAmountPaid,
      })
      .eq("id", selectedOrder.id)

    setIsSavingPayment(false)

    if (error) {
      return alert(`Failed to record payment: ${error.message}`)
    }

    const updatedOrder: OrderRow = {
      ...selectedOrder,
      payment_logs: updatedLogs,
      amount_paid: updatedAmountPaid,
    }
    setSelectedOrder(updatedOrder)
    setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? updatedOrder : o)))
    setPaymentAmountInput("")
    setPaymentNoteInput("")
  }

  const handleDeletePaymentLog = async (logId: string) => {
    if (!selectedOrder) return
    if (!confirm("Remove this payment entry?")) return

    const updatedLogs = savedPaymentLogs.filter((p) => p.id !== logId)
    const updatedAmountPaid = updatedLogs.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    const { error } = await supabase
      .from("orders")
      .update({
        payment_logs: updatedLogs,
        amount_paid: updatedAmountPaid,
      })
      .eq("id", selectedOrder.id)

    if (error) {
      return alert(`Failed to remove payment: ${error.message}`)
    }

    const updatedOrder: OrderRow = {
      ...selectedOrder,
      payment_logs: updatedLogs,
      amount_paid: updatedAmountPaid,
    }
    setSelectedOrder(updatedOrder)
    setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? updatedOrder : o)))
  }

  const updateStatus = async (id: string, newStatus: string) => {
    const existingOrder = orders.find((o) => o.id === id)
    await supabase.from("orders").update({ status: newStatus }).eq("id", id)

    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o)))
    if (selectedOrder?.id === id) setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null))

    // If promoting a draft order with a promo code to active status, record usage once
    if (
      existingOrder?.status === "draft" &&
      !["draft", "cancelled", "returned"].includes(newStatus) &&
      existingOrder.discount_code &&
      existingOrder.shipping_address?.discount_usage_counted !== true
    ) {
      try {
        const headers = await getAuthHeaders()
        const res = await fetch("/api/admin/orders/discount", {
          method: "POST",
          headers,
          body: JSON.stringify({
            mode: "commit",
            orderId: id,
            code: existingOrder.discount_code,
          }),
        })
        if (res.ok) {
          const json = await res.json()
          const updatedOrder = json.order as OrderRow
          setOrders((prev) => prev.map((o) => (o.id === id ? updatedOrder : o)))
          if (selectedOrder?.id === id) setSelectedOrder(updatedOrder)
        }
      } catch (err) {
        console.error("Failed to count promo usage on draft promotion:", err)
      }
    }

    if (newStatus === "shipped" || newStatus === "completed") {
      if (existingOrder && existingOrder.email) {
        const result = await sendDispatchNotification(
          existingOrder.email,
          existingOrder.shipping_address?.first_name || "Client",
          existingOrder.id,
          existingOrder.tracking_number || "PENDING"
        )

        if (!result.success) {
          console.error("Failed to transmit Dispatch Email:", result.error)
        }
      }
    }
  }

  const handleSaveTracking = async () => {
    if (!selectedOrder) return
    await supabase.from("orders").update({ tracking_number: trackingInput }).eq("id", selectedOrder.id)

    setSelectedOrder((prev) => (prev ? { ...prev, tracking_number: trackingInput } : null))
    setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, tracking_number: trackingInput } : o)))
    setIsEditingTracking(false)
  }

  const handleReturnItem = async (item: OrderItem) => {
    if (!selectedOrder) return
    const confirmReturn = confirm(
      item.product_variant_id
        ? "Remove item from invoice and return quantity to warehouse stock?"
        : "Remove custom item from invoice?"
    )
    if (!confirmReturn) return

    const { data: deletedRows, error: deleteError } = await supabase
      .from("order_items")
      .delete()
      .eq("id", item.id)
      .select("id")

    if (deleteError || !deletedRows || deletedRows.length === 0) {
      return alert(
        `Database blocked line item removal: ${
          deleteError?.message || "Check DELETE RLS policy on order_items."
        }`
      )
    }

    if (item.product_variant_id) {
      const catalogMatch = allVariants.find((v) => v.id === item.product_variant_id)
      const targetIds = catalogMatch?.component_ids || [item.product_variant_id]
      const deltas = new Map<string, number>()
      for (const id of targetIds) {
        deltas.set(id, (deltas.get(id) || 0) + item.quantity)
      }
      await adjustComponentStocks(deltas)
    }

    const activeDiscount = Number(selectedOrder.discount_amount) || 0
    const newGross = Math.max(0, selectedOrderGrossAmount - item.price * item.quantity)
    const revisedTotal = Math.max(0, newGross - activeDiscount)

    await supabase.from("orders").update({ total_amount: revisedTotal }).eq("id", selectedOrder.id)

    setSelectedOrderItems((prev) => prev.filter((i) => i.id !== item.id))
    setSelectedOrder((prev) => (prev ? { ...prev, total_amount: revisedTotal } : null))
    setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, total_amount: revisedTotal } : o)))
    if (selectedOrder.discount_code) {
      setDetailPromoNotice("Items changed — click Re-apply on the promo code to recalculate %.")
    }
    if (item.product_variant_id) loadCatalog()
  }

  const handleAddLineItemToExisting = async (variantId: string) => {
    if (!selectedOrder) return
    const target = allVariants.find((v) => v.id === variantId)
    if (!target || target.stock_quantity < 1) return alert("Item out of stock.")

    const deltas = new Map<string, number>()
    for (const id of target.component_ids) {
      deltas.set(id, (deltas.get(id) || 0) - 1)
    }
    await adjustComponentStocks(deltas)

    const { data, error } = await supabase
      .from("order_items")
      .insert({
        order_id: selectedOrder.id,
        product_id: target.product_id,
        product_variant_id: variantId,
        quantity: 1,
        price: target.price,
        product_name: target.product_name,
        variant_name: target.variant_name,
      })
      .select("*")
      .single()

    if (error) console.error("Insert Error", error)

    if (data) {
      const newItem: OrderItem = {
        id: data.id,
        order_id: data.order_id,
        product_variant_id: data.product_variant_id,
        quantity: data.quantity,
        price: data.price,
        products: { name: target.product_name },
        product_variants: { attributes: { label: target.variant_name } },
      }
      const activeDiscount = Number(selectedOrder.discount_amount) || 0
      const newGross = selectedOrderGrossAmount + target.price
      const revisedTotal = Math.max(0, newGross - activeDiscount)

      await supabase.from("orders").update({ total_amount: revisedTotal }).eq("id", selectedOrder.id)

      setSelectedOrderItems((prev) => [...prev, newItem])
      setSelectedOrder((prev) => (prev ? { ...prev, total_amount: revisedTotal } : null))
      setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, total_amount: revisedTotal } : o)))
      if (selectedOrder.discount_code) {
        setDetailPromoNotice("Items changed — click Re-apply on the promo code to recalculate %.")
      }
      loadCatalog()
    }
  }

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newOrderItems.length === 0) return alert("Add at least one catalog or custom item.")

    if (appliedNewOrderPromo && !newOrderPromoMeetsMin) {
      return alert(
        `Goods subtotal is below the KSH ${appliedNewOrderPromo.minOrderKes.toLocaleString()} minimum for ${appliedNewOrderPromo.code}. Remove the code or add items.`
      )
    }

    if (isEmployee && !appliedNewOrderPromo) {
      const exceedsLimit = newOrderItems.some((item) => (item.discount || 0) > 200)
      if (exceedsLimit) {
        return alert("Security Protocol: Employees cannot authorize manual discounts greater than 200 KSH per item. Use an approved promo code instead.")
      }
    }

    if (newOrderStatus !== "draft") {
      const stockError = checkComponentAvailability(newOrderItems)
      if (stockError) return alert(stockError)
    }

    const baseSubtotal = appliedNewOrderPromo ? newOrderRawGoods : newOrderManualSubtotal
    const totalWithShipping = baseSubtotal + Number(newOrderShippingCost)

    const normalizedEmail = newOrderEmail.trim().toLowerCase()

    const shippingPayload = {
      first_name: newOrderFirstName.trim(),
      last_name: newOrderLastName.trim(),
      address: newOrderAddress.trim(),
      phone: newOrderPhone.trim(),
    }

    const { data: orderData, error: orderErr } = await supabase
      .from("orders")
      .insert({
        email: normalizedEmail,
        status: newOrderStatus,
        shipping_cost: Number(newOrderShippingCost),
        discount_amount: 0,
        amount_paid: 0,
        payment_logs: [],
        total_amount: totalWithShipping,
        tax: 0,
        shipping_address: shippingPayload,
      })
      .select()
      .single()

    if (orderErr) return alert(`Order execution failure: ${orderErr.message}`)

    const itemsPayload = newOrderItems.map((item) => {
      const lineManualDiscount = appliedNewOrderPromo ? 0 : item.discount || 0

      if (item.isCustom) {
        const basePrice = Number(item.customPrice) || 0
        const totalLinePrice = Math.max(0, basePrice * item.quantity - lineManualDiscount)
        const effectiveUnitPrice = item.quantity > 0 ? totalLinePrice / item.quantity : 0

        return {
          order_id: orderData.id,
          product_id: null,
          product_variant_id: null,
          quantity: item.quantity,
          price: effectiveUnitPrice,
          product_name: item.customName || "Custom Order Item",
          variant_name: item.customVariant || "Custom Order",
        }
      }

      const match = allVariants.find((v) => v.id === item.variantId)
      const basePrice = match?.price || 0
      const totalLinePrice = Math.max(0, basePrice * item.quantity - lineManualDiscount)
      const effectiveUnitPrice = item.quantity > 0 ? totalLinePrice / item.quantity : 0

      return {
        order_id: orderData.id,
        product_id: match?.product_id,
        product_variant_id: item.variantId,
        quantity: item.quantity,
        price: effectiveUnitPrice,
        product_name: match?.product_name || "Manual Item",
        variant_name: match?.variant_name || "Standard",
      }
    })

    const { error: itemsErr } = await supabase.from("order_items").insert(itemsPayload)
    if (itemsErr) {
      console.error(itemsErr)
      return alert(`Line item construction failure: ${itemsErr.message}`)
    }

    // Authoritatively validate, apply promo code, and increment used_count server-side
    if (appliedNewOrderPromo) {
      try {
        const headers = await getAuthHeaders()
        const promoRes = await fetch("/api/admin/orders/discount", {
          method: "POST",
          headers,
          body: JSON.stringify({
            mode: "commit",
            orderId: orderData.id,
            code: appliedNewOrderPromo.code,
          }),
        })
        const promoJson = await promoRes.json()
        if (!promoRes.ok) {
          alert(
            `Order #${orderData.id.substring(0, 8).toUpperCase()} was created, but promo code ${appliedNewOrderPromo.code} could not be applied:\n${promoJson.error || "Unknown error"}\n\nOpen the order details to apply or adjust it.`
          )
        }
      } catch {
        alert(
          `Order #${orderData.id.substring(0, 8).toUpperCase()} was created, but applying promo code ${appliedNewOrderPromo.code} failed. Open the order details to re-apply it.`
        )
      }
    }

    if (newOrderStatus === "shipped") {
      await sendDispatchNotification(normalizedEmail, newOrderFirstName.trim(), orderData.id, "PENDING")
    }

    if (newOrderStatus !== "draft") {
      const deltas = new Map<string, number>()
      for (const item of newOrderItems) {
        if (item.isCustom || !item.variantId) continue
        const match = allVariants.find((v) => v.id === item.variantId)
        if (!match) continue
        for (const compId of match.component_ids) {
          deltas.set(compId, (deltas.get(compId) || 0) - item.quantity)
        }
      }
      await adjustComponentStocks(deltas)
    }

    handleClearLinkedCustomer()
    setCustomerSearchQuery("")
    setShippingSearchQuery("")
    setSelectedShippingLabel("")
    setNewOrderShippingCost(0)
    setNewOrderItems([])
    handleClearNewOrderPromo()
    setIsAddingCustomItem(false)
    setCustomItemName("")
    setCustomItemVariant("")
    setCustomItemPrice("")
    setCustomItemQty(1)
    setIsCreateOpen(false)
    loadOrders()
    loadCatalog()
  }

  const filtered = orders.filter((o) => {
    const s = (search || "").toLowerCase()
    const fullName = `${o.shipping_address?.first_name || ""} ${o.shipping_address?.last_name || ""}`.toLowerCase()
    return (
      (o.id || "").toLowerCase().includes(s) ||
      (o.status || "").toLowerCase().includes(s) ||
      (o.email || "").toLowerCase().includes(s) ||
      (o.discount_code || "").toLowerCase().includes(s) ||
      fullName.includes(s)
    )
  })

  return (
    <div className="space-y-4 sm:space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight uppercase text-zinc-900">Logistics Pipeline</h1>
          <p className="text-xs font-mono text-gray-500 mt-1 uppercase">System Manifest: {orders.length} Records</p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          className="w-full sm:w-auto bg-black hover:bg-zinc-800 text-white font-bold rounded-none uppercase tracking-widest text-xs h-11 sm:h-12 px-6"
        >
          <Plus className="h-4 w-4 mr-2" /> Manual Generation
        </Button>
      </div>

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter by Reference, Customer, Status, Email, or Promo Code..."
        className="w-full sm:max-w-md bg-white text-zinc-900 placeholder:text-zinc-400 rounded-none border-zinc-200 h-11 text-sm"
      />

      <div className="bg-white rounded-none border border-zinc-200 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-16 text-center text-xs font-mono text-gray-400 uppercase tracking-widest">
            Polling Datastore...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-xs font-mono text-gray-400 uppercase tracking-widest">
            No parameters match.
          </div>
        ) : (
          <>
            {/* MOBILE CARD VIEW (< md) */}
            <div className="md:hidden divide-y divide-zinc-200">
              {filtered.map((order) => {
                const paid = Number(order.amount_paid) || 0
                const total = Number(order.total_amount) || 0
                const bal = Math.max(0, total - paid)

                return (
                  <div
                    key={order.id}
                    onClick={() => handleViewDetails(order)}
                    className="p-4 space-y-2.5 hover:bg-zinc-50 active:bg-zinc-100 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-xs font-bold text-black uppercase">
                          #{order.id.substring(0, 8)}
                        </span>
                        {order.discount_code && (
                          <span className="text-[9px] font-mono font-bold uppercase bg-zinc-900 text-white px-1.5 py-0.5">
                            {order.discount_code}
                          </span>
                        )}
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <select
                          value={order.status}
                          onChange={(e) => updateStatus(order.id, e.target.value)}
                          className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border-0 cursor-pointer ${
                            statusColors[order.status]
                          }`}
                        >
                          <option value="draft" className="bg-white text-zinc-900">Draft (Unpaid)</option>
                          <option value="reserved" className="bg-white text-zinc-900">Reserved (Awaiting Pay)</option>
                          <option value="pending" className="bg-white text-zinc-900">Pending</option>
                          <option value="processing" className="bg-white text-zinc-900">Processing</option>
                          <option value="shipped" className="bg-white text-zinc-900">Shipped</option>
                          <option value="completed" className="bg-white text-zinc-900">Completed</option>
                          <option value="cancelled" className="bg-white text-zinc-900">Cancelled</option>
                          <option value="returned" className="bg-white text-zinc-900">Returned</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-sm text-zinc-900">
                        {order.shipping_address?.first_name} {order.shipping_address?.last_name}
                      </div>
                      <div className="text-xs text-zinc-400 font-mono truncate">{order.email}</div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                      <span className="text-[11px] font-mono text-zinc-500">
                        {new Date(order.created_at).toLocaleDateString()}
                      </span>
                      <div className="text-right">
                        <span className="font-bold text-sm text-zinc-900">{formatCurrency(total)}</span>
                        {paid > 0 && bal > 0 && (
                          <div className="text-[10px] font-mono font-bold text-orange-600 uppercase">
                            BAL: {formatCurrency(bal)}
                          </div>
                        )}
                        {paid > 0 && bal === 0 && total > 0 && (
                          <div className="text-[10px] font-mono font-bold text-green-600 uppercase">
                            PAID IN FULL
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* DESKTOP TABLE VIEW (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-mono uppercase text-zinc-500 tracking-wider">
                    <th className="px-6 py-4">Reference</th>
                    <th className="px-6 py-4">Consignee Profile</th>
                    <th className="px-6 py-4">Timestamp</th>
                    <th className="px-6 py-4">Fulfillment Track</th>
                    <th className="px-6 py-4">Financial Capture</th>
                    <th className="px-6 py-4 text-right">Manifest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filtered.map((order, index) => {
                    const paid = Number(order.amount_paid) || 0
                    const total = Number(order.total_amount) || 0
                    const bal = Math.max(0, total - paid)

                    return (
                      <motion.tr
                        key={order.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.015 }}
                        className="hover:bg-zinc-50/70 cursor-pointer"
                        onClick={() => handleViewDetails(order)}
                      >
                        <td className="px-6 py-4 font-mono text-xs font-bold text-black uppercase">
                          <div>#{order.id.substring(0, 8)}</div>
                          {order.discount_code && (
                            <span className="mt-1 inline-block text-[9px] font-mono font-bold uppercase bg-zinc-900 text-white px-1.5 py-0.5">
                              {order.discount_code}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-semibold text-zinc-900">
                            {order.shipping_address?.first_name} {order.shipping_address?.last_name}
                          </div>
                          <div className="text-xs text-zinc-400 font-mono">{order.email}</div>
                        </td>
                        <td className="px-6 py-4 text-zinc-600 text-xs font-mono">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={order.status}
                            onChange={(e) => updateStatus(order.id, e.target.value)}
                            className={`text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border-0 cursor-pointer ${
                              statusColors[order.status]
                            }`}
                          >
                            <option value="draft" className="bg-white text-zinc-900">Draft (Unpaid)</option>
                            <option value="reserved" className="bg-white text-zinc-900">Reserved (Awaiting Pay)</option>
                            <option value="pending" className="bg-white text-zinc-900">Pending</option>
                            <option value="processing" className="bg-white text-zinc-900">Processing</option>
                            <option value="shipped" className="bg-white text-zinc-900">Shipped</option>
                            <option value="completed" className="bg-white text-zinc-900">Completed</option>
                            <option value="cancelled" className="bg-white text-zinc-900">Cancelled</option>
                            <option value="returned" className="bg-white text-zinc-900">Returned</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold">{formatCurrency(total)}</div>
                          {paid > 0 && bal > 0 && (
                            <div className="text-[10px] font-mono font-bold text-orange-600 uppercase">
                              BAL: {formatCurrency(bal)}
                            </div>
                          )}
                          {paid > 0 && bal === 0 && total > 0 && (
                            <div className="text-[10px] font-mono font-bold text-green-600 uppercase">
                              PAID IN FULL
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-zinc-500 rounded-none">
                            <Eye className="h-3.5 w-3.5 mr-1.5" /> Details
                          </Button>
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Order Details Drawer */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent className="sm:max-w-xl w-full overflow-y-auto bg-white text-zinc-900 rounded-none border-l border-zinc-200 p-4 sm:p-8 space-y-6 sm:space-y-8 [&_input]:bg-white [&_input]:text-zinc-900 [&_input]:placeholder:text-zinc-400">
          {selectedOrder && (
            <>
              <SheetHeader className="space-y-2 border-b border-zinc-100 pb-6">
                <div className="text-[10px] font-mono tracking-widest text-zinc-400 uppercase">Fulfillment Matrix</div>
                <SheetTitle className="text-xl sm:text-2xl font-black uppercase tracking-tight text-zinc-900">
                  Manifest #{selectedOrder.id.substring(0, 12).toUpperCase()}
                </SheetTitle>
              </SheetHeader>

              <div className="space-y-4">
                <h3 className="text-[11px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                  Consignee Routing Details
                </h3>
                <div className="bg-zinc-50 p-4 border border-zinc-100 space-y-3 text-sm">
                  <div className="grid grid-cols-3 border-b border-zinc-100/80 pb-2">
                    <span className="text-xs font-mono uppercase text-zinc-400">Identity</span>
                    <span className="col-span-2 font-semibold text-zinc-900">
                      {selectedOrder.shipping_address?.first_name} {selectedOrder.shipping_address?.last_name}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 border-b border-zinc-100/80 pb-2">
                    <span className="text-xs font-mono uppercase text-zinc-400">Network Link</span>
                    <span className="col-span-2 font-mono text-xs text-zinc-700 break-all">{selectedOrder.email}</span>
                  </div>
                  <div className="grid grid-cols-3 border-b border-zinc-100/80 pb-2">
                    <span className="text-xs font-mono uppercase text-zinc-400">Telecom Link</span>
                    <span className="col-span-2 font-mono text-xs text-zinc-700">
                      {selectedOrder.shipping_address?.phone || "N/A"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3">
                    <span className="text-xs font-mono uppercase text-zinc-400">Physical Drop</span>
                    <span className="col-span-2 text-xs text-zinc-600 leading-relaxed">
                      {selectedOrder.shipping_address?.address || "N/A"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 border-t border-zinc-100/80 pt-3 mt-3">
                    <span className="text-xs font-mono uppercase text-zinc-400 mt-2">Tracking Code</span>
                    <span className="col-span-2">
                      {isEditingTracking ? (
                        <div className="flex gap-2">
                          <Input
                            value={trackingInput}
                            onChange={(e) => setTrackingInput(e.target.value)}
                            placeholder="Paste Waybill/Tracking..."
                            className="h-8 text-xs font-mono rounded-none border-zinc-300"
                          />
                          <Button
                            size="sm"
                            className="h-8 rounded-none text-[10px] uppercase font-bold"
                            onClick={handleSaveTracking}
                          >
                            Save
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-zinc-800 font-bold">
                            {selectedOrder.tracking_number || "AWAITING DISPATCH"}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[10px] uppercase text-zinc-400 hover:text-black"
                            onClick={() => {
                              setTrackingInput(selectedOrder.tracking_number || "")
                              setIsEditingTracking(true)
                            }}
                          >
                            <Edit2 className="h-3 w-3 mr-1" /> Edit
                          </Button>
                        </div>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                    Allocated Line Items
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] font-mono uppercase rounded-none tracking-wider bg-white text-zinc-900"
                    onClick={() => setIsEditingItems(!isEditingItems)}
                  >
                    {isEditingItems ? (
                      <span className="text-green-600 font-bold">Lock Ledger</span>
                    ) : (
                      <span className="flex items-center">
                        <ArrowLeftRight className="h-3 w-3 mr-1" /> Returns & Exchanges
                      </span>
                    )}
                  </Button>
                </div>

                <div className="divide-y divide-zinc-100 border border-zinc-100">
                  {selectedOrderItems.length === 0 && (
                    <div className="p-4 text-xs text-zinc-400 text-center font-mono">No products connected.</div>
                  )}
                  {selectedOrderItems.map((item) => (
                    <div key={item.id} className="p-3 sm:p-4 flex items-center justify-between gap-2 text-sm hover:bg-zinc-50/50">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-zinc-900 uppercase tracking-tight">{item.products?.name}</span>
                          {!item.product_variant_id && (
                            <span className="text-[9px] font-mono font-bold uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5">
                              Custom
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-500 uppercase font-mono mt-0.5">
                          {item.product_variants?.attributes
                            ? Object.values(item.product_variants.attributes).join(" / ")
                            : "Standard"}
                        </div>
                        <div className="text-xs font-mono text-zinc-400 mt-1">
                          QTY: {item.quantity} × {formatCurrency(item.price)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                        <span className="font-bold text-zinc-900">{formatCurrency(item.price * item.quantity)}</span>
                        {isEditingItems && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs text-red-500 hover:text-red-700 bg-red-50 rounded-none uppercase font-bold tracking-widest"
                            onClick={() => handleReturnItem(item)}
                          >
                            {item.product_variant_id ? "Return" : "Remove"}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {isEditingItems && (
                  <div className="p-4 bg-zinc-50 border border-dashed border-zinc-200 space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block">
                      Inject New Variant (Deducts Stock)
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-zinc-400" />
                      <Input
                        placeholder="Search catalog..."
                        value={variantSearchQuery}
                        onChange={(e) => setVariantSearchQuery(e.target.value)}
                        className="pl-8 rounded-none h-9 text-xs border-zinc-200"
                      />
                    </div>
                    {variantSearchQuery && (
                      <div className="max-h-40 overflow-y-auto border border-zinc-200 bg-white shadow-sm z-10 relative">
                        {allVariants
                          .filter((v) => {
                            const searchTerms = variantSearchQuery.toLowerCase().split(" ").filter(Boolean)
                            const searchableText = `${v.product_name} ${v.variant_name}`.toLowerCase()
                            return searchTerms.every((term) => searchableText.includes(term))
                          })
                          .map((v) => (
                            <div
                              key={v.id}
                              className="px-3 py-2 text-xs cursor-pointer hover:bg-zinc-100 border-b border-zinc-100 flex justify-between items-center"
                              onClick={() => {
                                handleAddLineItemToExisting(v.id)
                                setVariantSearchQuery("")
                              }}
                            >
                              <div>
                                <span className="font-bold uppercase">{v.product_name}</span>{" "}
                                <span className="text-zinc-500 font-mono text-[10px]">({v.variant_name})</span>
                                {v.is_bundle_parent && (
                                  <span className="ml-1.5 text-[9px] font-mono uppercase bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5">
                                    Bundle (MIN)
                                  </span>
                                )}
                                {!v.is_bundle_parent && v.bundle_parent_id && (
                                  <span className="ml-1.5 text-[9px] font-mono uppercase bg-zinc-100 text-zinc-600 px-1.5 py-0.5">
                                    Component
                                  </span>
                                )}
                              </div>
                              <div className="text-right">
                                <div>{formatCurrency(v.price)}</div>
                                <div
                                  className={
                                    v.stock_quantity > 0
                                      ? "text-green-600 font-mono text-[9px] font-bold"
                                      : "text-red-500 font-mono text-[9px] font-bold"
                                  }
                                >
                                  {v.stock_quantity} In Stock
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4 pt-4 border-t border-zinc-200">
                <h3 className="text-[11px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                  Financial & Payment Ledger
                </h3>

                <div className="bg-zinc-50 border border-zinc-200 p-4 space-y-3">
                  <div className="flex justify-between text-xs font-mono text-zinc-500">
                    <span>Shipping Route Surcharge</span>
                    <span>{formatCurrency(selectedOrder.shipping_cost)}</span>
                  </div>

                  <div className="flex justify-between text-xs font-mono text-zinc-700 font-semibold">
                    <span>Order Gross Amount</span>
                    <span>{formatCurrency(selectedOrderGrossAmount)}</span>
                  </div>

                  {/* Approved Promo Code Section (no 200 KSH employee limit) */}
                  <div className="pt-2 border-t border-zinc-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-600">
                        Approved Promo Code (No 200 Limit)
                      </span>
                    </div>

                    {selectedOrder.discount_code ? (
                      <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="font-mono">
                          <span className="font-bold text-emerald-900">
                            {selectedOrder.discount_code}
                          </span>
                          {selectedOrder.discount_percent ? (
                            <span className="text-emerald-700 ml-1.5">
                              ({selectedOrder.discount_percent}% off goods)
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={detailPromoLoading}
                            onClick={() => handleApplyDetailPromo(selectedOrder.discount_code!)}
                            className="text-[10px] font-mono font-bold uppercase underline text-emerald-800 hover:text-emerald-950 disabled:opacity-50"
                          >
                            {detailPromoLoading ? "..." : "Re-apply"}
                          </button>
                          <button
                            type="button"
                            disabled={detailPromoLoading}
                            onClick={handleRemoveDetailPromo}
                            className="text-[10px] font-mono font-bold uppercase underline text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="e.g. AYUB@40"
                          value={detailPromoInput}
                          onChange={(e) => {
                            setDetailPromoInput(e.target.value.toUpperCase())
                            setDetailPromoError(null)
                          }}
                          className="h-8 text-xs font-mono uppercase rounded-none border-zinc-300"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={detailPromoLoading}
                          onClick={() => handleApplyDetailPromo()}
                          className="h-8 px-3 rounded-none text-[10px] font-mono uppercase font-bold bg-zinc-900 text-white hover:bg-zinc-800 shrink-0"
                        >
                          {detailPromoLoading ? "..." : "Apply Code"}
                        </Button>
                      </div>
                    )}

                    {detailPromoError && (
                      <div className="text-[11px] font-mono text-red-600">{detailPromoError}</div>
                    )}
                    {detailPromoNotice && (
                      <div className="text-[11px] font-mono text-emerald-700">{detailPromoNotice}</div>
                    )}
                  </div>

                  {/* Manual Extra Discount (disabled when an approved promo code is active) */}
                  <div className="pt-2 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-mono uppercase text-zinc-600">
                      {selectedOrder.discount_code ? (
                        <span>Code Discount Applied</span>
                      ) : (
                        <>
                          Extra Discount{" "}
                          {isEmployee && <span className="text-orange-600">(Max 200)</span>}
                        </>
                      )}
                    </label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        max={isEmployee && !selectedOrder.discount_code ? 200 : undefined}
                        disabled={Boolean(selectedOrder.discount_code)}
                        value={extraDiscountInput}
                        onChange={(e) => {
                          let val = parseFloat(e.target.value)
                          if (isNaN(val)) {
                            setExtraDiscountInput(e.target.value)
                            return
                          }
                          if (isEmployee && val > 200) val = 200
                          setExtraDiscountInput(String(Math.max(0, val)))
                        }}
                        placeholder="0"
                        className="w-28 h-8 text-xs font-mono rounded-none bg-white border-zinc-300 text-right disabled:opacity-60"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingDiscount || Boolean(selectedOrder.discount_code)}
                        onClick={handleSaveExtraDiscount}
                        className="h-8 px-3 rounded-none text-[10px] font-mono uppercase font-bold bg-black text-white hover:bg-zinc-800 disabled:opacity-40"
                      >
                        {isSavingDiscount ? "..." : "Apply"}
                      </Button>
                    </div>
                  </div>

                  <div className="flex justify-between text-sm font-black text-zinc-900 pt-2 border-t border-zinc-200 uppercase">
                    <span>Net Ledger Amount</span>
                    <span className="font-mono">{formatCurrency(liveNetPayable)}</span>
                  </div>
                </div>

                <div className="border border-zinc-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">
                      Payments Received ({savedPaymentLogs.length})
                    </span>
                    {liveBalanceDue > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRecordPayment(liveBalanceDue)}
                        disabled={isSavingPayment}
                        className="text-[10px] font-mono font-bold uppercase underline text-green-700 hover:text-green-900"
                      >
                        Mark Full Paid ({formatCurrency(liveBalanceDue)})
                      </button>
                    )}
                  </div>

                  {savedPaymentLogs.length > 0 && (
                    <div className="divide-y divide-zinc-100 border border-zinc-100 bg-zinc-50/60">
                      {savedPaymentLogs.map((log) => (
                        <div key={log.id} className="px-3 py-2 flex items-center justify-between text-xs font-mono">
                          <div>
                            <span className="font-bold text-green-700">{formatCurrency(log.amount)}</span>
                            <span className="text-zinc-500 ml-2">on {formatPaymentDate(log.date)}</span>
                            {log.note && <span className="text-zinc-400 ml-2">({log.note})</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeletePaymentLog(log.id)}
                            className="text-zinc-400 hover:text-red-600 p-1"
                            title="Remove payment entry"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                    <div className="sm:col-span-4">
                      <Input
                        type="number"
                        min="1"
                        placeholder="Paid e.g. 2300"
                        value={paymentAmountInput}
                        onChange={(e) => setPaymentAmountInput(e.target.value)}
                        className="h-9 text-xs font-mono rounded-none border-zinc-200"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        type="date"
                        value={paymentDateInput}
                        onChange={(e) => setPaymentDateInput(e.target.value)}
                        className="w-full h-9 border border-zinc-200 bg-white px-2.5 text-xs font-mono text-zinc-800 rounded-none focus:outline-none focus:border-black"
                      />
                    </div>
                    <div className="sm:col-span-4 flex gap-1.5">
                      <Input
                        type="text"
                        placeholder="Ref / Note"
                        value={paymentNoteInput}
                        onChange={(e) => setPaymentNoteInput(e.target.value)}
                        className="h-9 text-xs font-mono rounded-none border-zinc-200"
                      />
                      <Button
                        type="button"
                        disabled={isSavingPayment}
                        onClick={() => handleRecordPayment()}
                        className="h-9 px-3 rounded-none bg-black hover:bg-zinc-800 text-white text-[10px] font-mono uppercase font-bold shrink-0"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-200 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono text-green-700 font-bold">
                      <span>Total Paid:</span>
                      <span>{formatCurrency(totalPaidAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center bg-black text-white px-3 py-2.5 font-mono">
                      <span className="text-xs font-bold uppercase tracking-wider">Balance Due:</span>
                      <span className="text-base font-black">{formatCurrency(liveBalanceDue)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Manual Direct Order Creation Drawer */}
      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent className="sm:max-w-xl w-full overflow-y-auto bg-white text-zinc-900 rounded-none border-l border-zinc-200 p-4 sm:p-8 [&_input]:bg-white [&_input]:text-zinc-900 [&_input]:placeholder:text-zinc-400">
          <form onSubmit={handleCreateManualOrder} className="space-y-6">
            <SheetHeader className="space-y-1 border-b border-zinc-100 pb-4">
              <SheetTitle className="text-xl sm:text-2xl font-black uppercase tracking-tight text-zinc-900">
                Generate Direct Order
              </SheetTitle>
            </SheetHeader>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                  Customer Identity
                </h3>
                {linkedCustomerEmail && (
                  <button
                    type="button"
                    onClick={handleClearLinkedCustomer}
                    className="text-[10px] font-mono uppercase text-zinc-500 hover:text-black flex items-center gap-1"
                  >
                    <X className="h-3 w-3" /> New Customer
                  </button>
                )}
              </div>

              {knownCustomers.length > 0 && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                  <Input
                    placeholder="Search existing customer by name, email, or phone..."
                    value={customerSearchQuery}
                    onChange={(e) => setCustomerSearchQuery(e.target.value)}
                    className="pl-9 rounded-none h-10 text-xs bg-zinc-50 border-zinc-200 font-mono"
                  />

                  {customerSearchQuery.trim() && (
                    <div className="max-h-48 overflow-y-auto border border-zinc-300 bg-white shadow-md z-20 absolute w-full top-[42px]">
                      {matchingCustomers.length === 0 ? (
                        <div className="px-3 py-2.5 text-xs font-mono text-zinc-400">
                          No existing customer found — fill details below to create new profile.
                        </div>
                      ) : (
                        matchingCustomers.map((c) => (
                          <div
                            key={c.email}
                            onClick={() => handleSelectExistingCustomer(c)}
                            className="px-3 py-2.5 text-xs cursor-pointer hover:bg-zinc-100 border-b border-zinc-100 last:border-0 flex items-center justify-between"
                          >
                            <div>
                              <div className="font-bold text-zinc-900">
                                {c.first_name} {c.last_name}
                              </div>
                              <div className="font-mono text-[10px] text-zinc-500">
                                {c.email} {c.phone ? `• ${c.phone}` : ""}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono bg-zinc-100 px-2 py-0.5 text-zinc-600">
                              {c.order_count} {c.order_count === 1 ? "order" : "orders"}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {linkedCustomerEmail && (
                <div className="bg-green-50 border border-green-200 px-3 py-2 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-green-800 font-mono text-[11px]">
                    <UserCheck className="h-3.5 w-3.5 shrink-0" />
                    Linked ({linkedCustomerEmail})
                  </span>
                  <button
                    type="button"
                    onClick={handleClearLinkedCustomer}
                    className="text-[10px] font-mono underline text-green-700 hover:text-green-950"
                  >
                    Unlink
                  </button>
                </div>
              )}

              {exactEmailMatch && (
                <div className="bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-amber-800 font-mono text-[11px]">
                    Existing profile found for {exactEmailMatch.first_name} {exactEmailMatch.last_name}.
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectExistingCustomer(exactEmailMatch)}
                    className="text-[10px] font-mono font-bold uppercase underline text-amber-900"
                  >
                    Auto-Fill
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <Input
                  placeholder="Email Address"
                  type="email"
                  required
                  value={newOrderEmail}
                  onChange={(e) => {
                    setNewOrderEmail(e.target.value)
                    if (linkedCustomerEmail && e.target.value.trim().toLowerCase() !== linkedCustomerEmail) {
                      setLinkedCustomerEmail(null)
                    }
                  }}
                  className="rounded-none h-10 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="First Name"
                    required
                    value={newOrderFirstName}
                    onChange={(e) => setNewOrderFirstName(e.target.value)}
                    className="rounded-none h-10 text-xs"
                  />
                  <Input
                    placeholder="Last Name"
                    required
                    value={newOrderLastName}
                    onChange={(e) => setNewOrderLastName(e.target.value)}
                    className="rounded-none h-10 text-xs"
                  />
                </div>
                <Input
                  placeholder="Phone"
                  type="tel"
                  required
                  value={newOrderPhone}
                  onChange={(e) => setNewOrderPhone(e.target.value)}
                  className="rounded-none h-10 text-xs"
                />
                <Input
                  placeholder="Address"
                  required
                  value={newOrderAddress}
                  onChange={(e) => setNewOrderAddress(e.target.value)}
                  className="rounded-none h-10 text-xs"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[10px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                  Cargo Manifest Build
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddingCustomItem(!isAddingCustomItem)}
                  className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 border border-black bg-zinc-900 text-white hover:bg-zinc-700 flex items-center gap-1"
                >
                  <PackagePlus className="h-3 w-3" />
                  {isAddingCustomItem ? "Close Custom Item" : "+ Custom / Sourcing Item"}
                </button>
              </div>

              {/* ON-THE-GO CUSTOM / SOURCING ITEM FORM */}
              {isAddingCustomItem && (
                <div className="bg-zinc-50 border border-zinc-300 p-3.5 space-y-2.5">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-600">
                    Custom / On-Demand Item (Bypasses Storefront Catalog)
                  </div>
                  <Input
                    placeholder="Item Name (e.g. Custom Compression Set - Navy)"
                    value={customItemName}
                    onChange={(e) => setCustomItemName(e.target.value)}
                    className="rounded-none h-9 text-xs border-zinc-300"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-6">
                      <Input
                        placeholder="Size / Note (e.g. XL • 5-Day Sourcing)"
                        value={customItemVariant}
                        onChange={(e) => setCustomItemVariant(e.target.value)}
                        className="rounded-none h-9 text-xs border-zinc-300"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        type="number"
                        min="0"
                        placeholder="Price (KES)"
                        value={customItemPrice}
                        onChange={(e) => setCustomItemPrice(e.target.value)}
                        className="rounded-none h-9 text-xs font-mono border-zinc-300"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={customItemQty}
                        onChange={(e) => setCustomItemQty(Math.max(1, parseInt(e.target.value) || 1))}
                        className="rounded-none h-9 text-xs font-mono border-zinc-300 text-center"
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleAddCustomItemToOrder}
                    className="w-full h-9 rounded-none bg-black hover:bg-zinc-800 text-white text-[10px] font-mono uppercase font-bold tracking-widest"
                  >
                    + Add Custom Item to Order
                  </Button>
                </div>
              )}

              {/* CATALOG SEARCH */}
              <div className="space-y-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <Input
                    placeholder="Or search existing catalog..."
                    value={variantSearchQuery}
                    onChange={(e) => setVariantSearchQuery(e.target.value)}
                    className="pl-9 rounded-none h-11 text-xs border-zinc-200"
                  />
                </div>
                {variantSearchQuery && (
                  <div className="max-h-40 overflow-y-auto border border-zinc-200 bg-white shadow-sm z-10 relative">
                    {allVariants
                      .filter((v) => {
                        const searchTerms = variantSearchQuery.toLowerCase().split(" ").filter(Boolean)
                        const searchableText = `${v.product_name} ${v.variant_name}`.toLowerCase()
                        return searchTerms.every((term) => searchableText.includes(term))
                      })
                      .map((v) => (
                        <div
                          key={v.id}
                          className={`px-3 py-2 text-xs border-b border-zinc-100 flex justify-between items-center ${
                            v.stock_quantity > 0
                              ? "cursor-pointer hover:bg-zinc-100"
                              : "opacity-50 cursor-not-allowed bg-zinc-50"
                          }`}
                          onClick={() => {
                            if (v.stock_quantity < 1) return

                            const exists = newOrderItems.find((i) => !i.isCustom && i.variantId === v.id)
                            const candidateItems = exists
                              ? newOrderItems.map((i) =>
                                  !i.isCustom && i.variantId === v.id ? { ...i, quantity: i.quantity + 1 } : i
                                )
                              : [
                                  ...newOrderItems,
                                  { uid: `cat-${v.id}`, isCustom: false, variantId: v.id, quantity: 1, discount: 0 },
                                ]

                            const stockError = checkComponentAvailability(candidateItems)
                            if (stockError) return alert(stockError)

                            setNewOrderItems(candidateItems)
                            setVariantSearchQuery("")
                          }}
                        >
                          <div>
                            <span className="font-bold uppercase">{v.product_name}</span>{" "}
                            <span className="text-zinc-500 font-mono text-[10px]">({v.variant_name})</span>
                            {v.is_bundle_parent && (
                              <span className="ml-1.5 text-[9px] font-mono uppercase bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5">
                                Bundle (MIN)
                              </span>
                            )}
                            {!v.is_bundle_parent && v.bundle_parent_id && (
                              <span className="ml-1.5 text-[9px] font-mono uppercase bg-zinc-100 text-zinc-600 px-1.5 py-0.5">
                                Component
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <div>{formatCurrency(v.price)}</div>
                            <div
                              className={
                                v.stock_quantity > 0
                                  ? "text-green-600 font-mono text-[9px] font-bold"
                                  : "text-red-500 font-mono text-[9px] font-bold"
                              }
                            >
                              {v.stock_quantity} In Stock
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {newOrderItems.length > 0 && (
                <div className="border border-zinc-100 divide-y divide-zinc-100 max-h-56 overflow-y-auto mt-2">
                  {newOrderItems.map((item) => {
                    const matchedVariant = item.isCustom
                      ? null
                      : allVariants.find((v) => v.id === item.variantId)
                    const itemTitle = item.isCustom ? item.customName : matchedVariant?.product_name
                    const itemSubtitle = item.isCustom ? item.customVariant : matchedVariant?.variant_name
                    const unitPrice = item.isCustom
                      ? Number(item.customPrice) || 0
                      : matchedVariant?.price || 0
                    const effectiveDiscount = appliedNewOrderPromo ? 0 : item.discount || 0
                    const lineTotal = unitPrice * item.quantity - effectiveDiscount

                    return (
                      <div key={item.uid} className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-zinc-50/50">
                        <div className="flex-1 pr-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-zinc-900 uppercase">{itemTitle}</span>
                            {item.isCustom && (
                              <span className="text-[9px] font-mono font-bold uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5">
                                Custom
                              </span>
                            )}
                          </div>
                          <div className="text-zinc-400 uppercase text-[10px] mt-0.5">{itemSubtitle}</div>
                          <div className="text-zinc-500 font-mono mt-1 text-[10px]">
                            Unit Price: {formatCurrency(unitPrice)}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
                          <div className="flex flex-col items-center">
                            <span className="text-[8px] uppercase text-zinc-400 mb-0.5">Qty</span>
                            <input
                              type="number"
                              min="1"
                              max={item.isCustom ? undefined : matchedVariant?.stock_quantity || 1}
                              className="w-12 text-center h-7 border border-zinc-200 font-mono text-xs"
                              value={item.quantity}
                              onChange={(e) => {
                                let val = Math.max(1, parseInt(e.target.value) || 1)
                                if (!item.isCustom) {
                                  const max = matchedVariant?.stock_quantity || 1
                                  if (val > max) val = max
                                }
                                const candidateItems = newOrderItems.map((i) =>
                                  i.uid === item.uid ? { ...i, quantity: val } : i
                                )
                                if (!item.isCustom && newOrderStatus !== "draft") {
                                  const stockError = checkComponentAvailability(candidateItems)
                                  if (stockError) {
                                    alert(stockError)
                                    return
                                  }
                                }
                                setNewOrderItems(candidateItems)
                              }}
                            />
                          </div>

                          <div className="flex flex-col items-center">
                            <span className="text-[8px] uppercase text-zinc-400 mb-0.5">
                              {appliedNewOrderPromo ? (
                                <span>Code Active</span>
                              ) : (
                                <>
                                  Discount{" "}
                                  {isEmployee && <span className="text-orange-500">(Max 200)</span>}
                                </>
                              )}
                            </span>
                            <input
                              type="number"
                              min="0"
                              max={isEmployee ? 200 : undefined}
                              disabled={Boolean(appliedNewOrderPromo)}
                              title={
                                appliedNewOrderPromo
                                  ? "Remove promo code to apply a manual item discount"
                                  : undefined
                              }
                              placeholder="0"
                              className="w-16 text-center h-7 border border-zinc-200 font-mono text-xs disabled:opacity-40"
                              value={effectiveDiscount === 0 ? "" : effectiveDiscount}
                              onChange={(e) => {
                                let val = parseFloat(e.target.value) || 0
                                if (isEmployee && val > 200) val = 200
                                setNewOrderItems((prev) =>
                                  prev.map((i) =>
                                    i.uid === item.uid ? { ...i, discount: Math.max(0, val) } : i
                                  )
                                )
                              }}
                            />
                          </div>

                          <div className="flex flex-col items-end min-w-[60px]">
                            <span className="text-[8px] uppercase text-zinc-400 mb-0.5">Total</span>
                            <span className="font-bold font-mono">{formatCurrency(lineTotal > 0 ? lineTotal : 0)}</span>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 shrink-0 ml-1"
                            onClick={() =>
                              setNewOrderItems((prev) => prev.filter((i) => i.uid !== item.uid))
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                  Logistics Cost Overrides
                </h3>
                {selectedShippingLabel && (
                  <span className="text-[10px] font-mono text-zinc-500">{selectedShippingLabel}</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-7 space-y-1 relative">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <Input
                      placeholder="Search saved route..."
                      value={shippingSearchQuery}
                      onChange={(e) => setShippingSearchQuery(e.target.value)}
                      className="pl-9 rounded-none h-11 text-xs border-zinc-200"
                    />
                  </div>
                  {shippingSearchQuery && (
                    <div className="max-h-40 overflow-y-auto border border-zinc-200 bg-white shadow-sm z-10 absolute w-full top-[44px]">
                      <div
                        className="px-3 py-2 text-xs cursor-pointer hover:bg-zinc-100 border-b border-zinc-100 text-red-600 font-mono font-bold"
                        onClick={() => {
                          setNewOrderShippingCost(0)
                          setSelectedShippingLabel("")
                          setShippingSearchQuery("")
                        }}
                      >
                        Clear / No Surcharge (KSH 0)
                      </div>
                      {shippingRates
                        .filter((r) => r.name.toLowerCase().includes(shippingSearchQuery.toLowerCase()))
                        .map((rate) => (
                          <div
                            key={rate.id}
                            className="px-3 py-2 text-xs cursor-pointer hover:bg-zinc-100 border-b border-zinc-100 last:border-0"
                            onClick={() => {
                              setNewOrderShippingCost(rate.price)
                              setSelectedShippingLabel(rate.name)
                              setShippingSearchQuery("")
                            }}
                          >
                            <span className="font-bold">{rate.name}</span> — {formatCurrency(rate.price)}
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <Input
                    type="number"
                    min="0"
                    placeholder="Custom Shipping (KES)"
                    value={newOrderShippingCost === 0 ? "" : newOrderShippingCost}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0)
                      setNewOrderShippingCost(val)
                      setSelectedShippingLabel(val > 0 ? "Custom Shipping Fee" : "")
                    }}
                    className="rounded-none h-11 text-xs font-mono border-zinc-200"
                  />
                </div>
              </div>
            </div>

            {/* Approved Promo / Influencer Code */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-mono font-bold tracking-widest uppercase text-zinc-400">
                  Promo / Influencer Code (Optional)
                </h3>
                <span className="text-[9px] font-mono text-zinc-400 uppercase">
                  Approved codes bypass 200 KSH cap
                </span>
              </div>

              {appliedNewOrderPromo ? (
                <div
                  className={`px-3 py-2.5 border flex items-center justify-between gap-2 text-xs ${
                    newOrderPromoMeetsMin
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  <div className="font-mono">
                    <span className="font-bold">{appliedNewOrderPromo.code}</span>{" "}
                    <span>({appliedNewOrderPromo.percent}% off goods)</span>
                    {newOrderPromoMeetsMin ? (
                      <div className="text-[10px] text-emerald-700 mt-0.5">
                        Approved — saves {formatCurrency(newOrderPromoDiscount)} on goods (shipping excluded).
                      </div>
                    ) : (
                      <div className="text-[10px] text-amber-700 mt-0.5">
                        Needs at least {formatCurrency(appliedNewOrderPromo.minOrderKes)} in goods.
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleClearNewOrderPromo}
                    className="text-[10px] font-mono font-bold uppercase underline shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. AYUB@40 or BRIAN@20"
                    value={newOrderPromoInput}
                    onChange={(e) => {
                      setNewOrderPromoInput(e.target.value.toUpperCase())
                      setNewOrderPromoError(null)
                    }}
                    className="rounded-none h-10 text-xs font-mono uppercase border-zinc-200"
                  />
                  <Button
                    type="button"
                    disabled={newOrderPromoLoading}
                    onClick={handlePreviewNewOrderPromo}
                    className="h-10 px-4 rounded-none bg-zinc-900 hover:bg-zinc-800 text-white text-[10px] font-mono uppercase font-bold shrink-0"
                  >
                    {newOrderPromoLoading ? "..." : "Apply"}
                  </Button>
                </div>
              )}

              {newOrderPromoError && (
                <div className="text-[11px] font-mono text-red-600">{newOrderPromoError}</div>
              )}
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-2">
              <div className="flex justify-between text-xs text-zinc-500 font-mono">
                <span>Total Goods Value:</span>
                <span>{formatCurrency(newOrderGoodsDisplay)}</span>
              </div>
              {appliedNewOrderPromo && newOrderPromoDiscount > 0 && (
                <div className="flex justify-between text-xs text-emerald-700 font-mono font-bold">
                  <span>
                    Promo ({appliedNewOrderPromo.code} - {appliedNewOrderPromo.percent}%):
                  </span>
                  <span>-{formatCurrency(newOrderPromoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-zinc-500 font-mono">
                <span>Shipping Surcharge:</span>
                <span>{formatCurrency(newOrderShippingCost)}</span>
              </div>
              <div className="flex justify-between text-base font-black text-black pt-2 border-t border-zinc-200">
                <span className="uppercase">Final Receipt:</span>
                <span>{formatCurrency(newOrderFinalTotal)}</span>
              </div>
            </div>

            <div className="pt-2">
              <label className="text-[10px] font-mono font-bold tracking-widest uppercase text-zinc-400 block mb-2">
                Order Execution Protocol
              </label>
              <select
                className="w-full h-11 border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold font-mono focus:outline-none rounded-none text-zinc-700"
                value={newOrderStatus}
                onChange={(e) => setNewOrderStatus(e.target.value)}
              >
                <option value="reserved" className="bg-white text-zinc-900">Reserve Order (DEDUCT CATALOG STOCK NOW)</option>
                <option value="pending" className="bg-white text-zinc-900">Pending (Sourcing / Awaiting Arrival)</option>
                <option value="draft" className="bg-white text-zinc-900">Save as Draft (DO NOT DEDUCT STOCK)</option>
              </select>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-12 text-xs font-bold uppercase rounded-none tracking-widest bg-white text-zinc-900"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-12 text-xs font-bold uppercase rounded-none tracking-widest bg-black text-white hover:bg-zinc-800"
              >
                Execute Order
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}