import { supabase } from "@/integrations/supabase/client";
import { createRepairRequest } from "@/services/repairService";
import { createExchangeRequest } from "@/services/exchangeService";
import type { Json, TablesInsert } from "@/integrations/supabase/types";
import {
  isValidEmail,
  isValidImei,
  isValidNepalPhone,
  normalizeEmail,
  normalizePhone,
  sanitizeOptionalText,
  sanitizeText,
} from "@/lib/security";

type ContactMessageInsert = TablesInsert<"contact_messages">;
type RepairRequestInsert = TablesInsert<"repair_requests">;
type LeadQuoteInsert = TablesInsert<"leads_quotes">;
type StoreApplicationInsert = TablesInsert<"store_applications">;

type AccountCreator = () => Promise<{ error: Error | null }>;

export type DeviceLeadPayload = {
  brand: string;
  model: string;
  storage: string;
  condition: string;
  defects: string[];
  imei: string;
};

export type LeadSubmissionInput = {
  type: "sell" | "exchange";
  quotedValue: number;
  condition: string;
  defects: string[];
  device: DeviceLeadPayload;
  customer: {
    name: string;
    email: string;
    phone: string;
    password?: string;
  };
  currentUserId?: string | null;
  currentUserEmail?: string | null;
  createAccount?: AccountCreator;
  storeId?: string | null;
};

export type LeadSubmissionResult = {
  hasUserDashboard: boolean;
  usedFallback: boolean;
  requiresEmailConfirmation: boolean;
};

function isMissingTableError(
  error: { message?: string } | null,
  tableName: string,
) {
  const message = error?.message ?? "";
  return message.includes(tableName) || message.includes("schema cache");
}

function isMissingColumnError(
  error: { message?: string; code?: string } | null,
) {
  const message = error?.message ?? "";
  const code = error?.code ?? "";
  return (
    code === "42703" ||
    message.toLowerCase().includes("does not exist") ||
    message.toLowerCase().includes("column")
  );
}

async function resolveCurrentUserId() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function submitContactMessage(values: ContactMessageInsert) {
  const email = normalizeEmail(String(values.email ?? ""));
  if (!isValidEmail(email)) throw new Error("Invalid email address");

  const { error } = await supabase.from("contact_messages").insert({
    ...values,
    name: sanitizeText(String(values.name ?? ""), 120),
    email,
    subject: sanitizeText(String(values.subject ?? ""), 180),
    message: sanitizeText(String(values.message ?? ""), 3000),
  });
  if (error) throw error;
}

export async function submitStoreApplication(values: StoreApplicationInsert) {
  const email = normalizeEmail(String(values.email ?? ""));
  if (!isValidEmail(email)) throw new Error("Invalid email address");

  const phone = normalizePhone(String(values.phone ?? ""));
  if (!isValidNepalPhone(phone)) throw new Error("Invalid Nepal mobile number");

  const sanitizedData = {
    ...values,
    owner_name: sanitizeText(String(values.owner_name ?? ""), 120),
    store_name: sanitizeText(String(values.store_name ?? ""), 120),
    email,
    phone,
    location: sanitizeText(String(values.location ?? ""), 200),
    shop_number: sanitizeOptionalText(String(values.shop_number ?? ""), 80),
    business_type: sanitizeOptionalText(
      String(values.business_type ?? ""),
      120,
    ),
    message: sanitizeOptionalText(String(values.message ?? ""), 3000),
    status: "pending",
  };

  const { error, data } = await supabase
    .from("store_applications")
    .insert(sanitizedData)
    .select();
  if (error) throw error;

  return data?.[0];
}

export async function submitStoreApplicationWithFlow(values: any) {
  try {
    // Flow Step 1: Validate and sanitize inputs
    const email = normalizeEmail(String(values.email ?? ""));
    if (!isValidEmail(email)) throw new Error("Invalid email address");

    const phone = normalizePhone(String(values.phone ?? ""));
    if (!isValidNepalPhone(phone))
      throw new Error("Invalid Nepal mobile number");

    const sanitizedData = {
      ...values,
      owner_name: sanitizeText(String(values.owner_name ?? ""), 120),
      store_name: sanitizeText(String(values.store_name ?? ""), 120),
      email,
      phone,
      location: sanitizeText(String(values.location ?? ""), 200),
      shop_number: sanitizeOptionalText(String(values.shop_number ?? ""), 80),
      business_type: sanitizeOptionalText(
        String(values.business_type ?? ""),
        120,
      ),
      message: sanitizeOptionalText(String(values.message ?? ""), 3000),
      logo_url: sanitizeOptionalText(String(values.logo_url ?? ""), 500),
      license_url: sanitizeOptionalText(String(values.license_url ?? ""), 500),
      whatsapp: sanitizeOptionalText(String(values.whatsapp ?? ""), 32),
      viber: sanitizeOptionalText(String(values.viber ?? ""), 32),
      status: "pending" as const,
    };

    // Flow Step 2: submit through a narrow RPC. Anonymous applicants can INSERT
    // but cannot SELECT application rows, so insert().select() is intentionally
    // avoided to prevent a successful write being reported as a failure.
    const { error: insertError, data: applicationId } = await supabase.rpc(
      "submit_store_application" as any,
      {
        p_owner_name: sanitizedData.owner_name,
        p_store_name: sanitizedData.store_name,
        p_phone: sanitizedData.phone,
        p_email: sanitizedData.email,
        p_location: sanitizedData.location,
        p_shop_number: sanitizedData.shop_number || null,
        p_business_type: sanitizedData.business_type || null,
        p_message: sanitizedData.message || null,
        p_logo_url: sanitizedData.logo_url || null,
        p_license_url: sanitizedData.license_url || null,
        p_whatsapp: sanitizedData.whatsapp || null,
        p_viber: sanitizedData.viber || null,
        p_requested_package_slug: String(
          values.requested_package_slug || "free",
        ),
        p_billing_cycle:
          values.billing_cycle === "yearly" ? "yearly" : "monthly",
      } as any,
    );

    if (insertError) {
      console.error("Database insertion failed:", insertError);
      throw new Error(`Failed to submit application: ${insertError.message}`);
    }

    if (!applicationId || typeof applicationId !== "string")
      throw new Error("Failed to create store application reference");

    const applicationData = { ...sanitizedData, id: applicationId };

    // Flow Step 3: Create audit log entry
    const currentUserId = await resolveCurrentUserId();
    const auditError = await createAuditLogForStoreApplication(
      applicationId,
      currentUserId,
      "store_application.submitted",
      sanitizedData,
    );
    if (auditError) console.warn("Audit log creation failed:", auditError);

    return {
      success: true,
      applicationId,
      applicationData,
      message: "Store application submitted successfully and is pending review",
    };
  } catch (error) {
    console.error("Store application flow error:", error);
    throw error;
  }
}

/** Approval and ownership provisioning are atomic and authorized by the database. */
export async function completeFullStackStoreOnboarding(
  applicationData: { id: string },
  _userId: string,
) {
  const { data, error } = await supabase.rpc("approve_store_application", {
    p_application_id: applicationData.id,
  });
  if (error) throw error;
  if (typeof data !== "string")
    throw new Error("Store approval was not confirmed.");
  return { success: true, storeId: data };
}

async function createAuditLogForStoreApplication(
  applicationId: string,
  userId: string | null,
  action: string,
  data: Json,
) {
  try {
    const { error } = await supabase.from("audit_logs").insert({
      actor_id: userId,
      actor_role: "user",
      action,
      module: "stores",
      target_id: applicationId,
      new_data: data,
      old_data: null,
    });
    return error;
  } catch (err) {
    console.warn("Audit log creation error:", err);
    return err;
  }
}

async function notifyAdminStoreApplicationSubmitted(
  applicationData: Record<string, unknown>,
) {
  try {
    // Send notification to admin via contact message (fallback approach)
    await submitContactMessage({
      name: `Store Application: ${applicationData.store_name}`,
      email: String(applicationData.email ?? "store-app@tamrakarcomplex.com"),
      subject: `New Store Application - ${applicationData.store_name}`,
      message: JSON.stringify(
        {
          type: "store_application_notification",
          application_id: applicationData.id,
          store_name: applicationData.store_name,
          owner_name: applicationData.owner_name,
          phone: applicationData.phone,
          email: applicationData.email,
          location: applicationData.location,
          business_type: applicationData.business_type,
          status: "pending",
          submitted_at: new Date().toISOString(),
        },
        null,
        2,
      ),
    });
  } catch (err) {
    console.warn("Admin notification failed:", err);
  }
}

async function sendApplicationConfirmation(
  applicationData: Record<string, unknown>,
) {
  try {
    // Send confirmation to applicant
    await submitContactMessage({
      name: String(applicationData.owner_name ?? "Applicant"),
      email: String(applicationData.email ?? ""),
      subject: "Store Application Received - Tamrakar Complex",
      message: `
Thank you for applying to Tamrakar Complex!

We have received your store application and will review it shortly.
Application ID: ${applicationData.id}
Store Name: ${applicationData.store_name}
Status: Pending Review

Our approval team will contact you at ${applicationData.phone} or ${applicationData.email} within 2-3 business days.

Best regards,
Tamrakar Complex Team
`,
    });
  } catch (err) {
    console.warn("Confirmation email failed:", err);
  }
}

async function submitExchangeRequest(
  input: LeadSubmissionInput,
  userId: string | null,
) {
  if (input.type !== "exchange") return;

  const oldDevice = {
    brand: sanitizeText(input.device.brand, 80),
    model: sanitizeText(input.device.model, 120),
    storage: sanitizeText(input.device.storage, 40),
    condition: sanitizeText(input.device.condition, 40),
    defects: input.device.defects.map((defect) => sanitizeText(defect, 80)),
    imei: sanitizeText(input.device.imei, 15),
  };

  const notes = JSON.stringify({
    customer_name: sanitizeText(input.customer.name, 120),
    customer_email: normalizeEmail(
      input.customer.email || input.currentUserEmail || "",
    ),
    customer_phone: normalizePhone(input.customer.phone),
    store_id: input.storeId ?? null,
  });

  // Single canonical table: exchange_requests with nullable store_id
  // store_id = null: Official/platform exchange
  // store_id = <uuid>: Store-specific exchange
  return createExchangeRequest({
    storeId: input.storeId ?? null,
    name: input.customer.name,
    phone: input.customer.phone,
    email: input.customer.email || input.currentUserEmail || "",
    oldDevice,
    newDevice: {},
    estimate: input.quotedValue,
  });
}

export async function submitRepairRequest(values: RepairRequestInsert) {
  const phone = normalizePhone(String(values.phone ?? ""));
  if (!isValidNepalPhone(phone)) throw new Error("Invalid Nepal mobile number");
  const email = sanitizeOptionalText(String(values.email ?? ""), 320);
  if (email && !isValidEmail(email)) throw new Error("Invalid email address");
  const sanitizedValues = {
    ...values,
    name: sanitizeText(String(values.name ?? ""), 120),
    phone,
    email,
    device_brand: sanitizeText(String(values.device_brand ?? ""), 80),
    device_model: sanitizeText(String(values.device_model ?? ""), 120),
    issue_type: sanitizeText(String(values.issue_type ?? ""), 80),
    description: sanitizeOptionalText(String(values.description ?? ""), 3000),
  };

  // The RPC sets identity, price and initial state; a failed call must never
  // downgrade into a less restricted legacy table insert.
  return createRepairRequest({
    name: sanitizedValues.name,
    phone,
    email,
    device_brand: sanitizedValues.device_brand,
    device_model: sanitizedValues.device_model,
    issue_type: sanitizedValues.issue_type,
    description: sanitizedValues.description,
    assigned_store_id: values.assigned_store_id ?? null,
    device_id: values.device_id ?? null,
    guide_id: values.guide_id ?? null,
    preferred_date: values.preferred_date ?? null,
    repair_pricing_id: values.repair_pricing_id ?? null,
  });
}

export async function submitLeadQuote(
  input: LeadSubmissionInput,
): Promise<LeadSubmissionResult> {
  const email = normalizeEmail(
    input.customer.email || input.currentUserEmail || "",
  );
  const phone = normalizePhone(input.customer.phone);
  if (email && !isValidEmail(email)) throw new Error("Invalid email address");
  if (!isValidNepalPhone(phone)) throw new Error("Invalid Nepal mobile number");
  if (input.device.imei && !isValidImei(input.device.imei))
    throw new Error("Invalid IMEI");

  let userId = input.currentUserId ?? (await resolveCurrentUserId());
  let requiresEmailConfirmation = false;

  if (!userId && input.createAccount && input.customer.password) {
    const { error } = await input.createAccount();
    if (error) throw error;

    userId = await resolveCurrentUserId();
    requiresEmailConfirmation = !userId;
  }

  if (input.type === "exchange") {
    await submitExchangeRequest(input, userId);
    return {
      hasUserDashboard: Boolean(userId),
      usedFallback: false,
      requiresEmailConfirmation,
    };
  }

  if (userId) {
    const payload: LeadQuoteInsert = {
      user_id: userId,
      name: sanitizeText(input.customer.name, 120),
      email: email || null,
      phone,
      device_brand: sanitizeText(input.device.brand, 80),
      device_model: sanitizeText(input.device.model, 120),
      condition: sanitizeText(input.condition, 40),
      quote_amount:
        Number.isFinite(input.quotedValue) && input.quotedValue >= 0
          ? input.quotedValue
          : null,
      assigned_store: input.storeId || null,
      notes: JSON.stringify({
        storage: input.device.storage,
        defects: input.defects,
        imei: input.device.imei,
      }),
      status: "new",
    };
    const { error } = await supabase.from("leads_quotes").insert(payload);
    if (!error) {
      return {
        hasUserDashboard: true,
        usedFallback: false,
        requiresEmailConfirmation,
      };
    }

    if (!isMissingTableError(error, "leads_quotes")) {
      throw error;
    }
  }

  const fallbackSubject = "Sell Lead - Cash (fallback)";
  const fallbackNote = userId
    ? "Fallback lead: leads_quotes table unavailable"
    : "Fallback lead: account confirmation required";

  await submitContactMessage({
    name: input.customer.name,
    email: email || "no-reply@tamrakarcomplex.com",
    subject: fallbackSubject,
    message: JSON.stringify({
      name: sanitizeText(input.customer.name, 120),
      email,
      phone,
      device: input.device,
      quoted_value: input.quotedValue,
      type: input.type,
      note: fallbackNote,
    }),
  });

  return {
    hasUserDashboard: false,
    usedFallback: true,
    requiresEmailConfirmation,
  };
}
