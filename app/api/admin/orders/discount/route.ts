import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import {
  evaluateDiscount,
  isValidCodeFormat,
  normalizeDiscountCode,
  type DiscountRecord,
} from "@/lib/discounts"

export const dynamic = "force-dynamic"

const MASTER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@zapatoscave.com")
  .trim()
  .toLowerCase()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const NON_COUNTABLE_STATUSES = new Set(["draft", "cancelled", "returned"])

async function requireStaff(
  req: Request
): Promise<
  | { errorResponse: NextResponse; staffEmail?: never }
  | { errorResponse?: never; staffEmail: string }
> {
  const authHeader = req.headers.get("authorization")
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }
  const token = authHeader.slice(7).trim()
  if (!token) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }

  const supabaseAdmin = createAdminClient()
  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }

  const email = (data.user.email || "").trim().toLowerCase()
  const isMasterAdmin = email === MASTER_ADMIN_EMAIL
  const isDomainEmployee = email.endsWith("@zapatoscave.com")
  const isMetadataEmployee = data.user.user_metadata?.role === "employee"

  if (!isMasterAdmin && !isDomainEmployee && !isMetadataEmployee) {
    return {
      errorResponse: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    }
  }

  return { staffEmail: email || "staff" }
}

function calcDiscountFromRow(codeRow: DiscountRecord, goodsSubtotal: number): number {
  const raw = Math.round((goodsSubtotal * codeRow.discount_percent) / 100)
  const capped =
    codeRow.max_discount_kes !== null && codeRow.max_discount_kes > 0
      ? Math.min(raw, codeRow.max_discount_kes)
      : raw
  return Math.max(0, Math.min(capped, goodsSubtotal))
}

export async function POST(req: Request) {
  const auth = await requireStaff(req)
  if (auth.errorResponse) return auth.errorResponse

  try {
    const body = await req.json()
    const mode = String(body.mode || "preview").toLowerCase()
    const supabaseAdmin = createAdminClient()

    // REMOVE mode — clear promo code from an existing order
    if (mode === "remove") {
      const orderId = String(body.orderId || "").trim()
      if (!UUID_REGEX.test(orderId)) {
        return NextResponse.json({ error: "Invalid order ID." }, { status: 400 })
      }

      const { data: order, error: orderErr } = await supabaseAdmin
        .from("orders")
        .select("id, shipping_cost, shipping_address")
        .eq("id", orderId)
        .maybeSingle()

      if (orderErr || !order) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 })
      }

      const { data: itemRows, error: itemsErr } = await supabaseAdmin
        .from("order_items")
        .select("quantity, price")
        .eq("order_id", orderId)

      if (itemsErr) {
        return NextResponse.json({ error: itemsErr.message }, { status: 500 })
      }

      const goodsSubtotal = (itemRows ?? []).reduce(
        (sum, r) =>
          sum + Math.max(0, Number(r.price) || 0) * Math.max(0, Number(r.quantity) || 0),
        0
      )
      const shippingCost = Math.max(0, Number(order.shipping_cost) || 0)
      const nextTotal = Math.max(0, goodsSubtotal + shippingCost)

      const existingAddr =
        order.shipping_address && typeof order.shipping_address === "object"
          ? { ...(order.shipping_address as Record<string, unknown>) }
          : {}

      delete existingAddr.discount_code
      delete existingAddr.discount_source
      delete existingAddr.discount_label

      const { data: updated, error: updErr } = await supabaseAdmin
        .from("orders")
        .update({
          discount_code: null,
          discount_percent: null,
          discount_amount: 0,
          total_amount: nextTotal,
          shipping_address: existingAddr,
        })
        .eq("id", orderId)
        .select("*")
        .single()

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 })
      }

      return NextResponse.json({ ok: true, order: updated })
    }

    const normalizedCode = normalizeDiscountCode(String(body.code || ""))
    if (!isValidCodeFormat(normalizedCode)) {
      return NextResponse.json(
        { error: "Enter a valid discount code." },
        { status: 400 }
      )
    }

    const { data: codeRow, error: codeErr } = await supabaseAdmin
      .from("discount_codes")
      .select("*")
      .eq("code", normalizedCode)
      .maybeSingle()

    if (codeErr) {
      return NextResponse.json({ error: codeErr.message }, { status: 500 })
    }
    if (!codeRow) {
      return NextResponse.json(
        { error: `Code "${normalizedCode}" was not found.` },
        { status: 404 }
      )
    }

    const typedCode = codeRow as DiscountRecord

    // PREVIEW mode — validate code before saving a manual order
    if (mode === "preview") {
      const goodsSubtotal = Math.max(0, Number(body.goodsSubtotal) || 0)
      if (goodsSubtotal <= 0) {
        return NextResponse.json(
          { error: "Add at least one item before applying a promo code." },
          { status: 400 }
        )
      }

      const evaluation = evaluateDiscount(typedCode, goodsSubtotal, new Date())
      if (!evaluation.valid) {
        return NextResponse.json({ error: evaluation.error }, { status: 400 })
      }

      return NextResponse.json({
        ok: true,
        promo: {
          code: evaluation.code,
          name: typedCode.name,
          percent: evaluation.percent,
          discountAmount: evaluation.discountAmount,
          finalSubtotal: evaluation.finalSubtotal,
          minOrderKes: Number(typedCode.min_order_kes) || 0,
          maxDiscountKes:
            typedCode.max_discount_kes === null
              ? null
              : Number(typedCode.max_discount_kes),
        },
      })
    }

    // COMMIT mode — authoritative calculation from DB order_items + usage tracking
    if (mode === "commit") {
      const orderId = String(body.orderId || "").trim()
      if (!UUID_REGEX.test(orderId)) {
        return NextResponse.json({ error: "Invalid order ID." }, { status: 400 })
      }

      const { data: order, error: orderErr } = await supabaseAdmin
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .maybeSingle()

      if (orderErr || !order) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 })
      }

      const { data: itemRows, error: itemsErr } = await supabaseAdmin
        .from("order_items")
        .select("quantity, price")
        .eq("order_id", orderId)

      if (itemsErr) {
        return NextResponse.json({ error: itemsErr.message }, { status: 500 })
      }

      const goodsSubtotal = (itemRows ?? []).reduce(
        (sum, r) =>
          sum + Math.max(0, Number(r.price) || 0) * Math.max(0, Number(r.quantity) || 0),
        0
      )

      if (goodsSubtotal <= 0) {
        return NextResponse.json(
          { error: "Order has no billable goods to discount." },
          { status: 400 }
        )
      }

      const existingAddr =
        order.shipping_address && typeof order.shipping_address === "object"
          ? { ...(order.shipping_address as Record<string, unknown>) }
          : {}

      const existingCode = String(order.discount_code || "").trim().toUpperCase()
      const alreadyCountedForThisCode =
        existingCode === normalizedCode &&
        existingAddr.discount_usage_counted === true

      const orderStatus = String(order.status || "").toLowerCase()
      const shouldCountUsage =
        !NON_COUNTABLE_STATUSES.has(orderStatus) && !alreadyCountedForThisCode

      let discountAmount = 0
      let appliedCode = typedCode.code
      let appliedPercent = typedCode.discount_percent

      if (alreadyCountedForThisCode) {
        // Re-applying same code after line-item edits — keep slot without double-counting
        if (goodsSubtotal < (Number(typedCode.min_order_kes) || 0)) {
          return NextResponse.json(
            {
              error: `Goods subtotal is below the KSH ${Number(
                typedCode.min_order_kes
              ).toLocaleString()} minimum for ${typedCode.code}.`,
            },
            { status: 400 }
          )
        }
        discountAmount = calcDiscountFromRow(typedCode, goodsSubtotal)
      } else {
        const evaluation = evaluateDiscount(typedCode, goodsSubtotal, new Date())
        if (!evaluation.valid) {
          return NextResponse.json({ error: evaluation.error }, { status: 400 })
        }
        appliedCode = evaluation.code
        appliedPercent = evaluation.percent
        discountAmount = evaluation.discountAmount
      }

      let usageCounted = alreadyCountedForThisCode

      if (shouldCountUsage) {
        const { data: incremented, error: usageErr } = await supabaseAdmin.rpc(
          "increment_discount_usage",
          { p_code: appliedCode }
        )
        if (usageErr || !incremented) {
          return NextResponse.json(
            {
              error:
                usageErr?.message ||
                `Code "${appliedCode}" has reached its usage limit or is inactive.`,
            },
            { status: 409 }
          )
        }
        usageCounted = true
      }

      const shippingCost = Math.max(0, Number(order.shipping_cost) || 0)
      const nextTotal = Math.max(0, goodsSubtotal - discountAmount + shippingCost)

      const updatedAddr = {
        ...existingAddr,
        discount_code: appliedCode,
        discount_source: "code",
        discount_label: `${appliedCode} (${appliedPercent}% Off)`,
        discount_usage_counted: usageCounted,
        discount_applied_by: auth.staffEmail,
      }

      const { data: updatedOrder, error: updErr } = await supabaseAdmin
        .from("orders")
        .update({
          discount_code: appliedCode,
          discount_percent: appliedPercent,
          discount_amount: discountAmount,
          total_amount: nextTotal,
          shipping_address: updatedAddr,
        })
        .eq("id", orderId)
        .select("*")
        .single()

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 })
      }

      return NextResponse.json({ ok: true, order: updatedOrder })
    }

    return NextResponse.json({ error: "Invalid mode." }, { status: 400 })
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    )
  }
}