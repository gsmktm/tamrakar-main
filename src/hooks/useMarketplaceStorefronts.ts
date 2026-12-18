import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase, resetSupabaseRestCircuit } from "@/integrations/supabase/client";
import { normalizeStorefrontFeed } from "@/lib/marketplaceStorefronts";

export function useMarketplaceStorefronts(seed: string, enabled = true) {
  const query = useQuery({
    queryKey: ["marketplace-storefronts", seed], enabled,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.rpc("get_marketplace_storefronts", { p_seed: seed, p_limit: 4 }).abortSignal(signal);
      if (error) throw error;
      return normalizeStorefrontFeed(data);
    },
    staleTime: 30_000, gcTime: 60_000, retry: false,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
  return { ...query, retry: () => { resetSupabaseRestCircuit(); return query.refetch(); } };
}
