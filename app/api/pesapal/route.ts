import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CANONICAL_SITE_URL,
  encodeShippingRegion,
  getPesapalBaseUrl,
  getPesapalToken,
  validateCheckoutAgainstDb,
} from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let orderId: string | null = null;

  try {
    const body = await req.json();
    const {
      items,
      shippingId,
      email,
      phone,
      first_name,
      last_name,
      address,
      discountCode,
      previewPromo,
    } = body || {};

    if (!email || !phone || !first_name || !last_name || !address || !shippingId) {
      return NextResponse.json(
        { error: "Please complete all contact and delivery fields." },
        { status: 400 }
      );
    }

    const safePreviewOverride =
      process.env.NODE_ENV !== "production" &&
      (previewPromo === "christmas" || previewPromo === "newyear")
        ? previewPromo
        : null;

    // 1. Authoritative server-side price, single-discount promo, weight shipping & bundle stock check
    const validation = await validateCheckoutAgainstDb({
      items,
      shippingId,
      discountCode: discountCode ? String(discountCode) : null,
      previewOverride: safePreviewOverride,
      enforceStock: true,
    });

    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, code: validation.code },
        { status: validation.status }
      );
    }

    orderId = `ZC-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    // 2. Save server-verified snapshot keyed by orderId (Pesapal merchant_reference)
    const supabase = createAdminClient();
    const { error: snapErr } = await supabase.from("abandoned_carts").upsert(
      {
        session_id: orderId,
        email: String(email).trim(),
        phone: String(phone).trim(),
        first_name: String(first_name).trim(),
        last_name: String(last_name).trim(),
        items,
        total_value: validation.finalTotal,
        discount_code: validation.discountCode || null,
        shipping_region: encodeShippingRegion(
          validation.shippingRateName,
          String(address).trim()
        ),
        status: "pending_pesapal",
        last_active: new Date().toISOString(),
      },
      { onConflict: "session_id" }
    );

    if (snapErr) {
      throw new Error(`Could not record checkout session: ${snapErr.message}`);
    }

    // 3. Auth token + IPN URL on canonical www domain
    const token = await getPesapalToken();
    const baseUrl = getPesapalBaseUrl();
    const ipnUrl = `${CANONICAL_SITE_URL}/api/pesapal/webhook`;
    let ipnId = process.env.PESAPAL_IPN_ID?.trim() || "";

    if (!ipnId) {
      const ipnRes = await fetch(`${baseUrl}/URLSetup/RegisterIPN`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: ipnUrl, ipn_notification_type: "POST" }),
        cache: "no-store",
      });
      const ipnData = await ipnRes.json();

      if (ipnData?.ipn_id) {
        ipnId = ipnData.ipn_id;
      } else {
        const listRes = await fetch(`${baseUrl}/URLSetup/GetIpnList`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });
        const listData = await listRes.json();
        if (Array.isArray(listData)) {
          const existingIpn = listData.find((ipn: any) => ipn?.url === ipnUrl);
          ipnId = existingIpn?.ipn_id || "";
        }
      }
    }

    if (!ipnId) {
      throw new Error("Could not obtain Pesapal IPN ID.");
    }

    // 4. Submit order request using server-verified finalTotal
    const orderData = {
      id: orderId,
      currency: "KES",
      amount: validation.finalTotal,
      description: "Zapatos Cave Order",
      callback_url: `${CANONICAL_SITE_URL}/checkout/success`,
      notification_id: ipnId,
      billing_address: {
        email_address: String(email).trim(),
        phone_number: String(phone).trim(),
        first_name: String(first_name).trim(),
        last_name: String(last_name).trim(),
        country_code: "KE",
      },
    };

    const submitRes = await fetch(
      `${baseUrl}/Transactions/SubmitOrderRequest`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderData),
        cache: "no-store",
      }
    );

    const submitResult = await submitRes.json();

    if (!submitRes.ok || !submitResult?.redirect_url) {
      await supabase
        .from("abandoned_carts")
        .update({ status: "payment_failed", last_active: new Date().toISOString() })
        .eq("session_id", orderId);

      throw new Error(
        submitResult?.error?.message || "Failed to generate Pesapal redirect URL"
      );
    }

    return NextResponse.json({
      redirect_url: submitResult.redirect_url,
      order_id: orderId,
      order_tracking_id: submitResult.order_tracking_id || null,
    });
  } catch (error: any) {
    console.error("PESAPAL ERROR:", error);
    if (orderId) {
      try {
        const supabase = createAdminClient();
        await supabase
          .from("abandoned_carts")
          .update({
            status: "payment_failed",
            last_active: new Date().toISOString(),
          })
          .eq("session_id", orderId);
      } catch {
        // Ignore cleanup errors
      }
    }
    return NextResponse.json(
      { error: error?.message || "Pesapal gateway error." },
      { status: 500 }
    );
  }
}