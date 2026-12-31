import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"

export const dynamic = "force-dynamic"

const MASTER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@zapatoscave.com")
  .trim()
  .toLowerCase()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const EXCLUDED_PAYOUT_STATUSES = new Set([
  "draft",
  "reserved",
  "returned",
  "cancelled",
  "canceled",
  "refunded",
  "failed",
  "payment_failed",
  "payment_review",
  "pending",
  "unpaid",
])

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&")
}

async function requireMasterAdmin(
  req: Request
): Promise<NextResponse | null> {
  const authHeader = req.headers.get("authorization")
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const token = authHeader.slice(7).trim()
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabaseAdmin = createAdminClient()
  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (data.user.email?.trim().toLowerCase() !== MASTER_ADMIN_EMAIL) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return null
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireMasterAdmin(req)
  if (authError) return authError

  const { id } = await context.params
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid discount ID." }, { status: 400 })
  }

  const supabaseAdmin = createAdminClient()

  const { data: discount, error: discountErr } = await supabaseAdmin
    .from("discount_codes")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (discountErr) {
    return NextResponse.json({ error: discountErr.message }, { status: 500 })
  }
  if (!discount) {
    return NextResponse.json(
      { error: "Discount code not found." },
      { status: 404 }
    )
  }

  const { data: orderRows, error: ordersErr } = await supabaseAdmin
    .from("orders")
    .select(
      "id, created_at, email, status, total_amount, shipping_cost, discount_amount, discount_code, discount_percent, amount_paid, shipping_address"
    )
    .ilike("discount_code", escapeLikePattern(discount.code))
    .order("created_at", { ascending: false })

  if (ordersErr) {
    return NextResponse.json({ error: ordersErr.message }, { status: 500 })
  }

  const orders = (orderRows ?? []).map((row) => {
    const addr =
      row.shipping_address && typeof row.shipping_address === "object"
        ? (row.shipping_address as Record<string, unknown>)
        : {}

    const firstName = String(addr.first_name ?? "").trim()
    const lastName = String(addr.last_name ?? "").trim()
    const fullName = `${firstName} ${lastName}`.trim()

    const paidRaw = Number(row.amount_paid)
    const totalRaw = Number(row.total_amount)
    const baseTotal =
      Number.isFinite(paidRaw) && paidRaw > 0
        ? paidRaw
        : Number.isFinite(totalRaw) && totalRaw > 0
        ? totalRaw
        : 0

    // Strip shipping server-side so it never enters summary or payout math
    const shipping = Math.max(0, Number(row.shipping_cost) || 0)
    const netGoods = Math.max(0, Math.round((baseTotal - shipping) * 100) / 100)
    const discountAmount = Math.max(
      0,
      Math.round((Number(row.discount_amount) || 0) * 100) / 100
    )
    const grossGoods = Math.round((netGoods + discountAmount) * 100) / 100

    const status = String(row.status || "unknown").toLowerCase()
    const countsForPayout = !EXCLUDED_PAYOUT_STATUSES.has(status)

    return {
      id: row.id as string,
      order_number: String(
        addr.order_number || String(row.id).slice(0, 8).toUpperCase()
      ),
      created_at: (row.created_at as string) || null,
      customer_name: fullName || String(row.email || "Customer"),
      customer_email: String(row.email || ""),
      status,
      counts_for_payout: countsForPayout,
      gross_goods: grossGoods,
      discount_amount: discountAmount,
      net_goods: netGoods,
    }
  })

  return NextResponse.json({
    discount,
    orders,
  })
}