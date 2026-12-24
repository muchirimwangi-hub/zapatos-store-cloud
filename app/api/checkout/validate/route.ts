import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  encodeShippingRegion,
  validateCheckoutAgainstDb,
} from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      items,
      shippingId,
      discountCode,
      previewPromo,
      syncCart,
      sessionId,
      email,
      phone,
      firstName,
      lastName,
      address,
    } = body || {};

    const safePreviewOverride =
      process.env.NODE_ENV !== "production" &&
      (previewPromo === "christmas" || previewPromo === "newyear")
        ? previewPromo
        : null;

    const result = await validateCheckoutAgainstDb({
      items,
      shippingId: shippingId || null,
      discountCode: discountCode ? String(discountCode) : null,
      previewOverride: safePreviewOverride,
      enforceStock: true,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error, code: result.code },
        { status: result.status }
      );
    }

    let cartSynced = false;

    if (
      syncCart &&
      sessionId &&
      (email || phone || (Array.isArray(items) && items.length > 0))
    ) {
      const supabase = createAdminClient();
      const { data: existingCart } = await supabase
        .from("abandoned_carts")
        .select("status")
        .eq("session_id", String(sessionId))
        .maybeSingle();

      // Never overwrite a converted or currently-processing order snapshot
      if (
        !existingCart ||
        existingCart.status === "abandoned" ||
        existingCart.status === "payment_failed"
      ) {
        const { error: syncErr } = await supabase
          .from("abandoned_carts")
          .upsert(
            {
              session_id: String(sessionId),
              email: email ? String(email).trim() : null,
              phone: phone ? String(phone).trim() : null,
              first_name: firstName ? String(firstName).trim() : null,
              last_name: lastName ? String(lastName).trim() : null,
              items,
              total_value: result.finalTotal,
              discount_code: result.discountCode || null,
              shipping_region: result.shippingRateName
                ? encodeShippingRegion(result.shippingRateName, address)
                : null,
              status: "abandoned",
              last_active: new Date().toISOString(),
            },
            { onConflict: "session_id" }
          );

        if (syncErr) {
          console.error("[checkout/validate] cart sync error:", syncErr.message);
        } else {
          cartSynced = true;
        }
      } else {
        cartSynced = true;
      }
    }

    return NextResponse.json({
      ok: true,
      subtotal: result.subtotal,
      discountAmount: result.discountAmount,
      discountedSubtotal: result.discountedSubtotal,
      promoLabel: result.promoLabel,
      promoActive: result.promoActive,
      discountSource: result.discountSource,
      discountCode: result.discountCode,
      discountPercent: result.discountPercent,
      shippingCost: result.shippingCost,
      shippingRateName: result.shippingRateName,
      finalTotal: result.finalTotal,
      cartSynced,
    });
  } catch (err: any) {
    console.error("[checkout/validate] fatal error:", err?.message);
    return NextResponse.json(
      { ok: false, error: "Could not validate checkout right now." },
      { status: 500 }
    );
  }
}