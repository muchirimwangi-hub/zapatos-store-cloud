import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fulfillPaidOrder,
  getPesapalTransactionStatus,
} from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

async function handleIpn(
  orderTrackingId: string,
  orderMerchantReference: string,
  orderNotificationType: string
) {
  if (!orderTrackingId) {
    return NextResponse.json(
      { error: "Missing OrderTrackingId" },
      { status: 400 }
    );
  }

  // Always verify directly with Pesapal API before creating an order or deducting stock
  const tx = await getPesapalTransactionStatus(orderTrackingId);
  const statusCode = Number(tx?.status_code);
  const statusDesc = String(tx?.payment_status_description || "").toUpperCase();
  const merchantRef = String(
    tx?.merchant_reference || orderMerchantReference || ""
  ).trim();

  if (statusCode === 1 || statusDesc === "COMPLETED") {
    await fulfillPaidOrder({
      gateway: "pesapal",
      paymentReference: orderTrackingId,
      merchantReference: merchantRef || null,
      paidAmount: Number(tx?.amount || 0),
      currency: String(tx?.currency || "KES").toUpperCase(),
      rawPayload: tx,
    });
  } else if (statusCode === 2 || statusDesc === "FAILED" || statusDesc === "INVALID") {
    if (merchantRef) {
      const supabase = createAdminClient();
      await supabase
        .from("abandoned_carts")
        .update({ status: "payment_failed", last_active: new Date().toISOString() })
        .eq("session_id", merchantRef)
        .eq("status", "pending_pesapal");
    }
  }

  return NextResponse.json({
    orderNotificationType: orderNotificationType || "IPNCHANGE",
    orderTrackingId,
    orderMerchantReference: merchantRef,
    status: 200,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sp = req.nextUrl.searchParams;

    const orderTrackingId = String(
      body?.OrderTrackingId ||
        body?.orderTrackingId ||
        sp.get("OrderTrackingId") ||
        sp.get("orderTrackingId") ||
        ""
    ).trim();

    const orderMerchantReference = String(
      body?.OrderMerchantReference ||
        body?.orderMerchantReference ||
        sp.get("OrderMerchantReference") ||
        sp.get("orderMerchantReference") ||
        ""
    ).trim();

    const orderNotificationType = String(
      body?.OrderNotificationType ||
        body?.orderNotificationType ||
        sp.get("OrderNotificationType") ||
        "IPNCHANGE"
    ).trim();

    return await handleIpn(
      orderTrackingId,
      orderMerchantReference,
      orderNotificationType
    );
  } catch (err: any) {
    console.error("[Pesapal Webhook POST] Error:", err?.message);
    return NextResponse.json(
      { error: "Internal Pesapal IPN Error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const orderTrackingId = String(
      sp.get("OrderTrackingId") || sp.get("orderTrackingId") || ""
    ).trim();
    const orderMerchantReference = String(
      sp.get("OrderMerchantReference") || sp.get("orderMerchantReference") || ""
    ).trim();
    const orderNotificationType = String(
      sp.get("OrderNotificationType") || "IPNCHANGE"
    ).trim();

    return await handleIpn(
      orderTrackingId,
      orderMerchantReference,
      orderNotificationType
    );
  } catch (err: any) {
    console.error("[Pesapal Webhook GET] Error:", err?.message);
    return NextResponse.json(
      { error: "Internal Pesapal IPN Error" },
      { status: 500 }
    );
  }
}