import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  assertAllowedOrigin,
  getCorsHeaders,
  requireUser,
} from "../_shared/cors.ts";
import {
  assertPaymentAttempt,
  validGatewayReceipt,
} from "../_shared/paymentValidation.ts";

interface PaymentProviderRow {
  slug: string;
  mode: "sandbox" | "production" | "demo";
  merchant_code: string | null;
  secret_key: string | null;
  config: Record<string, unknown> | null;
}
interface VerificationResult {
  verified: boolean;
  transient: boolean;
}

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
    const body = await req.json();
    const provider = body.provider ?? "esewa";
    if (!["esewa", "khalti"].includes(provider))
      throw new Error("Unsupported payment provider");
    const transaction = body.transaction_data ?? body;
    const orderId = transaction.oid ?? body.orderId ?? body.order_id;
    const reference =
      provider === "khalti"
        ? (body.pidx ?? body.refId)
        : (transaction.refId ?? transaction.ref_id ?? transaction.rid);
    if (
      typeof orderId !== "string" ||
      typeof reference !== "string" ||
      !reference ||
      reference.length > 200
    )
      throw new Error("Missing transaction reference");
    const { data: order, error: orderError } = await db
      .from("orders")
      .select(
        "id,user_id,total_amount,payment_method,payment_status,order_status",
      )
      .eq("id", orderId)
      .single();
    if (orderError || !order || order.user_id !== user.id)
      throw new Error("Order not found");
    const { data: attempt, error: attemptError } = await db
      .from("payments")
      .select("id,amount,provider,provider_transaction_id,status")
      .eq("order_id", orderId)
      .eq("provider", provider)
      .eq("provider_transaction_id", reference)
      .in("status", ["pending", "completed"])
      .maybeSingle();
    if (attemptError) throw new Error("Payment attempt could not be checked");
    assertPaymentAttempt(order, attempt, provider, reference);
    if (order.payment_status === "paid" && attempt.status === "completed")
      return respond({ success: true, message: "Payment already verified" });
    if (
      order.payment_status !== "pending" ||
      attempt.status !== "pending" ||
      ["cancelled", "refunded", "failed"].includes(order.order_status)
    )
      throw new Error("Order cannot be paid in its current state");
    const amount = Number(order.total_amount);
    if (
      provider === "esewa" &&
      Number(transaction.amt ?? transaction.amount) !== amount
    )
      throw new Error("Payment amount mismatch");
    const { data: config, error: configError } = await db.rpc(
      "get_payment_provider_for_checkout",
      { p_slug: provider },
    );
    if (configError || !config)
      return respond(
        {
          success: false,
          error: "Payment provider is temporarily unavailable. Please retry.",
        },
        503,
      );
    const settings = config as PaymentProviderRow;
    if (
      settings.mode === "demo" ||
      (settings.mode === "sandbox" &&
        Deno.env.get("ALLOW_SANDBOX_PAYMENTS") !== "true")
    )
      throw new Error("Test payment providers cannot settle live orders");
    const result =
      provider === "esewa"
        ? await verifyEsewaPayment(
            amount,
            reference,
            settings.mode,
            settings.merchant_code ?? Deno.env.get("ESEWA_MERCHANT_ID") ?? "",
          )
        : await verifyKhaltiPayment(amount, reference, settings.mode, settings);
    if (!result.verified) {
      // Keep the saved attempt retryable; a browser redirect cannot prove a payment failed.
      return respond(
        {
          success: false,
          error: result.transient
            ? "Payment verification is not complete yet. Please check again."
            : "The gateway has not confirmed this payment.",
        },
        409,
      );
    }
    const { data: settlement, error: settlementError } = await db.rpc(
      "settle_verified_order_payment",
      {
        p_order_id: orderId,
        p_provider: provider,
        p_transaction_id: reference,
        p_amount: amount,
        p_response: {
          provider,
          reference,
          mode: settings.mode,
          verified: true,
        },
      },
    );
    if (settlementError || settlement?.success !== true)
      throw new Error(
        "Payment could not be recorded. Please retry verification or contact support.",
      );
    return respond({
      success: true,
      message: "Payment verified and order updated",
    });
  } catch (error) {
    return respond(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Payment verification failed",
      },
      400,
    );
  }
});

async function verifyEsewaPayment(
  amount: string | number,
  refId: string,
  mode: "sandbox" | "production",
  productCode: string,
): Promise<VerificationResult> {
  // eSewa v2 Verification
  try {
    const host =
      mode === "production" ? "epay.esewa.com.np" : "rc-epay.esewa.com.np";
    const url = `https://${host}/api/epay/transaction/status/v2?product_code=${encodeURIComponent(productCode)}&total_amount=${amount}&transaction_uuid=${encodeURIComponent(refId)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Gateway/network errors are transient: do not treat them as a definitive
    // payment failure (the customer may genuinely have paid).
    if (!response.ok) {
      console.error("eSewa status API returned", response.status);
      return { verified: false, transient: true };
    }

    const result = await response.json();

    // eSewa v2 response status: "COMPLETE", "PENDING", "FAILED".
    // PENDING is not definitive — keep the payment retryable.
    if (result.status === "PENDING")
      return { verified: false, transient: true };
    if (result.status !== "COMPLETE")
      return { verified: false, transient: false };

    // Also validate the reported amount and uuid so a COMPLETE response for
    // a different transaction or amount cannot settle this order.
    return {
      verified: validGatewayReceipt("esewa", result, refId, Number(amount)),
      transient: false,
    };
  } catch (error) {
    console.error("eSewa verification error:", error);
    return { verified: false, transient: true };
  }
}

async function verifyKhaltiPayment(
  amount: string | number,
  pidx: string,
  mode: "sandbox" | "production",
  provider: PaymentProviderRow,
): Promise<VerificationResult> {
  // Khalti ePayment lookup: POST /epayment/lookup/ with the pidx.
  try {
    const secretKey = provider.secret_key ?? Deno.env.get("KHALTI_SECRET_KEY");
    if (!secretKey) return { verified: false, transient: false };

    const config = provider.config ?? {};
    const sandboxBase =
      (config.sandbox_url as string) ?? "https://dev.khalti.com/api/v2";
    const prodBase = (config.prod_url as string) ?? "https://khalti.com/api/v2";
    const baseUrl = mode === "production" ? prodBase : sandboxBase;

    const response = await fetch(`${baseUrl}/epayment/lookup/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${secretKey}`,
      },
      body: JSON.stringify({ pidx }),
    });

    if (!response.ok) {
      console.error("Khalti lookup API returned", response.status);
      return { verified: false, transient: true };
    }

    const result = await response.json();

    // Khalti lookup status values include "Completed", "Pending", "Refunded",
    // "Canceled" (case-sensitive).
    if (result.status === "Pending")
      return { verified: false, transient: true };
    if (result.status !== "Completed")
      return { verified: false, transient: false };

    // Validate amount (Khalti reports total_amount in paisa) and that the
    // lookup's purchase_order_id matches the order being settled.
    return {
      verified: validGatewayReceipt("khalti", result, pidx, Number(amount)),
      transient: false,
    };
  } catch (error) {
    console.error("Khalti verification error:", error);
    return { verified: false, transient: true };
  }
}
