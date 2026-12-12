import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
export { normalizeImei, validImei, maskImei } from "../../supabase/functions/_shared/imei";
export const deviceReportSchema = z.object({
  deviceName: z.string().nullable(), modelDescription: z.string().nullable(), warranty: z.string().nullable(),
  simLocked: z.boolean().nullable(), findMyEnabled: z.boolean().nullable(), lostMode: z.boolean().nullable(), usBlacklist: z.string().nullable(),
});
export const imeiRecordSchema = z.object({
  id: z.string().uuid(), last_four: z.string().regex(/^\d{4}$/), service_label: z.string(),
  status: z.enum(["processing", "completed", "unconfirmed"]), report: deviceReportSchema.nullable(), created_at: z.string(), updated_at: z.string(),
});
export type ImeiRecord = z.infer<typeof imeiRecordSchema>;
export async function imeiCapabilities() {
  const { data, error } = await supabase.functions.invoke("imei-check", { body: { action: "capabilities" } });
  if (error) throw new Error("Device reports are currently unavailable. You can still check the number format and visit MDMS.");
  return z.object({ available: z.boolean(), provider: z.string(), serviceLabel: z.string() }).parse(data);
}
export async function requestImeiReport(input: { imei: string; consent: boolean; requestKey: string }) {
  const { data, error } = await supabase.functions.invoke("imei-check", { body: input });
  if (error) {
    let message = "We could not confirm this check. Refresh report history or retry the same request.";
    if (error.context instanceof Response) {
      const body = await error.context.json().catch(() => null);
      if (body && typeof body.error === "string") message = body.error.slice(0, 300);
    }
    throw new Error(message);
  }
  return imeiRecordSchema.parse(data?.record);
}
