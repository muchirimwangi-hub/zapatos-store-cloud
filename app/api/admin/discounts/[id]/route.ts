import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isValidCodeFormat, normalizeDiscountCode } from "@/lib/discounts"

const MASTER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@zapatoscave.com")
  .trim()
  .toLowerCase()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireMasterAdmin(req)
  if (authError) return authError

  const { id } = await context.params
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid discount ID." }, { status: 400 })
  }

  try {
    const body = await req.json()
    const supabaseAdmin = createAdminClient()

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("discount_codes")
      .select("*")
      .eq("id", id)
      .maybeSingle()

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 })
    }
    if (!existing) {
      return NextResponse.json(
        { error: "Discount code not found." },
        { status: 404 }
      )
    }

    const updates: Record<string, unknown> = {}

    if (body.code !== undefined) {
      const code = normalizeDiscountCode(String(body.code))
      if (!isValidCodeFormat(code)) {
        return NextResponse.json(
          { error: "Code must be 3–40 characters (letters, numbers, @, ., _, -)." },
          { status: 400 }
        )
      }
      updates.code = code
    }

    if (body.name !== undefined) {
      const name = String(body.name).trim()
      if (!name) {
        return NextResponse.json(
          { error: "Name cannot be empty." },
          { status: 400 }
        )
      }
      updates.name = name
    }

    if (body.discount_percent !== undefined) {
      const pct = Number(body.discount_percent)
      if (!Number.isInteger(pct) || pct < 1 || pct > 100) {
        return NextResponse.json(
          { error: "Percentage must be a whole number between 1 and 100." },
          { status: 400 }
        )
      }
      updates.discount_percent = pct
    }

    if (body.min_order_kes !== undefined) {
      const min =
        body.min_order_kes === "" || body.min_order_kes === null
          ? 0
          : Number(body.min_order_kes)
      if (!Number.isInteger(min) || min < 0) {
        return NextResponse.json(
          { error: "Invalid minimum order amount." },
          { status: 400 }
        )
      }
      updates.min_order_kes = min
    }

    if (body.max_discount_kes !== undefined) {
      const cap = parseOptionalPositiveInt(body.max_discount_kes)
      if (cap === "invalid") {
        return NextResponse.json(
          { error: "Invalid max discount cap." },
          { status: 400 }
        )
      }
      updates.max_discount_kes = cap
    }

    if (body.usage_limit !== undefined) {
      const limit = parseOptionalPositiveInt(body.usage_limit)
      if (limit === "invalid") {
        return NextResponse.json(
          { error: "Invalid usage limit." },
          { status: 400 }
        )
      }
      updates.usage_limit = limit
    }

    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active
    }

    const nextStart =
      body.starts_at !== undefined
        ? new Date(body.starts_at)
        : new Date(existing.starts_at)
    if (Number.isNaN(nextStart.getTime())) {
      return NextResponse.json({ error: "Invalid start date." }, { status: 400 })
    }
    if (body.starts_at !== undefined) {
      updates.starts_at = nextStart.toISOString()
    }

    let nextEnd: Date | null = existing.expires_at
      ? new Date(existing.expires_at)
      : null
    if (body.expires_at !== undefined) {
      nextEnd = body.expires_at ? new Date(body.expires_at) : null
      if (nextEnd && Number.isNaN(nextEnd.getTime())) {
        return NextResponse.json({ error: "Invalid end date." }, { status: 400 })
      }
      updates.expires_at = nextEnd ? nextEnd.toISOString() : null
    }

    if (nextEnd && nextEnd <= nextStart) {
      return NextResponse.json(
        { error: "End date must be after the start date." },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from("discount_codes")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single()

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Another discount already uses that code." },
          { status: 409 }
        )
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ discount: data })
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }
}

export async function DELETE(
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
  const { error } = await supabaseAdmin
    .from("discount_codes")
    .delete()
    .eq("id", id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}