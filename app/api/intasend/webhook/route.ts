import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { fulfillPaidOrder } from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

function challengesMatch(provided: unknown, expected: string): boolean {
  if (typeof provided !== "string") return false;
  const providedBuf = Buffer.from(provided.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export async function POST(request: NextRequest) {
  try {
    const expectedChallenge = process.env.INTASEND_WEBHOOK_CHALLENGE?.trim();
    if (!expectedChallenge) {
      console.error("[IntaSend Webhook] INTASEND_WEBHOOK_CHALLENGE is not configured.");
      return NextResponse.json(
        { error: "Webhook challenge not configured" },
        { status: 500 }
      );
    }

    const payload = await request.json();

    if (!challengesMatch(payload?.challenge, expectedChallenge)) {
      return NextResponse.json(
        { error: "Invalid webhook challenge" },
        { status: 403 }
      );
    }

    const topic = String(payload?.topic || "").toLowerCase();
    const state = String(
      payload?.state || payload?.status || payload?.invoice?.state || ""
    ).toUpperCase();

    const invoiceId =
      payload?.invoice_id || payload?.invoice?.invoice_id || payload?.id;

    // Return early only for IntaSend's webhook verification handshake
    if (
      payload?.challenge &&
      !state &&
      !topic &&
      !payload?.event &&
      !invoiceId
    ) {
      return NextResponse.json({ challenge: payload.challenge });
    }

    if (topic && topic !== "collection_event") {
      return NextResponse.json({ received: true, ignored_topic: topic });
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
      const rawAmount = Number(
        payload?.value ?? payload?.amount ?? payload?.invoice?.value ?? 0
      );
      const amount = Number.isFinite(rawAmount) ? rawAmount : 0;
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