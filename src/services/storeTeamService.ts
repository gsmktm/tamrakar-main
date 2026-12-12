import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { STORE_ADMIN_PERMISSION_MODULES } from "@/lib/permissions";

const teamSchema = z.object({
  members: z.array(
    z.object({
      user_id: z.string().uuid(),
      email: z.string().email(),
      role: z.string(),
      status: z.string(),
      permissions: z.array(z.enum(STORE_ADMIN_PERMISSION_MODULES)),
      created_at: z.string().nullable(),
      is_owner: z
        .boolean()
        .nullable()
        .transform((value) => value === true),
    }),
  ),
  plan_name: z.string(),
  staff_limit: z.number().int(),
});
export type StoreTeamMember = z.infer<typeof teamSchema>["members"][number];

// These RPC contracts ship in 20261021093000; validate responses until the
// deployed Supabase schema can regenerate the checked-in type snapshot.
export async function getStoreTeam(storeId: string) {
  const { data, error } = await supabase.rpc(
    "get_store_team" as never,
    { p_store_id: storeId } as never,
  );
  if (error) throw error;
  return teamSchema.parse(data);
}
export async function setStoreTeamMember(
  storeId: string,
  email: string,
  permissions: string[],
) {
  const { data, error } = await supabase.rpc(
    "set_store_team_member" as never,
    {
      p_store_id: storeId,
      p_email: email.trim().toLowerCase(),
      p_permissions: permissions,
    } as never,
  );
  if (error) throw error;
  return z.string().uuid().parse(data);
}
export async function removeStoreTeamMember(storeId: string, userId: string) {
  const { error } = await supabase.rpc(
    "remove_store_team_member" as never,
    {
      p_store_id: storeId,
      p_user_id: userId,
    } as never,
  );
  if (error) throw error;
}
