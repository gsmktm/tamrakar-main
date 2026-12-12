import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  assertAllowedOrigin,
  getCorsHeaders,
  requireUser,
} from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: getCorsHeaders(req) });
  const respond = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
    });
  try {
    assertAllowedOrigin(req);
    if (req.method !== "POST") throw new Error("POST is required");
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const user = await requireUser(
      req,
      url,
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    );
    const db = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    );
    const { order_id, payment_method } = await req.json();
    if (
      typeof order_id !== "string" ||
      !["cod", "esewa", "khalti"].includes(payment_method)
    )
      throw new Error("Valid order and payment method required");
    const { data: order, error: orderError } = await db
      .from("orders")
      .select(
        "id,user_id,total_amount,payment_status,payment_method,order_status,inventory_released_at",
      )
      .eq("id", order_id)
      .eq("user_id", user.id)
      .single();
    if (orderError || !order) throw new Error("Order not found");
    if (
      payment_method !== order.payment_method ||
      order.payment_status !== "pending" ||
      ["cancelled", "refunded", "failed"].includes(order.order_status) ||
      order.inventory_released_at
    )
      throw new Error("This order cannot start a payment");
    if (payment_method === "cod") {
      if (order.order_status !== "confirmed")
        throw new Error("Cash order has not been confirmed");
      const { error } = await db.rpc("create_order_commissions", {
        p_order_id: order_id,
      });
      if (error) throw new Error("Could not prepare cash order. Please retry.");
      return respond({
        success: true,
        message: "Order confirmed for Cash on Delivery",
      });
    }
    const { data: provider, error: configError } = await db.rpc(
      "get_payment_provider_for_checkout",
      { p_slug: payment_method },
    );
    if (configError || !provider || !provider.is_ready || !provider.is_enabled)
      throw new Error("This payment method is currently unavailable");
    if (
      provider.mode === "demo" ||
      (provider.mode === "sandbox" &&
        Deno.env.get("ALLOW_SANDBOX_PAYMENTS") !== "true")
    )
      throw new Error("Test payment providers cannot process live orders");
    const site = Deno.env.get("SITE_URL");
    const secret =
      provider.secret_key ??
      Deno.env.get(
        payment_method === "esewa" ? "ESEWA_SECRET_KEY" : "KHALTI_SECRET_KEY",
      );
    const merchant =
      provider.merchant_code ?? Deno.env.get("ESEWA_MERCHANT_ID");
    if (!site || !secret || (payment_method === "esewa" && !merchant))
      throw new Error("Payment configuration is incomplete");
    const { data: claim, error: claimError } = await db.rpc(
      "claim_order_payment_session",
      { p_order_id: order_id, p_user_id: user.id, p_provider: payment_method },
    );
    if (claimError || !claim?.payment_id)
      throw new Error(
        claimError?.message || "Payment session could not be prepared",
      );
    if (claim.session) return respond(claim.session);
    let session: Record<string, unknown>;
    let reference = claim.reference as string;
    if (payment_method === "esewa") {
      const paymentData = {
        amount: Number(claim.amount),
        tax_amount: 0,
        total_amount: Number(claim.amount),
        transaction_uuid: reference,
        product_code: merchant,
        product_service_charge: 0,
        product_delivery_charge: 0,
        success_url: `${site}/order-success?oid=${order_id}`,
        failure_url: `${site}/order-failed?oid=${order_id}`,
        signed_field_names: "total_amount,transaction_uuid,product_code",
      };
      const signature = await generateEsewaSignature(
        `total_amount=${paymentData.total_amount},transaction_uuid=${reference},product_code=${merchant}`,
        secret,
      );
      session = {
        success: true,
        payment_url:
          provider.mode === "production"
            ? "https://epay.esewa.com.np/api/epay/main/v2/form"
            : "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
        payment_data: { ...paymentData, signature },
      };
    } else {
      const base =
        provider.mode === "production"
          ? "https://khalti.com/api/v2"
          : "https://dev.khalti.com/api/v2";
      const response = await fetch(`${base}/epayment/initiate/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Key ${secret}`,
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          return_url: `${site}/order-success?oid=${order_id}&provider=khalti`,
          website_url: site,
          amount: Math.round(Number(claim.amount) * 100),
          purchase_order_id: order_id,
          purchase_order_name: `Tamrakar Order ${order_id.slice(0, 8)}`,
        }),
      });
      if (!response.ok) {
        // A rejected request is safe to retry; an ambiguous server/network failure
        // keeps the claim for reconciliation instead of issuing another pidx.
        if (
          response.status >= 400 &&
          response.status < 500 &&
          response.status !== 408 &&
          response.status !== 429
        ) {
          await db
            .from("payments")
            .update({ status: "failed" })
            .eq("id", claim.payment_id)
            .eq("session_claim_token", claim.claim_token)
            .is("session_payload", null);
        }
        throw new Error(
          "Khalti payment could not be initiated. Retry or contact support with your order reference.",
        );
      }
      const initiated = await response.json();
      if (
        typeof initiated.pidx !== "string" ||
        typeof initiated.payment_url !== "string" ||
        !/^https:\/\/(pay|test-pay)\.khalti\.com\//.test(initiated.payment_url)
      )
        throw new Error("Khalti returned an invalid payment session");
      reference = initiated.pidx;
      session = { success: true, redirect_url: initiated.payment_url };
    }
    const { data: saved, error: saveError } = await db.rpc(
      "complete_order_payment_session",
      {
        p_payment_id: claim.payment_id,
        p_claim_token: claim.claim_token,
        p_transaction_id: reference,
        p_session: session,
        p_provider_mode: provider.mode,
      },
    );
    if (saveError || saved?.success !== true)
      throw new Error(
        "Payment session could not be saved. Retry from your order.",
      );
    return respond(saved);
  } catch (error) {
    return respond(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Payment session could not be created",
      },
      400,
    );
  }
});

async function generateEsewaSignature(
  data: string,
  secret: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}
