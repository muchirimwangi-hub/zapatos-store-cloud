import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user?.email) {
      return NextResponse.json(
        { error: "Please sign in to view your orders." },
        { status: 401 }
      );
    }

    const isGoogle =
      user.app_metadata?.provider === "google" ||
      (Array.isArray(user.app_metadata?.providers) &&
        user.app_metadata.providers.includes("google"));
    const isVerified = Boolean(user.email_confirmed_at) || isGoogle;

    if (!isVerified) {
      return NextResponse.json({
        orders: [],
        unverifiedEmail: true,
      });
    }

    const normalizedEmail = user.email.trim().toLowerCase();
    const admin = createAdminClient();

    const { data: orders, error: ordersError } = await admin
      .from("orders")
      .select(
        `
        id,
        created_at,
        status,
        total_amount,
        shipping_cost,
        discount_amount,
        amount_paid,
        tracking_number,
        shipping_address,
        order_items (
          product_id,
          product_variant_id,
          quantity,
          price,
          product_name,
          variant_name
        )
      `
      )
      .ilike("email", escapeLikePattern(normalizedEmail))
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("[GET /api/orders] query error:", ordersError.message);
      return NextResponse.json(
        { error: "Could not load orders right now." },
        { status: 500 }
      );
    }

    const safeOrders = (orders || []).map((order: any) => {
      const addr =
        order.shipping_address && typeof order.shipping_address === "object"
          ? order.shipping_address
          : {};

      return {
        id: String(order.id),
        created_at: order.created_at ?? null,
        status: String(order.status || "processing"),
        total_amount: Number(order.total_amount) || 0,
        shipping_cost: Number(order.shipping_cost) || 0,
        discount_amount: Number(order.discount_amount) || 0,
        amount_paid: Number(order.amount_paid) || 0,
        tracking_number: order.tracking_number ? String(order.tracking_number) : null,
        order_number: addr.order_number ? String(addr.order_number) : null,
        region: addr.region ? String(addr.region) : "",
        address: addr.address ? String(addr.address) : "",
        payment_gateway: addr.payment_gateway ? String(addr.payment_gateway) : null,
        items: Array.isArray(order.order_items)
          ? order.order_items.map((item: any) => ({
              product_id: item.product_id ?? null,
              product_variant_id: item.product_variant_id ?? null,
              quantity: Number(item.quantity) || 0,
              price: Number(item.price) || 0,
              product_name: String(item.product_name || "Item"),
              variant_name: String(item.variant_name || "Standard"),
            }))
          : [],
      };
    });

    return NextResponse.json(
      { orders: safeOrders, unverifiedEmail: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: any) {
    console.error("[GET /api/orders] fatal error:", err?.message);
    return NextResponse.json(
      { error: "Could not load orders right now." },
      { status: 500 }
    );
  }
}