import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";
import { assertAllowedOrigin, getCorsHeaders } from "../_shared/cors.ts";
import { normalizeImei, validImei, parseImeiCheckReport } from "../_shared/imei.ts";

Deno.serve(async req => {
  const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...getCorsHeaders(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return respond({});
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  try { assertAllowedOrigin(req); } catch { return respond({ error: "Origin not allowed" }, 403); }
  try {
    const url = Deno.env.get("SUPABASE_URL"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const providerKey = Deno.env.get("IMEICHECK_NET_API_KEY"), hashSecret = Deno.env.get("IMEI_HASH_SECRET");
    if (!url || !serviceKey) return respond({ error: "Device reports are temporarily unavailable" }, 503);
    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: settings, error: settingsError } = await db.from("imei_check_settings").select("*").eq("id", true).single();
    let input;
    try { if (Number(req.headers.get("content-length")) > 2048) return respond({ error: "Request too large" }, 413); const body = await req.text(); if (body.length > 2048) return respond({ error: "Request too large" }, 413); input = JSON.parse(body); } catch { return respond({ error: "Invalid request" }, 400); }
    if (!input || typeof input !== "object") return respond({ error: "Invalid request" }, 400);
    const available = !settingsError && settings?.enabled && settings?.terms_confirmed && Boolean(providerKey && hashSecret && hashSecret.length >= 32);
    if (input.action === "capabilities") return respond({ available: Boolean(available), provider: "IMEICheck.net", serviceLabel: settings?.service_label || "Device information" });
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return respond({ error: "Sign in to request a device report" }, 401);
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return respond({ error: "Sign in to request a device report" }, 401);
    if (!available) return respond({ error: "Provider reports are not enabled yet. Number validation and the official MDMS link remain available." }, 503);
    const imei = typeof input.imei === "string" ? normalizeImei(input.imei) : "";
    if (!validImei(imei) || input.consent !== true || typeof input.requestKey !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(input.requestKey)) return respond({ error: "Enter a valid IMEI and confirm permission to check it" }, 400);
    const hmacKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(hashSecret!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const digest = await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(`${auth.user.id}:${settings.service_id}:${imei}`));
    const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,"0")).join("");
    const { data: reservation, error: reserveError } = await db.rpc("reserve_imei_check", { p_user_id: auth.user.id, p_request_key: input.requestKey, p_fingerprint: fingerprint, p_last_four: imei.slice(-4), p_service_id: settings.service_id });
    if (reserveError || !reservation?.record?.id) return respond({ error: reserveError?.code === "P0001" ? "Daily check limit reached. Please try later." : "This check could not be started. Please refresh and try again." }, reserveError?.code === "P0001" ? 429 : 409);
    if (!reservation.run) return respond({ record: reservation.record });
    let report = null;
    try {
      const response = await fetch("https://api.imeicheck.net/v1/checks", { method: "POST", redirect: "error", headers: { Authorization: `Bearer ${providerKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ deviceId: imei, serviceId: settings.service_id }), signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error("Provider response unavailable");
      const body = await response.text();
      if (body.length > 64000) throw new Error("Unexpected provider response");
      report = parseImeiCheckReport(JSON.parse(body), imei);
    } catch { /* Never log identifiers, API keys or provider payloads. Do not retry paid calls. */ }
    const { data: saved, error: saveError } = await db.from("imei_check_reports").update({ status: report ? "completed" : "unconfirmed", report, updated_at: new Date().toISOString() }).eq("id", reservation.record.id).eq("status", "processing").select("id,user_id,request_key,last_four,service_id,service_label,status,report,created_at,updated_at").single();
    if (saveError || !saved) return respond({ error: "The provider call started, but its result could not be saved. Check your report history before trying again." }, 503);
    return respond({ record: saved });
  } catch {
    return respond({ error: "The device check could not be confirmed. Check your report history, then retry the same request if needed." }, 503);
  }
});
