import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { JsonValue } from "@/types/common";

export type HomepageSetting = {
  id: string;
  key: string;
  value: JsonValue;
  updated_at: string;
};

export type HomepageSettingsRecord = Record<string, JsonValue> & {
  trust_stats?: JsonValue;
  hero?: JsonValue;
  search_box?: JsonValue;
  quick_actions?: JsonValue;
  offers?: JsonValue;
  price_finder?: JsonValue;
  serviceMatrix?: JsonValue;
  marketplace_feed?: JsonValue;
  phone_finder?: JsonValue;
  priceDesk?: JsonValue;
  featured?: JsonValue;
  compare_mini?: JsonValue;
  repair_form?: JsonValue;
  storesAndStories?: JsonValue;
  store_spotlight?: JsonValue;
  poll?: JsonValue;
  chat?: JsonValue;
};

const DEFAULT_SETTINGS: HomepageSettingsRecord = {
  hero: true,
  search_box: true,
  quick_actions: true,
  offers: true,
  price_finder: true,
  serviceMatrix: true,
  marketplace_feed: true,
  phone_finder: false,
  priceDesk: true,
  featured: true,
  compare_mini: false,
  repair_form: true,
  storesAndStories: true,
  store_spotlight: true,
  trust_stats: true,
  poll: true,
  chat: true,
};

export const useHomepageSettings = () => {
  return useQuery<HomepageSettingsRecord | undefined>({
    queryKey: ["homepage_settings"],
    queryFn: async () => {
      try {
        // Try homepage_settings table first
        const { data, error } = await supabase
          .from("homepage_settings")
          .select("*");

        if (!error && data?.length) {
          return data.reduce((acc: HomepageSettingsRecord, item: HomepageSetting) => {
            acc[item.key] = item.value;
            return acc;
          }, {} as HomepageSettingsRecord);
        }

        // Fall back to app_settings key "sections_control"
        const { data: appData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "sections_control")
          .maybeSingle();

        if (appData?.value && typeof appData.value === "object") {
          return appData.value as HomepageSettingsRecord;
        }

        return DEFAULT_SETTINGS;
      } catch {
        return DEFAULT_SETTINGS;
      }
    },
    staleTime: 1000 * 60 * 5,
  });
};
