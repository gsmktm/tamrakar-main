import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { storeMarketplaceBenefits } from "@/lib/storeMarketplaceBenefits";
export type StorePackage = Tables<"store_packages">;
export function useStorePackages() {
  return useQuery({
    queryKey: ["public-store-packages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order")
        .order("price");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60000,
    retry: 1,
  });
}
export function storePackageFeatures(plan: Partial<StorePackage>) {
  const marketplace = storeMarketplaceBenefits(plan);
  const limit = (value: number | null | undefined) =>
    value == null
      ? "Not configured"
      : value < 0 || value >= 100000
        ? "Unlimited"
        : value.toLocaleString();
  return [
    `${limit(plan.product_limit)} product listings`,
    `${limit(plan.accessory_limit)} accessory listings`,
    `${limit(plan.staff_limit)} team members`,
    marketplace.usedPhones ? "Used-phone inventory in the marketplace, grouped by your store" : "Basic store directory profile",
    marketplace.showcaseLabel,
    `${marketplace.themes.length} store themes included`,
    plan.repair_enabled ? "Repair service management" : null,
    plan.exchange_enabled ? "Exchange request management" : null,
    plan.analytics_level && plan.analytics_level !== "none"
      ? `${plan.analytics_level} analytics`
      : null,
    plan.featured_enabled ? "Featured directory placement" : null,
    plan.verified_badge_enabled ? "Verified badge after store verification" : null,
    plan.homepage_promotion_enabled ? "Homepage promotion" : null,
  ].filter((feature): feature is string => !!feature);
}
