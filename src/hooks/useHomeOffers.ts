import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type HomeOffer = Tables<"home_offers">;
export const useHomeOffers = () =>
  useQuery({
    queryKey: ["marketplace-active-offers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_offers")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    retry: 1,
  });
