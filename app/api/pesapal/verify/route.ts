import { NextRequest, NextResponse } from "next/server";
import {
  fulfillPaidOrder,
  getPesapalTransactionStatus,
} from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderTrackingId = String(body?.orderTrackingId || "").trim();
    const orderMerchantReference = String(
      body?.orderMerchantReference || ""
    ).trim();
    const checkoutSessionId = body?.checkoutSessionId
      ? String(body.checkoutSessionId).trim()
      : null;

    if (!orderTrackingId) {
      return NextResponse.json(
        { paid: false, state: "INVALID", message: "Missing OrderTrackingId." },
        { status: 400 }
      );
    }

    const tx = await getPesapalTransactionStatus(orderTrackingId);
    const statusCode = Number(tx?.status_code);
    const statusDesc = String(tx?.payment_status_description || "").toUpperCase();
    const merchantRef = String(
      tx?.merchant_reference || orderMerchantReference || ""
    ).trim();

    if (statusCode === 1 || statusDesc === "COMPLETED") {
      const fulfilled = await fulfillPaidOrder({
        gateway: "pesapal",
        paymentReference: orderTrackingId,
        merchantReference: merchantRef || null,
        paidAmount: Number(tx?.amount || 0),
        currency: String(tx?.currency || "KES").toUpperCase(),
        rawPayload: tx,
        checkoutSessionIdToClose: checkoutSessionId,
      });

      return NextResponse.json({
        paid: true,
        state: "COMPLETED",
        orderNumber: fulfilled.orderNumber || merchantRef || null,
        status: fulfilled.status,
      });
    }

    if (
      statusCode === 2 ||
      statusCode === 3 ||
      statusDesc === "FAILED" ||
      statusDesc === "REVERSED" ||
      statusDesc === "INVALID"
    ) {
      return NextResponse.json({
        paid: false,
        state: statusDesc || "FAILED",
        message:
          tx?.message ||
          "Your Pesapal payment was not completed. Your bag has been preserved.",
      });
    }

    return NextResponse.json({
      paid: false,
      state: "PENDING",
      message:
        "Payment confirmation is still pending from Pesapal. Please check again in a moment.",
    });
  } catch (err: any) {
    console.error("[Pesapal Verify] Error:", err?.message);
    return NextResponse.json(
      {
        paid: false,
        state: "ERROR",
        message: "Could not verify payment status right now. Please try again.",
      },
      { status: 500 }
    );
  }
}