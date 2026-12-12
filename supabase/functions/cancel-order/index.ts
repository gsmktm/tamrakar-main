import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  assertAllowedOrigin,
  getCorsHeaders,
  requireUser,
} from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: getCorsHeaders(req) });
  }

  try {
    assertAllowedOrigin(req);
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    if (!supabaseUrl || !anonKey) {
      throw new Error("Server configuration missing");
    }

    const user = await requireUser(req, supabaseUrl, anonKey);
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
    });

    const { order_id, reason } = await req.json();
    if (!order_id) throw new Error("Order ID is required");

    // Verify ownership and get order details
    const { data: order, error: orderError } = await userClient
      .from("orders")
      .select(
        "id, user_id, total_amount, payment_method, payment_status, order_status, checkout_idempotency_key, shipping_address, contact_info, notes, created_at",
      )
      .eq("id", order_id)
      .eq("user_id", user.id)
      .single();

    if (orderError || !order) throw new Error("Order not found or access denied");

    // Check if order can be cancelled
    const cancellableStatuses = [
      "pending",
      "confirmed",
      "processing",
      "pending_payment",
    ];
    if (!cancellableStatuses.includes(order.order_status)) {
      throw new Error(
        `Order cannot be cancelled in current status: ${order.order_status}`,
      );
    }

    // Check payment status - if paid and not COD, need to initiate refund
    if (order.payment_status === "paid" && order.payment_method !== "cod") {
      // For online payments, we can't auto-cancel; need admin/refund flow
      throw new Error(
        "Paid orders require support assistance for cancellation and refund. Please contact support.",
      );
    }

    // Use RPC to cancel order atomically
    const { data, error: rpcError } = await userClient.rpc("cancel_order", {
      p_order_id: order_id,
      p_reason: reason || "Customer requested cancellation",
    });

    if (rpcError) throw rpcError;

    return new Response(
      JSON.stringify({ success: true, message: "Order cancelled successfully" }),
      {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error) {
    console.error("Error in cancel-order:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Cancellation failed",
      }),
      {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        status: 400,
      },
    );
  }
});