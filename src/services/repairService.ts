import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { format, isValid, parseISO } from "date-fns";
import {
  isValidEmail,
  isValidNepalPhone,
  normalizeEmail,
  normalizePhone,
  sanitizeOptionalText,
  sanitizeText,
} from "@/lib/security";

export const REPAIR_STATUSES = [
  "new",
  "assigned",
  "inspection",
  "quote_pending",
  "quote_approved",
  "repairing",
  "quality_check",
  "ready",
  "completed",
  "cancelled",
] as const;

export type RepairStatus = (typeof REPAIR_STATUSES)[number];

export type RepairRequestInput = {
  user_id?: string | null;
  assigned_store_id?: string | null;
  name: string;
  phone: string;
  email?: string | null;
  device_brand: string;
  device_model: string;
  issue_type: string;
  description?: string | null;
  images?: string[];
  estimated_cost?: number | null;
  final_cost?: number | null;
  status?: RepairStatus;
  preferred_date?: string | null;
  guide_id?: string | null;
  device_id?: string | null;
  repair_pricing_id?: string | null;
  part_quality?: string | null;
};

export type RepairRequestRecord = RepairRequestInput & {
  id: string;
  tracking_id: string;
  public_tracking_token?: string;
  internal_notes?: string | null;
  urgency?: string | null;
  status: RepairStatus;
  created_at: string;
  updated_at: string;
  stores?: { name: string; package_slug?: string | null } | null;
};

export type EligibleRepairStore = {
  id: string;
  name: string;
  package_slug: "gold" | "diamond" | string;
};

// A successful write without a usable receipt must not invite another booking.
export class RepairConfirmationError extends Error {
  constructor() {
    super("Your request may have been saved, but its tracking reference could not be confirmed. Contact support before submitting again.");
    this.name = "RepairConfirmationError";
  }
}

export function isValidRepairDate(value: string) {
  if (!value) return true;
  const parsed = parseISO(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parsed)
    && format(parsed, "yyyy-MM-dd") === value && value >= format(new Date(), "yyyy-MM-dd");
}

export function repairStatusLabel(status: string | null | undefined) {
  const normalized =
    status === "in_progress"
      ? "repairing"
      : status === "pending"
        ? "new"
        : status;
  if (normalized === "new") return "New";
  if (normalized === "assigned") return "Assigned";
  if (normalized === "inspection") return "Inspection";
  if (normalized === "quote_pending") return "Quote pending";
  if (normalized === "quote_approved") return "Quote approved";
  if (normalized === "repairing") return "Repairing";
  if (normalized === "quality_check") return "Quality check";
  if (normalized === "ready") return "Ready";
  if (normalized === "completed") return "Completed";
  if (normalized === "cancelled") return "Cancelled";
  return "New";
}

const REPAIR_TRANSITIONS: Record<RepairStatus, readonly RepairStatus[]> = {
  new: ["assigned", "inspection", "cancelled"],
  assigned: ["new", "inspection", "cancelled"],
  inspection: ["quote_pending", "cancelled"],
  quote_pending: ["quote_approved", "inspection", "cancelled"],
  quote_approved: ["inspection", "repairing", "cancelled"],
  repairing: ["quality_check", "ready", "cancelled"],
  quality_check: ["repairing", "ready"],
  ready: ["completed", "repairing"],
  completed: [],
  cancelled: [],
};

export function getAllowedRepairTransitions(
  status: string | null | undefined,
): readonly RepairStatus[] {
  const normalized =
    status === "pending"
      ? "new"
      : status === "in_progress"
        ? "repairing"
        : status;
  return REPAIR_TRANSITIONS[normalized as RepairStatus] ?? [];
}

export async function transitionRepairStatus(
  id: string,
  status: RepairStatus,
  note?: string | null,
) {
  const { data, error } = await supabase.rpc("transition_repair_status", {
    p_repair_id: id,
    p_to_status: status,
    p_note: note ?? null,
  });
  if (error) throw error;
  return data;
}

export async function createRepairRequest(
  values: RepairRequestInput,
): Promise<RepairRequestRecord> {
  const phone = normalizePhone(values.phone);
  if (!isValidNepalPhone(phone)) throw new Error("Invalid Nepal mobile number");
  const email = values.email ? normalizeEmail(values.email) : null;
  if (email && !isValidEmail(email)) throw new Error("Invalid email address");
  if (!isValidRepairDate(values.preferred_date ?? "")) throw new Error("Choose today or a future visit date");

  const payload = {
    ...values,
    user_id: values.user_id ?? null,
    name: sanitizeText(values.name, 120),
    phone,
    email,
    device_brand: sanitizeText(values.device_brand, 80),
    device_model: sanitizeText(values.device_model, 120),
    issue_type: sanitizeText(values.issue_type, 80),
    description: sanitizeOptionalText(values.description, 3000),
    assigned_store_id: values.assigned_store_id ?? null,
    images: values.images ?? [],
    estimated_cost: values.estimated_cost ?? null,
    final_cost: values.final_cost ?? null,
    status: values.status ?? "new",
    repair_pricing_id: values.repair_pricing_id ?? null,
    part_quality: values.part_quality ?? null,
  };
  if (payload.name.length < 2) throw new Error("Enter your full name");
  if (!payload.device_brand || !payload.device_model || !payload.issue_type) {
    throw new Error("Device brand, model and issue are required");
  }

  const toOptional = <T>(val: T | null | undefined): T | undefined => val ?? undefined;

const rpc = await Promise.resolve(supabase.rpc(
    "submit_repair_request",
    {
      p_name: payload.name,
      p_phone: payload.phone,
      p_email: toOptional(payload.email),
      p_device_brand: payload.device_brand,
      p_device_model: payload.device_model,
      p_issue_type: payload.issue_type,
      p_description: toOptional(payload.description),
      p_assigned_store_id: toOptional(payload.assigned_store_id),
      p_images: payload.images,
      p_preferred_date: toOptional(payload.preferred_date),
      p_guide_id: toOptional(payload.guide_id),
      p_device_id: toOptional(payload.device_id),
      p_repair_pricing_id: toOptional(payload.repair_pricing_id),
      p_part_quality: toOptional(payload.part_quality),
    },
  )).catch(() => { throw new RepairConfirmationError(); });
  if (!rpc.error && rpc.data) {
    const confirmation = z.object({
      id: z.string().trim().min(1),
      tracking_id: z.string().trim().nullable().optional(),
      public_tracking_token: z.string().trim().nullable().optional(),
      status: z.enum(REPAIR_STATUSES),
    }).passthrough().refine(record => Boolean(record.public_tracking_token || record.tracking_id)).safeParse(rpc.data);
    if (!confirmation.success) {
      throw new RepairConfirmationError();
    }
    return { ...payload, ...confirmation.data } as RepairRequestRecord;
  }

  // No direct-write fallback: the booking RPC owns price, customer identity and initial state.
  if (rpc.error) {
    if (rpc.status === 0 || rpc.status >= 500) throw new RepairConfirmationError();
    throw rpc.error;
  }
  throw new RepairConfirmationError();
}

export async function getEligibleRepairStores(): Promise<
  EligibleRepairStore[]
> {
  const rpc = await supabase.rpc("get_eligible_repair_stores");
  if (rpc.error) throw rpc.error;
  return (rpc.data ?? []) as EligibleRepairStore[];
}
