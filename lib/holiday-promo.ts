export interface HolidayPromoStatus {
  isActive: boolean;
  discountRate: number;
  label: string;
  shortBadge: string;
}

/**
 * Active from Dec 21 to Dec 25, 2026 and on Jan 1, 2027 in East Africa Time (Africa/Nairobi).
 * previewOverride only works outside production (localhost testing via ?holiday=christmas or ?holiday=newyear).
 */
export function getHoliday20Promo(
  now: Date = new Date(),
  previewOverride?: "christmas" | "newyear" | null
): HolidayPromoStatus {
  const allowPreview = process.env.NODE_ENV !== "production";

  if (allowPreview && previewOverride === "christmas") {
    return {
      isActive: true,
      discountRate: 0.2,
      label: "Christmas Special (Dec 21–25) 20% Off",
      shortBadge: "CHRISTMAS SPECIAL (DEC 21–25) // 20% OFF AUTO-APPLIED",
    };
  }

  if (allowPreview && previewOverride === "newyear") {
    return {
      isActive: true,
      discountRate: 0.2,
      label: "New Year 2027 20% Off",
      shortBadge: "NEW YEAR 2027 SPECIAL // 20% OFF AUTO-APPLIED",
    };
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const dayNum = Number(parts.find((p) => p.type === "day")?.value || 0);

  if (year === "2026" && month === "12" && dayNum >= 21 && dayNum <= 25) {
    return {
      isActive: true,
      discountRate: 0.2,
      label: "Christmas Special (Dec 21–25) 20% Off",
      shortBadge: "CHRISTMAS SPECIAL (DEC 21–25) // 20% OFF AUTO-APPLIED",
    };
  }

  if (year === "2027" && month === "01" && dayNum === 1) {
    return {
      isActive: true,
      discountRate: 0.2,
      label: "New Year 2027 20% Off",
      shortBadge: "NEW YEAR 2027 SPECIAL // 20% OFF AUTO-APPLIED",
    };
  }

  return {
    isActive: false,
    discountRate: 0,
    label: "",
    shortBadge: "",
  };
}

export function calculateHolidayDiscount(
  productsSubtotal: number,
  now: Date = new Date(),
  previewOverride?: "christmas" | "newyear" | null
) {
  const promo = getHoliday20Promo(now, previewOverride);
  if (!promo.isActive || productsSubtotal <= 0) {
    return {
      promo,
      discountAmount: 0,
      discountedSubtotal: productsSubtotal,
    };
  }

  const discountAmount = Math.round(productsSubtotal * promo.discountRate);
  return {
    promo,
    discountAmount,
    discountedSubtotal: Math.max(0, productsSubtotal - discountAmount),
  };
}