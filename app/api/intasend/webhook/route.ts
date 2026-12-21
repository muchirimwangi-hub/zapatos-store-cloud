import { NextRequest, NextResponse } from "next/server";
import { fulfillPaidOrder } from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();

    const expectedChallenge = process.env.INTASEND_WEBHOOK_CHALLENGE?.trim();
    if (expectedChallenge && payload?.challenge !== expectedChallenge) {
      return NextResponse.json(
        { error: "Invalid webhook challenge" },
        { status: 403 }
      );
    }

    const state = String(
      payload?.state || payload?.status || payload?.invoice?.state || ""
    ).toUpperCase();

    const invoiceId =
      payload?.invoice_id || payload?.invoice?.invoice_id || payload?.id;

    // Return early only for IntaSend's webhook verification handshake
    if (payload?.challenge && !state && !payload?.event && !invoiceId) {
      return NextResponse.json({ challenge: payload.challenge });
    }

    if (
      state === "COMPLETE" ||
      state === "SUCCESSFUL" ||
      payload?.event === "CHARGE_COMPLETED"
    ) {
      if (!invoiceId) {
        return NextResponse.json(
          { error: "Missing invoice_id in IntaSend webhook payload." },
          { status: 400 }
        );
      }

      const apiRef = payload?.api_ref || payload?.invoice?.api_ref || null;
      const amount = Number(
        payload?.value ?? payload?.amount ?? payload?.invoice?.value ?? 0
      );
      const currency = String(
        payload?.currency || payload?.invoice?.currency || "KES"
      ).toUpperCase();
      const email =
        payload?.email ||
        payload?.customer?.email ||
        payload?.invoice?.meta?.email ||
        null;
      const phone =
        payload?.phone_number ||
        payload?.account ||
        payload?.customer?.phone_number ||
        null;

      const result = await fulfillPaidOrder({
        gateway: "intasend",
        paymentReference: String(invoiceId),
        merchantReference: apiRef ? String(apiRef) : null,
        paidAmount: amount,
        currency,
        email,
        phone,
        rawPayload: payload,
      });

      if (result.status === "no_matching_cart") {
        return NextResponse.json({
          received: true,
          warning: "no_matching_cart",
        });
      }

      return NextResponse.json({
        success: true,
        status: result.status,
        order_id: result.orderId,
        order_number: result.orderNumber,
        order_status: result.orderStatus,
      });
    }

    return NextResponse.json({ received: true, ignored_state: state });
  } catch (error: any) {
    console.error("[IntaSend Webhook] Fatal Handler Error:", error?.message);
    return NextResponse.json(
      { error: "Internal Webhook Error" },
      { status: 500 }
    );
  }
}