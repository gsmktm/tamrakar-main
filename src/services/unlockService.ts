import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const unlockInquirySchema = z.object({
  requestKey: z.string().uuid(),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(160),
  serviceType: z.enum(["carrier_unlock", "account_recovery"]),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s()-]/g, "").replace(/^\+?977/, ""))
    .pipe(
      z.string().regex(/^9[678]\d{8}$/, "Enter a valid Nepal mobile number"),
    ),
  ownershipConfirmed: z.literal(true, {
    errorMap: () => ({ message: "Confirm that you own this device" }),
  }),
  dataConsent: z.literal(true, {
    errorMap: () => ({
      message: "Consent is required to process your inquiry",
    }),
  }),
  notes: z.string().trim().max(1000).optional(),
  productId: z.string().uuid().optional(),
});
export type UnlockInquiryInput = Omit<
  z.input<typeof unlockInquirySchema>,
  "ownershipConfirmed" | "dataConsent"
> & { ownershipConfirmed: boolean; dataConsent: boolean };

export async function submitUnlockInquiry(input: UnlockInquiryInput) {
  const value = unlockInquirySchema.parse(input);
  const { data, error } = await supabase.rpc("submit_unlock_inquiry", {
    p_request_key: value.requestKey,
    p_brand: value.brand,
    p_model: value.model,
    p_service_type: value.serviceType,
    p_customer_name: value.customerName,
    p_customer_phone: value.customerPhone,
    p_ownership_confirmed: value.ownershipConfirmed,
    p_data_consent: value.dataConsent,
    p_notes: value.notes || undefined,
    p_product_id: value.productId,
  });
  if (error) throw error;
  if (!data?.id)
    throw new Error("The inquiry could not be confirmed. Please retry.");
  return data;
}
