"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/store/cart-store";

type VerifyViewState =
  | "verifying"
  | "confirmed"
  | "pending"
  | "failed"
  | "error";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useCartStore();

  const orderTrackingId =
    searchParams.get("OrderTrackingId") || searchParams.get("orderTrackingId");
  const orderMerchantReference =
    searchParams.get("OrderMerchantReference") ||
    searchParams.get("orderMerchantReference");
  const intaSendRef = searchParams.get("ref");
  const gateway = searchParams.get("gateway");

  const [viewState, setViewState] = useState<VerifyViewState>(
    orderTrackingId ? "verifying" : "confirmed"
  );
  const [orderRef, setOrderRef] = useState<string | null>(
    orderMerchantReference || intaSendRef || null
  );
  const [statusMessage, setStatusMessage] = useState<string>("");
  const verifiedOnceRef = useRef(false);

  const verifyPesapal = useCallback(async () => {
    if (!orderTrackingId) return;
    setViewState("verifying");

    const checkoutSessionId =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("zc_checkout_session")
        : null;

    try {
      const res = await fetch("/api/pesapal/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderTrackingId,
          orderMerchantReference,
          checkoutSessionId,
        }),
      });

      const data = await res.json();

      if (data.paid) {
        clearCart();
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem("zc_checkout_session");
        }
        setOrderRef(data.orderNumber || orderMerchantReference || orderTrackingId);
        setViewState("confirmed");
        return;
      }

      if (data.state === "PENDING") {
        setStatusMessage(
          data.message ||
            "Your Pesapal payment is still being confirmed. Wait a moment and re-check."
        );
        setViewState("pending");
        return;
      }

      setStatusMessage(
        data.message ||
          "Payment was cancelled or failed. Your bag has been kept intact."
      );
      setViewState("failed");
    } catch {
      setStatusMessage(
        "Could not confirm payment status right now. Please retry below."
      );
      setViewState("error");
    }
  }, [orderTrackingId, orderMerchantReference, clearCart]);

  useEffect(() => {
    if (!orderTrackingId) return;
    if (verifiedOnceRef.current) return;
    verifiedOnceRef.current = true;
    verifyPesapal();
  }, [orderTrackingId, verifyPesapal]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#08080A] text-zinc-900 dark:text-zinc-100 pt-32 pb-24 px-6 flex items-center justify-center">
      <div className="max-w-lg w-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0C0C10] p-10 text-center space-y-6">
        {viewState === "verifying" && (
          <>
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-zinc-900 dark:text-white" />
            <h1 className="text-2xl font-black uppercase tracking-tighter">
              Verifying Payment
            </h1>
            <p className="text-sm text-zinc-500 font-light">
              Confirming your transaction directly with Pesapal. Do not close
              this tab.
            </p>
          </>
        )}

        {viewState === "confirmed" && (
          <>
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600" />
            <h1 className="text-3xl font-black uppercase tracking-tighter">
              Order Confirmed
            </h1>
            <p className="text-sm text-zinc-500 font-light leading-relaxed">
              Payment received. Our Nakuru team is preparing your dispatch
              {gateway === "intasend" ? " now." : " and will send confirmation details shortly."}
            </p>
            {orderRef && (
              <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#08080A] py-3 px-4">
                <span className="block text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                  Reference
                </span>
                <span className="text-sm font-mono font-bold">{orderRef}</span>
              </div>
            )}
            <Button
              asChild
              className="w-full h-12 rounded-none uppercase tracking-widest text-xs font-black"
            >
              <Link href="/shop" className="flex items-center justify-center gap-2">
                Continue Shopping <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </>
        )}

        {viewState === "pending" && (
          <>
            <Clock className="w-12 h-12 mx-auto text-amber-500" />
            <h1 className="text-2xl font-black uppercase tracking-tighter">
              Payment Pending
            </h1>
            <p className="text-sm text-zinc-500 font-light">{statusMessage}</p>
            <div className="space-y-2 pt-2">
              <Button
                onClick={verifyPesapal}
                className="w-full h-12 rounded-none uppercase tracking-widest text-xs font-black"
              >
                Re-Check Payment Status
              </Button>
              <Button
                asChild
                variant="outline"
                className="w-full h-11 rounded-none uppercase tracking-widest text-xs font-bold"
              >
                <Link href="/shop">Return to Store</Link>
              </Button>
            </div>
          </>
        )}

        {(viewState === "failed" || viewState === "error") && (
          <>
            <XCircle className="w-12 h-12 mx-auto text-red-600" />
            <h1 className="text-2xl font-black uppercase tracking-tighter">
              {viewState === "failed" ? "Payment Not Completed" : "Verification Error"}
            </h1>
            <p className="text-sm text-zinc-500 font-light">{statusMessage}</p>
            <div className="space-y-2 pt-2">
              <Button
                asChild
                className="w-full h-12 rounded-none uppercase tracking-widest text-xs font-black"
              >
                <Link href="/checkout">Return to Checkout</Link>
              </Button>
              {viewState === "error" && (
                <Button
                  onClick={verifyPesapal}
                  variant="outline"
                  className="w-full h-11 rounded-none uppercase tracking-widest text-xs font-bold"
                >
                  Retry Verification
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white dark:bg-[#08080A] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}