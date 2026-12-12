import { useQuery } from "@tanstack/react-query";
import { supabase, resetSupabaseRestCircuit } from "@/integrations/supabase/client";
import { MARKETPLACE_SETTINGS_KEY, normalizeMarketplaceSettings } from "@/lib/marketplaceSettings";

export const marketplaceSettingsQueryKey = ["marketplace-settings"];

export function useMarketplaceSettings() {
  const query = useQuery({
    queryKey: marketplaceSettingsQueryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings")
        .select("value").eq("key", MARKETPLACE_SETTINGS_KEY).maybeSingle();
      if (error) throw error;
      return normalizeMarketplaceSettings(data?.value);
    },
    staleTime: 60_000,
    retry: false,
  });
  return { ...query, retry: () => { resetSupabaseRestCircuit(); return query.refetch(); } };
}
