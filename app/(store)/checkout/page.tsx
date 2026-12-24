"use client";

import { useState, useEffect, useRef } from "react";
import { useCartStore } from "@/lib/store/cart-store";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, Tag, AlertTriangle, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Script from "next/script";
import { createClient } from "@/lib/supabase/client";
import { calculateHolidayDiscount } from "@/lib/holiday-promo";

interface ServerQuote {
  ok: boolean;
  subtotal?: number;
  discountAmount?: number;
  discountedSubtotal?: number;
  promoLabel?: string;
  promoActive?: boolean;
  discountSource?: "none" | "holiday" | "code";
  discountCode?: string | null;
  discountPercent?: number;
  shippingCost?: number;
  shippingRateName?: string;
  finalTotal?: number;
  cartSynced?: boolean;
  error?: string;
  code?: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getTotal, clearCart } = useCartStore();
  const [isMounted, setIsMounted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [intaSendLoaded, setIntaSendLoaded] = useState(false);
  const [previewPromo, setPreviewPromo] = useState<
    "christmas" | "newyear" | null
  >(null);

  // HEADLESS SHIPPING DATA STATE
  const [shippingRates, setShippingRates] = useState<any[]>([]);
  const [loadingRates, setLoadingRates] = useState(true);

  // LOGISTICS FORM STATE
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [shippingId, setShippingId] = useState("");
  const [sessionId, setSessionId] = useState<string>("");

  // SINGLE PROMO CODE STATE (never stacks with another code or holiday sale)
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscountCode, setAppliedDiscountCode] = useState("");
  const [isCheckingDiscount, setIsCheckingDiscount] = useState(false);
  const [discountFeedback, setDiscountFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // SERVER QUOTE & STOCK VALIDATION STATE
  const [serverQuote, setServerQuote] = useState<ServerQuote | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // LOCAL DISPLAY FALLBACK (overridden immediately once serverQuote arrives)
  const localSubtotal = Number(getTotal()) || 0;
  const localPromo = calculateHolidayDiscount(
    localSubtotal,
    new Date(),
    previewPromo
  );

  const selectedShipping = shippingRates.find(
    (r: any) => String(r.id) === String(shippingId)
  );

  const totalCartWeight = items.reduce((total: number, item: any) => {
    const rawWeight =
      item.weight_kg ?? item.variant?.weight_kg ?? item.product?.weight_kg;
    const weight = Number.isNaN(Number(rawWeight)) ? 0 : Number(rawWeight);
    const qty = Number.isNaN(Number(item.quantity)) ? 1 : Number(item.quantity);
    return total + weight * qty;
  }, 0);

  let localShippingCost = 0;
  if (selectedShipping) {
    const base = Number(selectedShipping.price);
    localShippingCost = Number.isNaN(base) ? 0 : base;
    const limit = Number(selectedShipping.base_weight_limit);
    const overage = Number(selectedShipping.overage_price_per_kg);
    if (limit > 0 && overage > 0 && totalCartWeight > limit) {
      localShippingCost += Math.ceil(totalCartWeight - limit) * overage;
    }
  }

  const displaySubtotal = serverQuote?.ok
    ? Number(serverQuote.subtotal ?? localSubtotal)
    : localSubtotal;
  const displayDiscountSource = serverQuote?.ok
    ? serverQuote.discountSource || (serverQuote.promoActive ? "holiday" : "none")
    : localPromo.promo.isActive
    ? "holiday"
    : "none";
  const displayDiscountActive = serverQuote?.ok
    ? Boolean(serverQuote.promoActive)
    : localPromo.promo.isActive;
  const displayDiscountLabel = serverQuote?.ok
    ? serverQuote.promoLabel || localPromo.promo.label
    : localPromo.promo.label;
  const displayDiscountAmount = serverQuote?.ok
    ? Number(serverQuote.discountAmount ?? 0)
    : localPromo.discountAmount;
  const displayShippingCost = serverQuote?.ok
    ? Number(serverQuote.shippingCost ?? localShippingCost)
    : localShippingCost;
  const finalTotal = serverQuote?.ok
    ? Number(
        serverQuote.finalTotal ??
          localPromo.discountedSubtotal + localShippingCost
      )
    : localPromo.discountedSubtotal + localShippingCost;

  const displayBadgeText =
    displayDiscountSource === "code"
      ? `${displayDiscountLabel} // CODE APPLIED`
      : localPromo.promo.shortBadge || `${displayDiscountLabel} // AUTO-APPLIED`;

  // STATE REF FOR INTASEND CALLBACKS
  const stateRef = useRef({ clearCart, router, sessionId });
  useEffect(() => {
    stateRef.current = { clearCart, router, sessionId };
  }, [clearCart, router, sessionId]);

  const capiFiredRef = useRef(false);

  useEffect(() => {
    setIsMounted(true);
    if (
      typeof window !== "undefined" &&
      process.env.NODE_ENV !== "production"
    ) {
      const q = new URLSearchParams(window.location.search).get("holiday");
      if (q === "christmas" || q === "newyear") {
        setPreviewPromo(q);
      }
    }
  }, []);

  // FETCH HEADLESS RATES FROM SUPABASE
  useEffect(() => {
    async function fetchRates() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("shipping_rates")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) {
        console.error("Error pulling dynamic logistics configuration:", error);
      } else if (data) {
        setShippingRates(data);
      }
      setLoadingRates(false);
    }
    fetchRates();
  }, []);

  // FALLBACK CHECKER: Poll window to detect IntaSend SDK load
  useEffect(() => {
    const checkScript = setInterval(() => {
      if (typeof window !== "undefined" && (window as any).IntaSend) {
        setIntaSendLoaded(true);
        clearInterval(checkScript);
      }
    }, 500);
    return () => clearInterval(checkScript);
  }, []);

  // ASSIGN UNIQUE TRACKING ID TO THIS CHECKOUT SESSION
  useEffect(() => {
    if (typeof window !== "undefined") {
      let sid = window.sessionStorage.getItem("zc_checkout_session");
      if (!sid) {
        sid =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `zc_${Math.random().toString(36).substring(2, 15)}_${Date.now()}`;
        window.sessionStorage.setItem("zc_checkout_session", sid);
      }
      setSessionId(sid);
    }
  }, []);

  // APPLY / REMOVE SINGLE DISCOUNT CODE (goods subtotal only)
  const handleApplyDiscount = async () => {
    const rawCode = discountInput.trim().toUpperCase();
    if (!rawCode) {
      setDiscountFeedback({ type: "error", message: "Enter a discount code first." });
      return;
    }

    setIsCheckingDiscount(true);
    setDiscountFeedback(null);

    try {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: rawCode,
          subtotal: displaySubtotal,
          previewOverride: previewPromo,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.valid) {
        setDiscountFeedback({
          type: "error",
          message: data.error || "Invalid discount code.",
        });
        return;
      }

      setAppliedDiscountCode(data.code);
      setDiscountInput(data.code);
      setDiscountFeedback({
        type: "success",
        message: data.replacesHolidayPromo
          ? `${data.code} applied (${data.percent}% off goods — replaces holiday offer).`
          : `${data.code} applied (${data.percent}% off goods subtotal).`,
      });
    } catch {
      setDiscountFeedback({
        type: "error",
        message: "Could not verify code right now. Please try again.",
      });
    } finally {
      setIsCheckingDiscount(false);
    }
  };

  const handleRemoveDiscount = () => {
    setAppliedDiscountCode("");
    setDiscountInput("");
    setDiscountFeedback(null);
  };

  // AUTHORITATIVE SERVER VALIDATION + ABANDONED CART SYNC (DEBOUNCED)
  useEffect(() => {
    if (!sessionId || items.length === 0) return;

    const controller = new AbortController();
    setIsValidating(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/checkout/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            items,
            shippingId: shippingId || null,
            discountCode: appliedDiscountCode || null,
            previewPromo,
            syncCart: true,
            sessionId,
            email,
            phone,
            firstName,
            lastName,
            address,
          }),
        });

        const data: ServerQuote = await res.json();
        setServerQuote(data);
        setCheckoutError(data.ok ? null : data.error || "Invalid checkout state.");

        if (!data.ok && data.code === "INVALID_DISCOUNT") {
          setDiscountFeedback({
            type: "error",
            message: data.error || "Applied code is no longer valid.",
          });
        }

        if (data.ok && !capiFiredRef.current && (email || phone)) {
          capiFiredRef.current = true;
          fetch("/api/meta-capi", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderReference: sessionId,
              email,
              phone,
              totalAmount: data.finalTotal ?? finalTotal,
              eventName: "InitiateCheckout",
            }),
          }).catch(() => {});
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          setServerQuote({
            ok: false,
            error: "Could not verify stock and pricing. Please refresh.",
          });
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsValidating(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sessionId,
    items,
    shippingId,
    appliedDiscountCode,
    email,
    phone,
    firstName,
    lastName,
    address,
    previewPromo,
  ]);

  // INIT INTASEND ONCE SDK LOADS
  // Order creation & decrement_stock happen strictly server-side in /api/intasend/webhook
  useEffect(() => {
    if (
      intaSendLoaded &&
      typeof window !== "undefined" &&
      (window as any).IntaSend
    ) {
      const pubKey = process.env.NEXT_PUBLIC_INTASEND_PUB_KEY;
      if (!pubKey) {
        console.error("IntaSend Public Key is missing from environment.");
        return;
      }

      try {
        const intasend = new (window as any).IntaSend({
          publicAPIKey: pubKey,
          live: true,
        });

        intasend.on("COMPLETE", (results: any) => {
          const {
            clearCart: currentClear,
            router: currentRouter,
            sessionId: currentSid,
          } = stateRef.current;

          const invoiceRef =
            results?.invoice?.invoice_id || results?.invoice_id || currentSid;

          currentClear();
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem("zc_checkout_session");
          }

          currentRouter.push(
            `/checkout/success?gateway=intasend&ref=${encodeURIComponent(
              String(invoiceRef || "")
            )}`
          );
        });

        intasend.on("FAILED", async (results: any) => {
          console.error("Payment Failed:", results);
          alert("Transaction failed or was cancelled. Please try again.");

          const sid = window.sessionStorage.getItem("zc_checkout_session");
          if (sid) {
            const supabase = createClient();
            await supabase
              .from("abandoned_carts")
              .update({ status: "payment_failed" })
              .eq("session_id", sid)
              .eq("status", "abandoned");
          }
        });
      } catch (error) {
        console.error("IntaSend Initialization Error:", error);
      }
    }
  }, [intaSendLoaded]);

  // PESAPAL CHECKOUT
  // Stock deduction & cart clearing happen ONLY after Pesapal verifies COMPLETED
  const handlePesapalCheckout = async (e: React.MouseEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setCheckoutError(null);

    try {
      const res = await fetch("/api/pesapal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          shippingId,
          email,
          phone,
          first_name: firstName,
          last_name: lastName,
          address,
          discountCode: appliedDiscountCode || null,
          previewPromo,
        }),
      });

      const data = await res.json();

      if (res.ok && data.redirect_url) {
        window.location.href = data.redirect_url;
      } else {
        setCheckoutError(
          data?.error || "Pesapal Gateway Error. Please try again."
        );
      }
    } catch (err) {
      console.error(err);
      setCheckoutError("Something went wrong connecting to Pesapal.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isMounted) return null;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#08080A] pt-32 px-6 flex flex-col items-center text-center">
        <h1 className="text-4xl font-black uppercase tracking-tighter mb-4">
          Your Bag is Empty
        </h1>
        <p className="text-sm text-zinc-500 mb-8 max-w-md font-light">
          You have not added any apparel to your logistics queue.
        </p>
        <Button
          asChild
          className="h-12 px-8 rounded-none uppercase tracking-widest text-xs font-bold"
        >
          <Link href="/shop">Return to Catalog</Link>
        </Button>
      </div>
    );
  }

  const isFormValid = Boolean(
    email &&
      phone &&
      firstName &&
      lastName &&
      address &&
      shippingId &&
      !loadingRates &&
      sessionId
  );

  const isReadyToPay = Boolean(
    isFormValid &&
      !isProcessing &&
      !isValidating &&
      !isCheckingDiscount &&
      serverQuote?.ok &&
      serverQuote?.cartSynced !== false
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#08080A] text-zinc-900 dark:text-zinc-100 transition-colors duration-500 pt-24 pb-24">
      <Script
        src="https://unpkg.com/intasend-inlinejs-sdk@3.0.4/build/intasend-inline.js"
        strategy="afterInteractive"
        onReady={() => setIntaSendLoaded(true)}
      />

      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-16">
        {/* LEFT COLUMN: LOGISTICS FORM */}
        <div className="lg:col-span-7 space-y-12">
          <div className="space-y-4 border-b border-zinc-100 dark:border-zinc-900 pb-8">
            <span className="text-[10px] font-mono text-zinc-400 tracking-widest uppercase">
              Step 01
            </span>
            <h2 className="text-2xl font-black uppercase tracking-tighter">
              Contact Protocol
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Email Address
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Phone (M-PESA Number)
                </label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XX..."
                  className="h-12 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <span className="text-[10px] font-mono text-zinc-400 tracking-widest uppercase">
              Step 02
            </span>
            <h2 className="text-2xl font-black uppercase tracking-tighter">
              Shipping Logistics
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  First Name
                </label>
                <Input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-12 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Last Name
                </label>
                <Input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-12 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Delivery Address (Building, Street)
                </label>
                <Input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-12 rounded-none border-zinc-200 dark:border-zinc-800 bg-transparent"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2 pt-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Destination Region
                </label>
                <select
                  className="w-full h-12 px-3 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#08080A] text-sm rounded-none focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
                  value={shippingId}
                  onChange={(e) => setShippingId(e.target.value)}
                  disabled={loadingRates}
                  required
                >
                  <option value="" disabled>
                    {loadingRates
                      ? "Syncing dynamic transit configurations..."
                      : "Select Delivery Destination..."}
                  </option>
                  {shippingRates.map((rate: any) => (
                    <option key={rate.id} value={rate.id}>
                      {rate.name} — Ksh {Number(rate.price).toLocaleString()} (
                      {rate.eta})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: CART SUMMARY & PAYMENT */}
        <div className="lg:col-span-5 relative">
          <div className="sticky top-32 bg-zinc-50 dark:bg-[#0C0C10] border border-zinc-100 dark:border-zinc-900 p-8 space-y-8">
            <h3 className="text-[10px] font-mono text-zinc-400 tracking-widest uppercase border-b border-zinc-200 dark:border-zinc-800 pb-4">
              Order Summary
            </h3>

            {displayDiscountActive && (
              <div className="flex items-center gap-2.5 bg-zinc-950 text-white border border-[#B8936D]/60 px-3.5 py-2.5">
                <Tag className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-100">
                  {displayBadgeText}
                </span>
              </div>
            )}

            <div className="space-y-6 max-h-[40vh] overflow-y-auto pr-2">
              {items.map((item: any) => {
                const variantData =
                  item.selectedOptions ||
                  item.attributes ||
                  item.variant ||
                  item.options;
                const unitPrice = Number(item.price ?? item.product?.price) || 0;
                return (
                  <div key={item.id} className="flex gap-4">
                    <div className="flex-1 flex flex-col justify-center">
                      <h4 className="text-xs font-black uppercase tracking-wider">
                        {item.product.name}
                      </h4>
                      {variantData && Object.keys(variantData).length > 0 && (
                        <p className="text-[10px] font-mono text-zinc-500 uppercase mt-1">
                          {Object.values(variantData).join(" / ")}
                        </p>
                      )}
                      <p className="text-[10px] font-mono text-zinc-500 mt-1">
                        QTY: {item.quantity}
                      </p>
                    </div>
                    <div className="text-sm font-bold flex items-center">
                      Ksh {(unitPrice * item.quantity).toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* PROMO / DISCOUNT CODE INPUT */}
            <div className="space-y-2 pt-6 border-t border-zinc-200 dark:border-zinc-800">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Promo Code (One Code Per Order — Goods Only)
              </label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyDiscount();
                    }
                  }}
                  placeholder="e.g. ZAPATOS@8"
                  disabled={Boolean(appliedDiscountCode) || isCheckingDiscount}
                  className="h-11 rounded-none border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#08080A] font-mono uppercase text-xs"
                />
                {appliedDiscountCode ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRemoveDiscount}
                    className="h-11 px-4 rounded-none border-zinc-300 dark:border-zinc-700 text-[10px] uppercase tracking-widest font-bold shrink-0"
                  >
                    <X className="w-3.5 h-3.5 mr-1" />
                    Remove
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleApplyDiscount}
                    disabled={isCheckingDiscount || !discountInput.trim()}
                    className="h-11 px-5 rounded-none bg-black dark:bg-white text-white dark:text-black text-[10px] uppercase tracking-widest font-bold shrink-0"
                  >
                    {isCheckingDiscount ? "Checking..." : "Apply"}
                  </Button>
                )}
              </div>
              {discountFeedback && (
                <p
                  className={`text-[11px] font-mono ${
                    discountFeedback.type === "success"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {discountFeedback.message}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-sm">
              <div className="flex justify-between text-zinc-500 font-light">
                <span>Subtotal</span>
                <span>Ksh {displaySubtotal.toLocaleString()}</span>
              </div>

              {displayDiscountActive && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>{displayDiscountLabel}</span>
                  <span>- Ksh {displayDiscountAmount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between text-zinc-500 font-light">
                <span>Shipping</span>
                <span>
                  {shippingId
                    ? `Ksh ${displayShippingCost.toLocaleString()}`
                    : "Pending"}
                </span>
              </div>

              <div className="flex justify-between items-baseline text-lg font-black pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <span className="uppercase">Final Total</span>
                <div className="text-right">
                  {displayDiscountActive && (
                    <span className="block text-xs font-mono font-normal line-through text-zinc-400">
                      Ksh{" "}
                      {(displaySubtotal + displayShippingCost).toLocaleString()}
                    </span>
                  )}
                  <span>Ksh {finalTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {checkoutError && (
              <div className="flex items-start gap-2.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-3.5 py-3 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{checkoutError}</span>
              </div>
            )}

            <div className="pt-4 space-y-4">
              <button
                className="intaSendPayButton w-full h-14 bg-black dark:bg-white text-white dark:text-black uppercase tracking-[0.2em] text-xs font-black flex items-center justify-center gap-2 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                data-amount={finalTotal}
                data-currency="KES"
                data-email={email}
                data-phone_number={phone}
                data-api_ref={sessionId}
                data-first_name={firstName}
                data-last_name={lastName}
                data-country="KE"
                data-mobile_tarrif="BUSINESS-PAYS"
                data-card_tarrif="BUSINESS-PAYS"
                disabled={!isReadyToPay || !intaSendLoaded}
              >
                {!intaSendLoaded
                  ? "Initializing Gateway..."
                  : isValidating
                  ? "Verifying Stock..."
                  : isProcessing
                  ? "Processing Logistics..."
                  : "Complete Order"}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
                <span className="flex-shrink-0 mx-4 text-zinc-400 text-[10px] uppercase tracking-widest">
                  OR
                </span>
                <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
              </div>

              <button
                className="w-full h-14 bg-[#00A859] text-white uppercase tracking-[0.2em] text-xs font-black flex items-center justify-center gap-2 hover:bg-[#008c4a] transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                disabled={!isReadyToPay}
                onClick={handlePesapalCheckout}
              >
                {isValidating
                  ? "Verifying Stock..."
                  : isProcessing
                  ? "Connecting to Pesapal..."
                  : "Pay with Pesapal"}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center justify-center gap-3 pt-2">
                <a
                  href="https://intasend.com/security"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img
                    src="https://intasend-prod-static.s3.amazonaws.com/img/trust-badges/intasend-trust-badge-with-mpesa-hr-light.png"
                    width="300px"
                    alt="IntaSend Secure Payments (PCI-DSS Compliant)"
                    className="opacity-90 hover:opacity-100 transition-opacity dark:invert"
                  />
                </a>
                <a
                  href="https://intasend.com/security"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[9px] uppercase tracking-widest text-zinc-400 hover:text-zinc-800 dark:hover:text-white transition-colors font-bold"
                >
                  Secured by IntaSend Payments
                </a>
              </div>

              <div className="flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest text-zinc-400 font-mono">
                <ShieldCheck className="w-3 h-3" /> Secure Payment Processing
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}