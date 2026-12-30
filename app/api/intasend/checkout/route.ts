import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_INTASEND_PUB_KEY?.trim();
    if (!publicKey) {
      return NextResponse.json(
        { error: "IntaSend publishable key is not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0.1) {
      return NextResponse.json(
        { error: "Invalid payment amount" },
        { status: 400 }
      );
    }

    // Only letters, numbers, underscores, dashes, spaces (max 140 chars)
    const rawRef = String(body.api_ref || `ZC-${Date.now()}`);
    const apiRef = rawRef.replace(/[^a-zA-Z0-9_\- ]/g, "").slice(0, 140);

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      "https://www.zapatoscave.com";

    const payload = {
      amount: amount.toFixed(2),
      currency: String(body.currency || "KES").toUpperCase(),
      first_name: String(body.first_name || "").slice(0, 45),
      last_name: String(body.last_name || "").slice(0, 45),
      email: body.email ? String(body.email).trim() : undefined,
      phone_number: body.phone_number
        ? String(body.phone_number).trim()
        : undefined,
      api_ref: apiRef,
      unique_api_ref: true,
      host: origin,
      redirect_url: body.redirect_url || `${origin}/checkout/thank-you?ref=${encodeURIComponent(apiRef)}`,
    };

    const res = await fetch("https://api.intasend.com/api/v1/checkout/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-IntaSend-Public-API-Key": publicKey,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || !data?.url) {
      console.error("[IntaSend Checkout] Create failed:", res.status, data);
      return NextResponse.json(
        {
          error:
            data?.errors?.[0]?.detail ||
            "Could not create IntaSend checkout session",
        },
        { status: res.status || 500 }
      );
    }

    return NextResponse.json({
      id: data.id,
      url: data.url,
      api_ref: data.api_ref,
    });
  } catch (error: any) {
    console.error("[IntaSend Checkout] Error:", error?.message);
    return NextResponse.json(
      { error: "Internal checkout error" },
      { status: 500 }
    );
  }
}