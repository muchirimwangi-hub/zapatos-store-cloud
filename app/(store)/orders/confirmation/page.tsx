"use client"

import { Suspense, useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Clock,
  Mail,
  Package,
  RefreshCw,
} from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"

type VerifyState =
  | "verifying"
  | "confirmed"
  | "pending"
  | "failed"
  | "cancelled"
  | "missing"

function ConfirmationContent() {
  const searchParams = useSearchParams()
  const trackingId = (
    searchParams.get("OrderTrackingId") ||
    searchParams.get("orderTrackingId") ||
    searchParams.get("transaction_id") ||
    ""
  ).trim()

  const initialOrderRef = (
    searchParams.get("OrderMerchantReference") ||
    searchParams.get("orderMerchantReference") ||
    searchParams.get("tx_ref") ||
    searchParams.get("order") ||
    ""
  ).trim()

  const paymentStatus = (searchParams.get("status") || "").toLowerCase()
  const isCancelled = paymentStatus === "cancelled" && !trackingId

  const [orderRef, setOrderRef] = useState(initialOrderRef)
  const [verifyState, setVerifyState] = useState<VerifyState>(() => {
    if (trackingId) return "verifying"
    if (isCancelled) return "cancelled"
    if (initialOrderRef) return "confirmed"
    return "missing"
  })
  const [verifyMessage, setVerifyMessage] = useState<string | null>(
    isCancelled ? "Payment was cancelled." : null
  )
  const [isRechecking, setIsRechecking] = useState(false)

  const runVerification = useCallback(
    async (isCancelledCheck?: () => boolean) => {
      if (!trackingId) return

      setIsRechecking(true)
      try {
        const res = await fetch("/api/pesapal/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderTrackingId: trackingId,
            orderMerchantReference: initialOrderRef || undefined,
          }),
        })
        const data = await res.json().catch(() => ({}))

        if (isCancelledCheck?.()) return

        if (res.ok && data?.paid) {
          if (data.orderNumber) {
            setOrderRef(String(data.orderNumber))
          }
          setVerifyState("confirmed")
          setVerifyMessage(null)
        } else if (data?.state === "PENDING") {
          setVerifyState("pending")
          setVerifyMessage(
            data.message ||
              "Payment confirmation is still pending from Pesapal. Please check again in a moment."
          )
        } else {
          setVerifyState("failed")
          setVerifyMessage(
            data?.message ||
              data?.error ||
              "We could not verify your payment. Please contact support if you were charged."
          )
        }
      } catch {
        if (isCancelledCheck?.()) return
        setVerifyState("failed")
        setVerifyMessage("Failed to verify payment. Please contact support.")
      } finally {
        if (!isCancelledCheck?.()) {
          setIsRechecking(false)
        }
      }
    },
    [trackingId, initialOrderRef]
  )

  useEffect(() => {
    if (!trackingId) return

    let cancelled = false
    runVerification(() => cancelled)

    return () => {
      cancelled = true
    }
  }, [trackingId, runVerification])

  if (verifyState === "verifying") {
    return (
      <div className="w-full bg-white dark:bg-[#08080A] min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-zinc-200 dark:border-zinc-800 border-t-zinc-950 dark:border-t-white rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
            Verifying your payment...
          </p>
        </div>
      </div>
    )
  }

  if (verifyState === "pending") {
    return (
      <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 min-h-screen flex items-center justify-center px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-xl border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-14 md:px-10 text-center"
        >
          <div className="inline-flex items-center justify-center h-14 w-14 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 mb-6">
            <Clock className="h-6 w-6 text-zinc-950 dark:text-white stroke-[1.6]" />
          </div>
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
            Awaiting Confirmation
          </p>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.16em] text-zinc-950 dark:text-white mt-2">
            Payment Pending
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-4 leading-relaxed max-w-md mx-auto">
            {verifyMessage}
          </p>

          {orderRef && (
            <div className="mt-6 border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#08080A] px-5 py-4">
              <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
                Reference
              </p>
              <p className="text-sm font-mono font-bold tracking-[0.15em] text-zinc-950 dark:text-white mt-1.5 break-all">
                {orderRef}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Button
              type="button"
              size="lg"
              onClick={() => runVerification()}
              disabled={isRechecking}
              className="h-12 px-7 rounded-none bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <RefreshCw
                className={`mr-2 h-3.5 w-3.5 stroke-[1.8] ${
                  isRechecking ? "animate-spin" : ""
                }`}
              />
              {isRechecking ? "Checking..." : "Check Status Again"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-12 px-7 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-950 dark:text-white hover:border-zinc-950 dark:hover:border-white hover:bg-transparent text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <Link href="/contact">Contact Support</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    )
  }

  if (verifyState === "missing") {
    return (
      <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 min-h-screen flex items-center justify-center px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-xl border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-14 md:px-10 text-center"
        >
          <div className="inline-flex items-center justify-center h-14 w-14 border border-zinc-200 dark:border-zinc-800 mb-6">
            <Package className="h-6 w-6 text-zinc-950 dark:text-white stroke-[1.4]" />
          </div>
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
            No Reference Found
          </p>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.16em] text-zinc-950 dark:text-white mt-2">
            No Order Selected
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-4 leading-relaxed max-w-md mx-auto">
            We couldn&apos;t find an order reference in this link. Check your
            confirmation email or view your account orders below.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Button
              size="lg"
              asChild
              className="h-12 px-7 rounded-none bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <Link href="/orders">My Orders</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-12 px-7 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-950 dark:text-white hover:border-zinc-950 dark:hover:border-white hover:bg-transparent text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <Link href="/shop">Continue Shopping</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    )
  }

  if (verifyState === "failed" || verifyState === "cancelled") {
    const cancelledView = verifyState === "cancelled"
    return (
      <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 min-h-screen flex items-center justify-center px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-xl border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-14 md:px-10 text-center"
        >
          <div className="inline-flex items-center justify-center h-14 w-14 border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 mb-6">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400 stroke-[1.6]" />
          </div>
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
            {cancelledView ? "Checkout Incomplete" : "Verification Error"}
          </p>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.16em] text-zinc-950 dark:text-white mt-2">
            {cancelledView ? "Payment Cancelled" : "Verification Failed"}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-4 leading-relaxed max-w-md mx-auto">
            {verifyMessage ||
              "We could not verify your payment. Please contact support if you were charged."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Button
              size="lg"
              asChild
              className="h-12 px-7 rounded-none bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <Link href="/contact">Contact Support</Link>
            </Button>
            {trackingId ? (
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => runVerification()}
                disabled={isRechecking}
                className="h-12 px-7 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-950 dark:text-white hover:border-zinc-950 dark:hover:border-white hover:bg-transparent text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
              >
                {isRechecking ? "Checking..." : "Try Again"}
              </Button>
            ) : (
              <Button
                size="lg"
                variant="outline"
                asChild
                className="h-12 px-7 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-950 dark:text-white hover:border-zinc-950 dark:hover:border-white hover:bg-transparent text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
              >
                <Link href="/">Return Home</Link>
              </Button>
            )}
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 min-h-screen flex items-center justify-center px-6 pt-20 pb-24">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-2xl"
      >
        <div className="border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-12 md:px-10 text-center">
          {/* Success Icon */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="inline-flex items-center justify-center h-14 w-14 border border-zinc-950 dark:border-white bg-zinc-950 dark:bg-white mb-6"
          >
            <CheckCircle className="h-6 w-6 text-white dark:text-zinc-950 stroke-[1.8]" />
          </motion.div>

          {/* Heading */}
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
            Order Received
          </p>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.18em] text-zinc-950 dark:text-white mt-2">
            Order Confirmed
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 max-w-md mx-auto leading-relaxed">
            Thank you for your purchase. Your order has been received and is
            being processed.
          </p>

          {/* Order Number */}
          <div className="mt-8 border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#08080A] px-5 py-6">
            <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
              Order Number
            </p>
            <p className="text-lg md:text-xl font-mono font-bold tracking-[0.15em] text-zinc-950 dark:text-white mt-2 break-all">
              {orderRef}
            </p>
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 text-left">
            <div className="border border-zinc-100 dark:border-zinc-900 p-5">
              <Mail className="h-4 w-4 text-zinc-950 dark:text-white stroke-[1.6] mb-3" />
              <h2 className="text-[11px] font-black uppercase tracking-[0.18em] text-zinc-950 dark:text-white">
                Confirmation Email
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                A confirmation email has been sent to your email address with
                order details.
              </p>
            </div>

            <div className="border border-zinc-100 dark:border-zinc-900 p-5">
              <Package className="h-4 w-4 text-zinc-950 dark:text-white stroke-[1.6] mb-3" />
              <h2 className="text-[11px] font-black uppercase tracking-[0.18em] text-zinc-950 dark:text-white">
                Shipping
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                Your order will be shipped within 2–3 business days. Track your
                package via email.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Button
              size="lg"
              asChild
              className="h-12 px-7 rounded-none bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <Link href="/shop">
                Continue Shopping
                <ArrowRight className="ml-2 h-3.5 w-3.5 stroke-[1.8]" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-12 px-7 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent text-zinc-950 dark:text-white hover:border-zinc-950 dark:hover:border-white hover:bg-transparent text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
            >
              <Link href="/orders">My Orders</Link>
            </Button>
          </div>
        </div>

        {/* Support */}
        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400 dark:text-zinc-500 text-center mt-6">
          Questions about your order?{" "}
          <Link
            href="/contact"
            className="text-zinc-950 dark:text-white underline underline-offset-4 hover:opacity-75 transition-opacity"
          >
            Contact us
          </Link>
        </p>
      </motion.div>
    </div>
  )
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full bg-white dark:bg-[#08080A] min-h-screen flex items-center justify-center px-6">
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500">
            Loading confirmation...
          </p>
        </div>
      }
    >
      <ConfirmationContent />
    </Suspense>
  )
}