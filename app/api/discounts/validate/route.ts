import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { calculateHolidayDiscount } from "@/lib/holiday-promo"
import {
  evaluateDiscount,
  isValidCodeFormat,
  normalizeDiscountCode,
} from "@/lib/discounts"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const code = normalizeDiscountCode(String(body.code ?? ""))
    const subtotal = Number(body.subtotal ?? 0)
    const previewOverride =
      body.previewOverride === "christmas" || body.previewOverride === "newyear"
        ? body.previewOverride
        : null

    if (!isValidCodeFormat(code)) {
      return NextResponse.json(
        { valid: false, error: "Enter a valid discount code." },
        { status: 400 }
      )
    }

    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return NextResponse.json(
        { valid: false, error: "Invalid cart subtotal." },
        { status: 400 }
      )
    }

    const roundedSubtotal = Math.round(subtotal)
    const supabaseAdmin = createAdminClient()

    const { data: discount, error } = await supabaseAdmin
      .from("discount_codes")
      .select("*")
      .eq("code", code)
      .maybeSingle()

    if (error) {
      console.error("Discount lookup error:", error.message)
      return NextResponse.json(
        { valid: false, error: "Could not verify code right now." },
        { status: 500 }
      )
    }

    const codeResult = evaluateDiscount(discount, roundedSubtotal)
    if (!codeResult.valid) {
      return NextResponse.json(codeResult, { status: 400 })
    }

    const holiday = calculateHolidayDiscount(roundedSubtotal, new Date(), previewOverride)

    if (holiday.promo.isActive && codeResult.discountAmount < holiday.discountAmount) {
      return NextResponse.json(
        {
          valid: false,
          error: `${holiday.promo.label} is already saving you KSH ${holiday.discountAmount.toLocaleString()}. Promo codes cannot be combined with another discount.`,
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      ...codeResult,
      replacesHolidayPromo: holiday.promo.isActive,
    })
  } catch {
    return NextResponse.json(
      { valid: false, error: "Invalid request." },
      { status: 400 }
    )
  }
}