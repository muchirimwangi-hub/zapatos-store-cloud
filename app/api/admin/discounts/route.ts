import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isValidCodeFormat, normalizeDiscountCode } from "@/lib/discounts"

const MASTER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@zapatoscave.com")
  .trim()
  .toLowerCase()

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

function parseOptionalPositiveInt(val: unknown): number | null | "invalid" {
  if (val === null || val === undefined || val === "") return null
  const n = Number(val)
  if (!Number.isInteger(n) || n <= 0) return "invalid"
  return n
}

export async function GET(req: Request) {
  const authError = await requireMasterAdmin(req)
  if (authError) return authError

  const supabaseAdmin = createAdminClient()
  const { data, error } = await supabaseAdmin
    .from("discount_codes")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ discounts: data ?? [] })
}

export async function POST(req: Request) {
  const authError = await requireMasterAdmin(req)
  if (authError) return authError

  try {
    const body = await req.json()
    const code = normalizeDiscountCode(String(body.code ?? ""))
    const name = String(body.name ?? "").trim()
    const discountPercent = Number(body.discount_percent)
    const minOrderKes =
      body.min_order_kes === "" || body.min_order_kes == null
        ? 0
        : Number(body.min_order_kes)
    const maxDiscountKes = parseOptionalPositiveInt(body.max_discount_kes)
    const usageLimit = parseOptionalPositiveInt(body.usage_limit)
    const isActive = body.is_active !== false

    if (!isValidCodeFormat(code)) {
      return NextResponse.json(
        { error: "Code must be 3–40 characters (letters, numbers, @, ., _, -)." },
        { status: 400 }
      )
    }

    if (!name) {
      return NextResponse.json(
        { error: "Enter a name for this discount." },
        { status: 400 }
      )
    }

    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 100
    ) {
      return NextResponse.json(
        { error: "Percentage must be a whole number between 1 and 100." },
        { status: 400 }
      )
    }

    if (!Number.isInteger(minOrderKes) || minOrderKes < 0) {
      return NextResponse.json(
        { error: "Minimum order must be 0 or a positive whole number." },
        { status: 400 }
      )
    }

    if (maxDiscountKes === "invalid") {
      return NextResponse.json(
        { error: "Max discount cap must be blank or a positive whole number." },
        { status: 400 }
      )
    }

    if (usageLimit === "invalid") {
      return NextResponse.json(
        { error: "Usage limit must be blank or a positive whole number." },
        { status: 400 }
      )
    }

    const startsAt = body.starts_at ? new Date(body.starts_at) : new Date()
    if (Number.isNaN(startsAt.getTime())) {
      return NextResponse.json({ error: "Invalid start date." }, { status: 400 })
    }

    let expiresAt: Date | null = null
    if (body.expires_at) {
      expiresAt = new Date(body.expires_at)
      if (Number.isNaN(expiresAt.getTime())) {
        return NextResponse.json({ error: "Invalid end date." }, { status: 400 })
      }
      if (expiresAt <= startsAt) {
        return NextResponse.json(
          { error: "End date must be after the start date." },
          { status: 400 }
        )
      }
    }

    const supabaseAdmin = createAdminClient()
    const { data, error } = await supabaseAdmin
      .from("discount_codes")
      .insert({
        code,
        name,
        discount_percent: discountPercent,
        min_order_kes: minOrderKes,
        max_discount_kes: maxDiscountKes,
        usage_limit: usageLimit,
        starts_at: startsAt.toISOString(),
        expires_at: expiresAt ? expiresAt.toISOString() : null,
        is_active: isActive,
      })
      .select("*")
      .single()

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: `Code "${code}" already exists.` },
          { status: 409 }
        )
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ discount: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }
}