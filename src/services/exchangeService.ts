import { supabase } from "@/integrations/supabase/client";
import {
  isValidEmail,
  isValidNepalPhone,
  normalizeEmail,
  normalizePhone,
  sanitizeText,
} from "@/lib/security";

export type ExchangeSubmission = {
  storeId?: string | null;
  name: string;
  phone: string;
  email: string;
  oldDevice: Record<string, unknown>;
  newDevice?: Record<string, unknown>;
  estimate?: number | null;
};
export async function createExchangeRequest(
  input: ExchangeSubmission,
): Promise<string> {
  const name = sanitizeText(input.name, 120);
  const phone = normalizePhone(input.phone);
  const email = normalizeEmail(input.email);
  if (name.length < 2) throw new Error("Enter your full name.");
  if (!isValidNepalPhone(phone))
    throw new Error("Enter a valid Nepal mobile number.");
  if (!isValidEmail(email))
    throw new Error(
      "Enter an email address so you can review your offer in your verified account.",
    );
  if (!String(input.oldDevice.model ?? "").trim())
    throw new Error("Enter your device model.");
  if (
    input.estimate != null &&
    (!Number.isFinite(input.estimate) ||
      input.estimate < 0 ||
      input.estimate > 10000000)
  )
    throw new Error("Enter a valid indicative estimate.");
  const { data, error } = await supabase.rpc(
    "submit_exchange_request" as never,
    {
      p_store_id: input.storeId ?? null,
      p_name: name,
      p_phone: phone,
      p_email: email,
      p_old_device: input.oldDevice,
      p_new_device: input.newDevice ?? {},
      p_estimate: input.estimate ?? null,
    } as never,
  );
  if (error) throw error;
  if (
    typeof data !== "string" ||
    !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(data)
  ) {
    throw new Error(
      "Your exchange request was not confirmed. Please try again.",
    );
  }
  return data;
}

export async function claimGuestExchangeRequests(): Promise<number> {
  const { data, error } = await supabase.rpc(
    "claim_my_exchange_requests" as never,
  );
  if (error) throw error;
  if (typeof data !== "number" || !Number.isInteger(data) || data < 0)
    throw new Error("Your guest requests could not be linked. Please retry.");
  return data;
}
export type ExchangeRequest = {
  id: string;
  user_id: string | null;
  store_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  old_device: Record<string, unknown>;
  new_device: Record<string, unknown>;
  trade_in_value: number | null;
  offered_value: number | null;
  offer_revision: number;
  status: string;
  notes: string | null;
  created_at: string;
};
export const exchangeTransitions: Record<string, string[]> = {
  pending: ["contacted", "rejected"],
  new: ["contacted", "rejected"],
  contacted: ["inspected", "rejected"],
  inspected: ["offered", "rejected"],
  offered: ["offered", "rejected"],
  accepted: ["completed", "cancelled"],
};
export async function listExchangeRequests(
  options: { userId?: string; storeIds?: string[] } = {},
) {
  // The server checks the authenticated, verified email. No email or user ID
  // supplied by the browser is allowed to claim someone else's guest request.
  if (options.userId) await claimGuestExchangeRequests();
  let query = supabase
    .from("exchange_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (options.userId) query = query.eq("user_id" as never, options.userId);
  if (options.storeIds) {
    if (!options.storeIds.length) return [];
    query = query.in("store_id", options.storeIds);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as ExchangeRequest[];
}
export async function updateExchange(
  request: ExchangeRequest,
  status: string,
  offer?: number,
  note?: string,
) {
  const { data, error } = await supabase.rpc(
    "update_exchange_workflow" as never,
    {
      p_request_id: request.id,
      p_status: status,
      p_offer_value: offer ?? null,
      p_note: note || null,
    } as never,
  );
  if (error) throw error;
  if (!data) throw new Error("The exchange update was not confirmed.");
}
export async function respondToExchange(
  request: ExchangeRequest,
  accept: boolean,
) {
  const { data, error } = await supabase.rpc(
    "respond_to_exchange_offer" as never,
    {
      p_request_id: request.id,
      p_accept: accept,
      p_offer_revision: request.offer_revision,
    } as never,
  );
  if (error) throw error;
  if (!data) throw new Error("Your response was not confirmed.");
}
