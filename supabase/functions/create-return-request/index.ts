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

    const { order_id, items, reason, refund_method, notes } = await req.json();

    if (!order_id) throw new Error("Order ID is required");
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("At least one item is required");
    }

    // Verify ownership and get order
    const { data: order, error: orderError } = await userClient
      .from("orders")
      .select(
        "id, user_id, order_status, payment_status, payment_method, total_amount",
      )
      .eq("id", order_id)
      .eq("user_id", user.id)
      .single();

    if (orderError || !order) throw new Error("Order not found or access denied");

    // Check if order is eligible for return
    if (!["delivered", "completed"].includes(order.order_status)) {
      throw new Error("Only delivered orders can be returned");
    }

    // Check each item exists and get details
    const itemIds = items.map((i) => i.order_item_id);
    const { data: orderItems, error: itemsError } = await userClient
      .from("order_items")
      .select("id, order_id, product_id, store_product_id, quantity, price")
      .in("id", itemIds)
      .eq("order_id", order_id);

    if (itemsError) throw itemsError;
    if (!orderItems || orderItems.length !== items.length) {
      throw new Error("Some items not found in this order");
    }

    // Validate quantities
    for (const requestItem of items) {
      const orderItem = orderItems.find((oi) => oi.id === requestItem.order_item_id);
      if (!orderItem) {
        throw new Error(`Item ${requestItem.order_item_id} not found`);
      }
      if (requestItem.quantity <= 0 || requestItem.quantity > orderItem.quantity) {
        throw new Error(`Invalid quantity for item ${requestItem.order_item_id}`);
      }
    }

    // Insert return request
    const { data: returnRequest, error: returnError } = await userClient
      .from("return_requests")
      .insert({
        order_id,
        user_id: user.id,
        reason,
        refund_method: refund_method || "original",
        notes: notes || null,
        status: "requested",
      })
      .select()
      .single();

    if (returnError) throw returnError;

    // Insert return request items
    const returnItems = items.map((item) => ({
      return_request_id: returnRequest.id,
      order_item_id: item.order_item_id,
      quantity: item.quantity,
    }));

    const { error: itemsInsertError } = await userClient
      .from("return_request_items")
      .insert(returnItems);

    if (itemsInsertError) throw itemsInsertError;

    // Update order status to return_requested if all items returned
    const totalRequestedQty = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalOrderQty = orderItems.reduce((sum, i) => sum + i.quantity, 0);

    if (totalRequestedQty >= totalOrderQty) {
      await userClient
        .from("orders")
        .update({ order_status: "return_requested" })
        .eq("id", order_id);
    }

    // Log the action
    await userClient.rpc("log_privileged_action", {
      p_action: "RETURN_REQUESTED",
      p_resource_type: "orders",
      p_resource_table: "return_requests",
      p_resource_id: returnRequest.id,
      p_store_id: null,
      p_customer_id: user.id,
      p_metadata: {
        order_id,
        items: items.map((i) => ({ order_item_id: i.order_item_id, quantity: i.quantity })),
        reason,
        refund_method,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        return_request_id: returnRequest.id,
        message: "Return request submitted successfully",
      }),
      {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error) {
    console.error("Error in create-return-request:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Failed to create return request",
      }),
      {
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        status: 400,
      },
    );
  }
});