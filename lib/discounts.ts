export interface DiscountRecord {
  id: string
  code: string
  name: string
  discount_percent: number
  min_order_kes: number
  max_discount_kes: number | null
  usage_limit: number | null
  used_count: number
  starts_at: string
  expires_at: string | null
  is_active: boolean
}

export function normalizeDiscountCode(raw: string): string {
  return raw.trim().toUpperCase()
}

export function isValidCodeFormat(code: string): boolean {
  // Explicitly allows @ so codes like BRIAN@20 pass
  return /^[A-Z0-9@._-]{3,40}$/.test(code)
}

export function evaluateDiscount(
  discount: DiscountRecord | null,
  subtotalKes: number,
  now = new Date()
) {
  if (!discount || !discount.is_active) {
    return { valid: false as const, error: "Invalid or inactive discount code." }
  }

  if (now < new Date(discount.starts_at)) {
    return { valid: false as const, error: "This discount code is not active yet." }
  }

  if (discount.expires_at && now > new Date(discount.expires_at)) {
    return { valid: false as const, error: "This discount code has expired." }
  }

  if (discount.usage_limit !== null && discount.used_count >= discount.usage_limit) {
    return { valid: false as const, error: "This discount code has reached its usage limit." }
  }

  if (subtotalKes <= 0) {
    return { valid: false as const, error: "Your cart is empty." }
  }

  if (subtotalKes < discount.min_order_kes) {
    return {
      valid: false as const,
      error: `Minimum order of KES ${discount.min_order_kes.toLocaleString()} required.`,
    }
  }

  const rawDiscount = Math.round((subtotalKes * discount.discount_percent) / 100)
  const capped =
    discount.max_discount_kes !== null
      ? Math.min(rawDiscount, discount.max_discount_kes)
      : rawDiscount

  const discountAmount = Math.min(Math.max(capped, 0), subtotalKes)

  return {
    valid: true as const,
    code: discount.code,
    name: discount.name,
    percent: discount.discount_percent,
    discountAmount,
    finalSubtotal: subtotalKes - discountAmount,
  }
}