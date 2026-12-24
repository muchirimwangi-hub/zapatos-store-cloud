import { createAdminClient } from "@/lib/supabase/admin";
import { calculateHolidayDiscount } from "@/lib/holiday-promo";
import {
  evaluateDiscount,
  isValidCodeFormat,
  normalizeDiscountCode,
  type DiscountRecord,
} from "@/lib/discounts";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
export const CANONICAL_SITE_URL =
  rawSiteUrl && rawSiteUrl.startsWith("https://")
    ? rawSiteUrl
    : "https://www.zapatoscave.com";

export function encodeShippingRegion(regionName: string, address?: string | null) {
  const cleanRegion = (regionName || "").trim();
  const cleanAddress = (address || "").trim();
  if (!cleanAddress) return cleanRegion;
  return `${cleanRegion} | ${cleanAddress}`;
}

export function decodeShippingRegion(raw?: string | null): {
  region: string;
  address: string;
} {
  const text = (raw || "").trim();
  if (!text) return { region: "", address: "" };
  const parts = text.split(" | ");
  return {
    region: (parts[0] || "").trim(),
    address: parts.slice(1).join(" | ").trim(),
  };
}

export function formatVariantLabel(rawOptions: any): string {
  if (!rawOptions || typeof rawOptions !== "object") return "Standard";
  const values = Object.values(rawOptions)
    .map((v) => String(v ?? "").trim())
    .filter(Boolean);
  return values.length > 0 ? values.join(" / ") : "Standard";
}

interface VariantRow {
  id: string;
  product_id: string;
  sku: string | null;
  attributes: Record<string, any> | null;
  stock_quantity: number | null;
  price: number | null;
  weight_kg: number | null;
  image_url: string | null;
  bundle_parent_id: string | null;
  products:
    | { id: string; name: string; price: number | null; is_active: boolean | null }
    | { id: string; name: string; price: number | null; is_active: boolean | null }[]
    | null;
}

export interface NormalizedOrderLine {
  product_id: string;
  product_variant_id: string;
  product_name: string;
  variant_name: string;
  quantity: number;
  unit_price: number;
  effective_unit_price: number;
  weight_kg: number;
}

export type CheckoutValidationResult =
  | {
      ok: true;
      normalizedItems: NormalizedOrderLine[];
      subtotal: number;
      discountAmount: number;
      discountedSubtotal: number;
      promoLabel: string;
      promoActive: boolean;
      discountRate: number;
      discountSource: "none" | "holiday" | "code";
      discountCode: string | null;
      discountPercent: number;
      discountWarning?: string | null;
      totalWeightKg: number;
      shippingCost: number;
      shippingRateName: string;
      finalTotal: number;
    }
  | {
      ok: false;
      status: number;
      error: string;
      code?:
        | "LEGACY_CART"
        | "OUT_OF_STOCK"
        | "INVALID_ITEM"
        | "INVALID_SHIPPING"
        | "INVALID_DISCOUNT";
    };

function extractProduct(row: VariantRow) {
  if (!row.products) return null;
  return Array.isArray(row.products) ? row.products[0] || null : row.products;
}

function getItemVariantId(item: any): string | null {
  if (isUuid(item?.variant_id)) return item.variant_id.trim();
  if (isUuid(item?.id)) return item.id.trim();
  if (isUuid(item?.product_variant_id)) return item.product_variant_id.trim();
  return null;
}

export async function validateCheckoutAgainstDb(params: {
  items: any[];
  shippingId?: string | null;
  shippingRegion?: string | null;
  discountCode?: string | null;
  now?: Date;
  previewOverride?: "christmas" | "newyear" | null;
  enforceStock?: boolean;
  enforceDiscountCode?: boolean;
}): Promise<CheckoutValidationResult> {
  const {
    items,
    shippingId,
    shippingRegion,
    discountCode,
    now = new Date(),
    previewOverride = null,
    enforceStock = true,
    enforceDiscountCode = enforceStock,
  } = params;

  if (!Array.isArray(items) || items.length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Your bag is empty.",
      code: "INVALID_ITEM",
    };
  }

  const parsedItems: {
    variantId: string;
    quantity: number;
    rawItem: any;
  }[] = [];

  for (const item of items) {
    const variantId = getItemVariantId(item);
    if (!variantId) {
      return {
        ok: false,
        status: 400,
        error:
          "One or more items in your bag are from an older session. Please remove and re-add them.",
        code: "LEGACY_CART",
      };
    }

    const quantity = Math.floor(Number(item?.quantity) || 0);
    if (quantity <= 0) {
      return {
        ok: false,
        status: 400,
        error: "Item quantity must be at least 1.",
        code: "INVALID_ITEM",
      };
    }

    parsedItems.push({ variantId, quantity, rawItem: item });
  }

  const supabase = createAdminClient();
  const requestedIds = Array.from(new Set(parsedItems.map((p) => p.variantId)));

  const { data: requestedRows, error: reqErr } = await supabase
    .from("product_variants")
    .select(
      "id, product_id, sku, attributes, stock_quantity, price, weight_kg, image_url, bundle_parent_id, products(id, name, price, is_active)"
    )
    .in("id", requestedIds);

  if (reqErr) {
    return {
      ok: false,
      status: 500,
      error: `Inventory lookup failed: ${reqErr.message}`,
    };
  }

  const { data: childRows, error: childErr } = await supabase
    .from("product_variants")
    .select(
      "id, product_id, sku, attributes, stock_quantity, price, weight_kg, image_url, bundle_parent_id, products(id, name, price, is_active)"
    )
    .in("bundle_parent_id", requestedIds);

  if (childErr) {
    return {
      ok: false,
      status: 500,
      error: `Bundle inventory lookup failed: ${childErr.message}`,
    };
  }

  const variantById = new Map<string, VariantRow>();
  for (const row of (requestedRows || []) as unknown as VariantRow[]) {
    variantById.set(row.id, row);
  }

  const childrenByParentId = new Map<string, VariantRow[]>();
  for (const row of (childRows || []) as unknown as VariantRow[]) {
    variantById.set(row.id, row);
    if (!row.bundle_parent_id) continue;
    const existing = childrenByParentId.get(row.bundle_parent_id) || [];
    existing.push(row);
    childrenByParentId.set(row.bundle_parent_id, existing);
  }

  // Aggregate physical component demand across the whole cart (bundle + standalone)
  const physicalDemand = new Map<string, number>();

  for (const entry of parsedItems) {
    const row = variantById.get(entry.variantId);
    if (!row) {
      return {
        ok: false,
        status: 400,
        error: "An item in your bag is no longer available.",
        code: "INVALID_ITEM",
      };
    }

    const product = extractProduct(row);
    if (!product || product.is_active === false) {
      return {
        ok: false,
        status: 400,
        error: `${product?.name || "An item in your bag"} is currently unavailable.`,
        code: "INVALID_ITEM",
      };
    }

    const linkedChildren = childrenByParentId.get(row.id) || [];
    if (linkedChildren.length >= 2) {
      for (const child of linkedChildren) {
        physicalDemand.set(
          child.id,
          (physicalDemand.get(child.id) || 0) + entry.quantity
        );
      }
    } else {
      physicalDemand.set(
        row.id,
        (physicalDemand.get(row.id) || 0) + entry.quantity
      );
    }
  }

  if (enforceStock) {
    for (const [physicalId, needed] of physicalDemand.entries()) {
      const physicalRow = variantById.get(physicalId);
      const available = Math.max(0, Number(physicalRow?.stock_quantity) || 0);
      if (needed > available) {
        const prodName = physicalRow
          ? extractProduct(physicalRow)?.name || "Item"
          : "Item";
        const label = formatVariantLabel(physicalRow?.attributes);
        return {
          ok: false,
          status: 409,
          code: "OUT_OF_STOCK",
          error:
            available <= 0
              ? `${prodName} (${label}) is currently out of stock.`
              : `Insufficient stock for ${prodName} (${label}): requested ${needed}, only ${available} available.`,
        };
      }
    }
  }

  // Authoritative goods-only pricing from DB (shipping is NEVER discounted)
  const rawSubtotal = parsedItems.reduce((sum, entry) => {
    const row = variantById.get(entry.variantId)!;
    const prod = extractProduct(row)!;
    const unitPrice =
      Number(row.price) > 0 ? Number(row.price) : Number(prod.price) || 0;
    return sum + unitPrice * entry.quantity;
  }, 0);

  // Single-discount rule: Holiday promo OR one discount code — NEVER stacked
  const holiday = calculateHolidayDiscount(rawSubtotal, now, previewOverride);

  let discountSource: "none" | "holiday" | "code" = holiday.promo.isActive
    ? "holiday"
    : "none";
  let discountAmount = holiday.discountAmount;
  let discountedSubtotal = holiday.discountedSubtotal;
  let promoLabel = holiday.promo.label;
  let discountPercent = holiday.promo.isActive
    ? Math.round(holiday.promo.discountRate * 100)
    : 0;
  let appliedDiscountCode: string | null = null;
  let discountWarning: string | null = null;

  const normalizedCode = discountCode
    ? normalizeDiscountCode(String(discountCode))
    : "";

  if (normalizedCode) {
    if (!isValidCodeFormat(normalizedCode)) {
      if (enforceDiscountCode) {
        return {
          ok: false,
          status: 400,
          code: "INVALID_DISCOUNT",
          error: "Enter a valid discount code.",
        };
      }
      discountWarning = `Invalid discount code format: ${normalizedCode}`;
    } else {
      const { data: codeRow, error: codeErr } = await supabase
        .from("discount_codes")
        .select("*")
        .eq("code", normalizedCode)
        .maybeSingle();

      if (codeErr) {
        if (enforceDiscountCode) {
          return {
            ok: false,
            status: 500,
            error: `Discount lookup failed: ${codeErr.message}`,
          };
        }
        discountWarning = `Discount lookup failed for ${normalizedCode}: ${codeErr.message}`;
      } else {
        const codeResult = evaluateDiscount(
          codeRow as DiscountRecord | null,
          rawSubtotal,
          now
        );

        if (!codeResult.valid) {
          if (enforceDiscountCode) {
            return {
              ok: false,
              status: 400,
              code: "INVALID_DISCOUNT",
              error: codeResult.error,
            };
          }
          discountWarning = `Code ${normalizedCode} skipped: ${codeResult.error}`;
        } else if (
          holiday.promo.isActive &&
          codeResult.discountAmount < holiday.discountAmount
        ) {
          const msg = `${holiday.promo.label} is already saving you KSH ${holiday.discountAmount.toLocaleString()}. Promo codes cannot be combined with another discount.`;
          if (enforceDiscountCode) {
            return {
              ok: false,
              status: 400,
              code: "INVALID_DISCOUNT",
              error: msg,
            };
          }
          discountWarning = msg;
        } else {
          // Code replaces holiday promo (single discount only — never stacked)
          discountSource = "code";
          appliedDiscountCode = codeResult.code;
          discountPercent = codeResult.percent;
          discountAmount = codeResult.discountAmount;
          discountedSubtotal = codeResult.finalSubtotal;
          promoLabel = `${codeResult.code} (${codeResult.percent}% Off)`;
        }
      }
    }
  }

  const promoActive = discountAmount > 0;
  const effectiveDiscountRate =
    rawSubtotal > 0 && discountAmount > 0 ? discountAmount / rawSubtotal : 0;

  const normalizedItems: NormalizedOrderLine[] = parsedItems.map((entry) => {
    const row = variantById.get(entry.variantId)!;
    const prod = extractProduct(row)!;
    const unitPrice =
      Number(row.price) > 0 ? Number(row.price) : Number(prod.price) || 0;
    const effectiveUnitPrice =
      effectiveDiscountRate > 0
        ? Math.round(unitPrice * (1 - effectiveDiscountRate))
        : unitPrice;
    const baseVariantLabel = formatVariantLabel(
      row.attributes ||
        entry.rawItem?.selectedOptions ||
        entry.rawItem?.attributes ||
        entry.rawItem?.variant ||
        entry.rawItem?.options
    );
    const weightKg = Number.isFinite(Number(row.weight_kg))
      ? Math.max(0, Number(row.weight_kg))
      : 0;

    const variantTag =
      discountSource === "code" && appliedDiscountCode
        ? ` (${appliedDiscountCode} - ${discountPercent}% Off)`
        : discountSource === "holiday"
        ? ` (${discountPercent}% Holiday Off)`
        : "";

    return {
      product_id: row.product_id,
      product_variant_id: row.id,
      product_name: prod.name,
      variant_name: `${baseVariantLabel}${variantTag}`,
      quantity: entry.quantity,
      unit_price: unitPrice,
      effective_unit_price: effectiveUnitPrice,
      weight_kg: weightKg,
    };
  });

  const totalWeightKg = normalizedItems.reduce(
    (sum, item) => sum + item.weight_kg * item.quantity,
    0
  );

  let shippingCost = 0;
  let shippingRateName = "";

  if (shippingId) {
    const { data: rate } = await supabase
      .from("shipping_rates")
      .select("id, name, price, base_weight_limit, overage_price_per_kg, is_active")
      .eq("id", shippingId)
      .eq("is_active", true)
      .maybeSingle();

    if (!rate) {
      return {
        ok: false,
        status: 400,
        code: "INVALID_SHIPPING",
        error: "Selected delivery region is unavailable. Please re-select.",
      };
    }

    shippingRateName = rate.name;
    shippingCost = Number(rate.price) || 0;
    const weightLimit = Number(rate.base_weight_limit) || 0;
    const overageRate = Number(rate.overage_price_per_kg) || 0;
    if (weightLimit > 0 && overageRate > 0 && totalWeightKg > weightLimit) {
      shippingCost += Math.ceil(totalWeightKg - weightLimit) * overageRate;
    }
  } else if (shippingRegion) {
    const { region } = decodeShippingRegion(shippingRegion);
    if (region) {
      const { data: rate } = await supabase
        .from("shipping_rates")
        .select("name, price, base_weight_limit, overage_price_per_kg")
        .ilike("name", region)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (rate) {
        shippingRateName = rate.name;
        shippingCost = Number(rate.price) || 0;
        const weightLimit = Number(rate.base_weight_limit) || 0;
        const overageRate = Number(rate.overage_price_per_kg) || 0;
        if (weightLimit > 0 && overageRate > 0 && totalWeightKg > weightLimit) {
          shippingCost += Math.ceil(totalWeightKg - weightLimit) * overageRate;
        }
      }
    }
  }

  return {
    ok: true,
    normalizedItems,
    subtotal: rawSubtotal,
    discountAmount,
    discountedSubtotal,
    promoLabel,
    promoActive,
    discountRate: effectiveDiscountRate,
    discountSource,
    discountCode: appliedDiscountCode,
    discountPercent,
    discountWarning,
    totalWeightKg,
    shippingCost,
    shippingRateName,
    finalTotal: discountedSubtotal + shippingCost,
  };
}

export function getPesapalBaseUrl() {
  const envMode = (process.env.PESAPAL_ENV || "")
    .split("#")[0]
    .trim()
    .toLowerCase();
  return envMode === "live"
    ? "https://pay.pesapal.com/v3/api"
    : "https://cybqa.pesapal.com/pesapalv3/api";
}

export async function getPesapalToken(): Promise<string> {
  const consumerKey = process.env.PESAPAL_CONSUMER_KEY?.trim();
  const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET?.trim();
  if (!consumerKey || !consumerSecret) {
    throw new Error("Missing Pesapal credentials in environment.");
  }

  const baseUrl = getPesapalBaseUrl();
  const res = await fetch(`${baseUrl}/Auth/RequestToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      consumer_key: consumerKey,
      consumer_secret: consumerSecret,
    }),
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok || !data?.token) {
    throw new Error(data?.error?.message || "Pesapal Auth Failed");
  }
  return data.token;
}

export async function getPesapalTransactionStatus(orderTrackingId: string) {
  const token = await getPesapalToken();
  const baseUrl = getPesapalBaseUrl();
  const url = `${baseUrl}/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(
    orderTrackingId
  )}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      data?.error?.message || "Failed to fetch Pesapal transaction status"
    );
  }
  return data;
}

export async function closeAbandonedCheckoutSession(sessionId?: string | null) {
  if (!sessionId) return;
  const supabase = createAdminClient();
  await supabase
    .from("abandoned_carts")
    .update({ status: "converted", last_active: new Date().toISOString() })
    .eq("session_id", sessionId)
    .in("status", ["abandoned", "payment_failed", "pending_pesapal"]);
}

export async function fulfillPaidOrder(params: {
  gateway: "intasend" | "pesapal";
  paymentReference: string;
  merchantReference?: string | null;
  paidAmount: number;
  currency?: string | null;
  email?: string | null;
  phone?: string | null;
  rawPayload?: unknown;
  checkoutSessionIdToClose?: string | null;
}): Promise<{
  status: "created" | "already_processed" | "no_matching_cart";
  orderId?: string;
  orderNumber?: string;
  orderStatus?: string;
  stockErrors?: string[];
}> {
  const {
    gateway,
    paymentReference,
    merchantReference,
    paidAmount,
    currency = "KES",
    email,
    phone,
    rawPayload,
    checkoutSessionIdToClose,
  } = params;

  const supabase = createAdminClient();
  const refStr = String(paymentReference).trim();

  // 1. Idempotency check against existing orders.payment_logs (jsonb array)
  const { data: existingOrders } = await supabase
    .from("orders")
    .select("id, shipping_address")
    .contains("payment_logs", [{ reference: refStr }])
    .limit(1);

  if (existingOrders && existingOrders.length > 0) {
    await closeAbandonedCheckoutSession(checkoutSessionIdToClose);
    const existingAddr = existingOrders[0].shipping_address as any;
    return {
      status: "already_processed",
      orderId: existingOrders[0].id,
      orderNumber: existingAddr?.order_number,
    };
  }

  // 2. Locate the matching abandoned_carts snapshot
  let matchedCart: any = null;

  if (merchantReference) {
    const { data: bySession } = await supabase
      .from("abandoned_carts")
      .select("*")
      .eq("session_id", String(merchantReference).trim())
      .maybeSingle();
    if (bySession) {
      if (bySession.status === "converted") {
        await closeAbandonedCheckoutSession(checkoutSessionIdToClose);
        return { status: "already_processed" };
      }
      matchedCart = bySession;
    }
  }

  const normalizedEmail = email ? String(email).trim().toLowerCase() : "";
  const normalizedPhone = phone ? String(phone).trim() : "";

  if (!matchedCart && normalizedEmail) {
    const { data: emailRows } = await supabase
      .from("abandoned_carts")
      .select("*")
      .in("status", ["abandoned", "payment_failed", "pending_pesapal"])
      .ilike("email", escapeLikePattern(normalizedEmail))
      .order("last_active", { ascending: false })
      .limit(1);

    if (emailRows && emailRows.length > 0) {
      matchedCart = emailRows[0];
    }
  }

  if (!matchedCart && normalizedPhone) {
    const { data: phoneRows } = await supabase
      .from("abandoned_carts")
      .select("*")
      .in("status", ["abandoned", "payment_failed", "pending_pesapal"])
      .eq("phone", normalizedPhone)
      .order("last_active", { ascending: false })
      .limit(1);

    if (phoneRows && phoneRows.length > 0) {
      matchedCart = phoneRows[0];
    }
  }

  if (!matchedCart) {
    console.error(
      `[${gateway} fulfillPaidOrder] No matching cart for reference ${refStr} (merchantRef=${merchantReference}, email=${email}, phone=${phone}).`
    );
    return { status: "no_matching_cart" };
  }

  // 3. Atomic claim prevents concurrent webhook retries from creating duplicate orders
  const priorStatus = matchedCart.status || "abandoned";
  const { data: claimedCart } = await supabase
    .from("abandoned_carts")
    .update({
      status: "processing_order",
      last_active: new Date().toISOString(),
    })
    .eq("session_id", matchedCart.session_id)
    .in("status", ["abandoned", "payment_failed", "pending_pesapal"])
    .select("*")
    .maybeSingle();

  if (!claimedCart) {
    return { status: "already_processed" };
  }

  let createdOrderId: string | null = null;

  try {
    const rawItems: any[] = Array.isArray(claimedCart.items)
      ? claimedCart.items
      : typeof claimedCart.items === "string"
      ? JSON.parse(claimedCart.items)
      : [];

    const now = new Date();
    let pricingTimestamp = now;
    if (priorStatus === "pending_pesapal" && matchedCart.last_active) {
      const cartTimestamp = new Date(matchedCart.last_active);
      const ageMs = now.getTime() - cartTimestamp.getTime();
      if (
        !Number.isNaN(cartTimestamp.getTime()) &&
        ageMs >= 0 &&
        ageMs <= 24 * 60 * 60 * 1000
      ) {
        pricingTimestamp = cartTimestamp;
      }
    }

    const { region, address } = decodeShippingRegion(claimedCart.shipping_region);
    const validation = await validateCheckoutAgainstDb({
      items: rawItems,
      shippingRegion: claimedCart.shipping_region,
      discountCode: claimedCart.discount_code || null,
      now: pricingTimestamp,
      previewOverride: null,
      enforceStock: false, // Order is already paid — always record it
      enforceDiscountCode: false,
    });

    const orderNumber = `ZC-${Date.now().toString().slice(-6)}`;
    const customerEmail = String(claimedCart.email || normalizedEmail || "")
      .trim()
      .toLowerCase();
    const customerPhone = String(claimedCart.phone || normalizedPhone || "").trim();

    const fallbackTotal = Number(claimedCart.total_value) || paidAmount || 0;
    const expectedTotal = validation.ok ? validation.finalTotal : fallbackTotal;
    const shippingCost = validation.ok ? validation.shippingCost : 0;
    const discountAmount = validation.ok ? validation.discountAmount : 0;
    const appliedCode = validation.ok ? validation.discountCode : null;
    const appliedPercent =
      validation.ok && validation.discountPercent > 0
        ? validation.discountPercent
        : null;
    const appliedSource = validation.ok ? validation.discountSource : "none";
    const appliedLabel = validation.ok ? validation.promoLabel : "";
    const safePaidAmount = paidAmount > 0 ? paidAmount : expectedTotal;

    const currencyMismatch =
      Boolean(currency) && String(currency).toUpperCase() !== "KES";
    const amountMismatch =
      currencyMismatch || (paidAmount > 0 && paidAmount + 1 < expectedTotal);

    const stockErrors: string[] = [];
    if (!validation.ok) {
      stockErrors.push(`Validation warning: ${validation.error}`);
    } else if (validation.discountWarning) {
      stockErrors.push(`Discount warning: ${validation.discountWarning}`);
    }

    const initialStatus = amountMismatch
      ? "payment_review"
      : !validation.ok
      ? "stock_review"
      : "processing";

    const initialLogs = [
      {
        gateway,
        reference: refStr,
        merchant_reference: claimedCart.session_id,
        order_number: orderNumber,
        amount_paid: safePaidAmount,
        expected_total: expectedTotal,
        currency: String(currency || "KES").toUpperCase(),
        discount_code: appliedCode,
        discount_source: appliedSource,
        discount_amount: discountAmount,
        amount_mismatch: amountMismatch,
        stock_errors: stockErrors,
        verified_at: new Date().toISOString(),
        raw: rawPayload ?? null,
      },
    ];

    const { data: newOrder, error: orderErr } = await supabase
      .from("orders")
      .insert({
        email: customerEmail,
        status: initialStatus,
        total_amount: expectedTotal,
        shipping_cost: shippingCost,
        tax: 0,
        discount_amount: discountAmount,
        discount_code: appliedCode,
        discount_percent: appliedPercent,
        amount_paid: safePaidAmount,
        tracking_number: null,
        shipping_address: {
          first_name: claimedCart.first_name || "",
          last_name: claimedCart.last_name || "",
          email: customerEmail,
          phone: customerPhone,
          region: region || claimedCart.shipping_region || "",
          address,
          order_number: orderNumber,
          payment_gateway: gateway,
          payment_reference: refStr,
          merchant_reference: claimedCart.session_id,
          discount_code: appliedCode,
          discount_source: appliedSource,
          discount_label: appliedLabel,
        },
        payment_logs: initialLogs,
      })
      .select("id")
      .single();

    if (orderErr || !newOrder) {
      throw new Error(orderErr?.message || "Order insert returned empty row.");
    }

    createdOrderId = newOrder.id;

    // 4. Insert order_items strictly matching live schema
    const itemsToInsert = validation.ok
      ? validation.normalizedItems.map((line) => ({
          order_id: newOrder.id,
          product_id: line.product_id,
          product_variant_id: line.product_variant_id,
          quantity: line.quantity,
          price: line.effective_unit_price,
          product_name: line.product_name,
          variant_name: line.variant_name,
        }))
      : rawItems.map((item: any) => ({
          order_id: newOrder.id,
          product_id: isUuid(item?.product?.id)
            ? item.product.id
            : isUuid(item?.product_id)
            ? item.product_id
            : null,
          product_variant_id: getItemVariantId(item),
          quantity: Math.max(1, Math.floor(Number(item?.quantity) || 1)),
          price: Number(item?.price ?? item?.product?.price ?? 0),
          product_name: item?.product?.name || item?.name || "Unknown Apparel",
          variant_name: formatVariantLabel(
            item?.selectedOptions ||
              item?.attributes ||
              item?.variant ||
              item?.options
          ),
        }));

    if (itemsToInsert.length > 0) {
      const { error: itemsErr } = await supabase
        .from("order_items")
        .insert(itemsToInsert);

      if (itemsErr) {
        stockErrors.push(`order_items insert failed: ${itemsErr.message}`);
        console.error(
          `[${gateway} fulfillPaidOrder] order_items insert error:`,
          itemsErr
        );
      }
    }

    // 5. Increment discount usage ONCE if a promo code was applied
    if (appliedSource === "code" && appliedCode) {
      const { data: incremented, error: usageErr } = await supabase.rpc(
        "increment_discount_usage",
        { p_code: appliedCode }
      );
      if (usageErr || !incremented) {
        stockErrors.push(
          `Discount usage increment skipped for ${appliedCode}: ${
            usageErr?.message || "limit reached or inactive"
          }`
        );
      }
    }

    // 6. Deduct stock ONCE via upgraded decrement_stock(uuid, integer) RPC
    for (const line of itemsToInsert) {
      if (!isUuid(line.product_variant_id)) {
        stockErrors.push(
          `Skipped decrement_stock for ${line.product_name} (${line.variant_name}): non-UUID variant id.`
        );
        continue;
      }

      const { error: rpcErr } = await supabase.rpc("decrement_stock", {
        p_variant_id: line.product_variant_id,
        p_quantity: line.quantity,
      });

      if (rpcErr) {
        stockErrors.push(
          `${line.product_name} (${line.variant_name}) qty ${line.quantity}: ${rpcErr.message}`
        );
        console.error(
          `[${gateway} fulfillPaidOrder] decrement_stock error:`,
          rpcErr
        );
      }
    }

    let finalOrderStatus = initialStatus;
    if (stockErrors.length > 0) {
      finalOrderStatus = amountMismatch ? "payment_review" : "stock_review";
      await supabase
        .from("orders")
        .update({
          status: finalOrderStatus,
          payment_logs: [
            {
              ...initialLogs[0],
              stock_errors: stockErrors,
            },
          ],
        })
        .eq("id", newOrder.id);
    }

    // 7. Mark cart snapshot converted (+ close original session row if Pesapal)
    await supabase
      .from("abandoned_carts")
      .update({ status: "converted", last_active: new Date().toISOString() })
      .eq("session_id", claimedCart.session_id);

    if (
      checkoutSessionIdToClose &&
      checkoutSessionIdToClose !== claimedCart.session_id
    ) {
      await closeAbandonedCheckoutSession(checkoutSessionIdToClose);
    }

    // 8. Non-blocking Meta CAPI Purchase event (production only)
    const isProduction = process.env.VERCEL_ENV
      ? process.env.VERCEL_ENV === "production"
      : process.env.NODE_ENV === "production";

    if (isProduction) {
      try {
        await fetch(`${CANONICAL_SITE_URL}/api/meta-capi`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderReference: orderNumber,
            email: customerEmail,
            phone: customerPhone,
            totalAmount: safePaidAmount,
            eventName: "Purchase",
          }),
        });
      } catch (capiErr: any) {
        console.error(
          `[${gateway} fulfillPaidOrder] Meta CAPI Trigger Error:`,
          capiErr?.message
        );
      }
    }

    return {
      status: "created",
      orderId: newOrder.id,
      orderNumber,
      orderStatus: finalOrderStatus,
      stockErrors,
    };
  } catch (err) {
    // Only release cart back if the order record was not committed yet
    if (!createdOrderId) {
      await supabase
        .from("abandoned_carts")
        .update({
          status: priorStatus,
          last_active: new Date().toISOString(),
        })
        .eq("session_id", claimedCart.session_id)
        .eq("status", "processing_order");
    }
    throw err;
  }
}