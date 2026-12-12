import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import type { UnlockInquiry } from "@/integrations/supabase/schema";

export interface MasterBrand {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
}

export interface MasterModel {
  id: string;
  brand_id: string;
  series_id: string | null;
  name: string;
  slug: string;
  model_number: string | null;
  release_year: number | null;
  image: string | null;
  brands?: MasterBrand;
}

export interface MasterVariant {
  id: string;
  model_id: string;
  ram: string | null;
  storage: string | null;
  color: string | null;
  condition_type: "new" | "used" | "refurbished";
  models?: MasterModel;
}

export interface StoreInventory {
  id: string;
  model_id: string;
  variant_id: string;
  store_id: string;
  price: number;
  stock_quantity: number;
  condition: string;
  warranty: string | null;
  models?: MasterModel;
  variants?: MasterVariant;
  stores?: any; // To be typed if needed
}

export interface MasterModelWithBrand {
  id: string;
  brand_id: string;
  series_id: string | null;
  name: string;
  slug: string;
  model_number: string | null;
  release_year: number | null;
  image: string | null;
  brands?: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
}

export function useMasterModels(brandIdOrSlug?: string) {
  return useQuery({
    queryKey: ["master-models", brandIdOrSlug],
    queryFn: async () => {
      let query = supabase.from("phone_models").select(`
        *,
        brands!inner(id, name, slug, logo)
      `);
      if (brandIdOrSlug) {
        const isUUID =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
            brandIdOrSlug,
          );
        if (isUUID) {
          query = query.eq("brand_id", brandIdOrSlug);
        } else {
          query = query.eq("brands.slug", brandIdOrSlug);
        }
      }
      const { data, error } = await query.order("name");
      if (error) throw error;
      return data as MasterModel[];
    },
  });
}

export function useStoreInventory(storeId?: string, modelId?: string) {
  return useQuery({
    queryKey: ["store-inventory", storeId, modelId],
    queryFn: async () => {
      let query = supabase.from("store_products").select("*");
      if (storeId) query = query.eq("store_id", storeId);
      if (modelId) query = query.eq("model_id", modelId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

function isSchemaMissingError(
  error: { code?: string; message?: string } | null,
) {
  const code = (error?.code as string | undefined) ?? "";
  const message = ((error?.message as string | undefined) ?? "").toLowerCase();
  return (
    code === "PGRST200" ||
    code === "PGRST202" ||
    code === "PGRST205" ||
    message.includes("schema cache") ||
    message.includes("could not find the table") ||
    message.includes("could not find a relationship")
  );
}

// Supabase generated types in this repo may not include the full Repair catalog schema yet.
// Casting keeps the app compiling while still returning strongly-typed data from our adapters.

export interface RepairCategory {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  image: string | null;
  description: string | null;
}

export interface RepairDevice {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  brand: string;
  model_number: string | null;
  image: string | null;
  summary: string | null;
  specifications: Record<string, unknown>;
}

export type RepairDeviceWithCategory = RepairDevice & {
  repair_categories: RepairCategory | null;
};

export type UnlockDevice = Omit<
  Tables<"unlock_catalog">,
  "supported_features"
> & {
  supported_features: string[];
};

export type UnlockRequest = UnlockInquiry;

export function useUnlockCatalog(brand?: string) {
  return useQuery({
    queryKey: ["unlock-catalog", brand],
    queryFn: async () => {
      let query = supabase.from("unlock_catalog").select("*");
      if (brand) {
        query = query.eq("brand", brand);
      }
      const { data, error } = await query.order("model");

      if (error) throw error;
      return (data ?? []).map((device): UnlockDevice => ({
        ...device,
        supported_features: device.supported_features ?? [],
      }));
    },
  });
}

export function useUnlockRequests(userId?: string) {
  return useQuery({
    queryKey: ["unlock-requests", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from("unlock_requests").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useRepairCategories(parentId: string | null = null) {
  return useQuery({
    queryKey: ["repair-categories", parentId],
    queryFn: async () => {
      let query = supabase.from("repair_categories").select("*");
      if (parentId) {
        query = query.eq("parent_id", parentId);
      } else {
        query = query.is("parent_id", null);
      }
      const { data, error } = await query.order("name");
      if (error) {
        if (isSchemaMissingError(error)) return [];
        throw error;
      }
      return (data ?? []) as RepairCategory[];
    },
  });
}

export function useRepairCategory(slug: string) {
  return useQuery({
    queryKey: ["repair-category", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("repair_categories")
        .select(
          `
          *,
          children:repair_categories!repair_categories_parent_id_fkey(*),
          repair_devices (*)
        `,
        )
        .eq("slug", slug)
        .single();
      if (error) {
        if (isSchemaMissingError(error)) return null;
        throw error;
      }
      return data;
    },
    enabled: !!slug,
  });
}

export interface RepairGuide {
  id: string;
  device_id: string;
  title: string;
  slug: string;
  image: string | null;
  summary: string | null;
  difficulty: "easy" | "moderate" | "difficult" | "very_difficult";
  time_estimate: string | null;
  guide_type: string;
  author: string | null;
}

export interface RepairStep {
  id: string;
  guide_id: string;
  step_number: number;
  title: string | null;
  content: string;
  images: string[];
  video_url: string | null;
}

export interface RepairTool {
  id: string;
  name: string;
  url: string | null;
  image: string | null;
}

export interface RepairPart {
  id: string;
  name: string;
  url: string | null;
  image: string | null;
  estimated_price: number | null;
}

export type RepairGuideFull = RepairGuide & {
  published?: boolean;
  repair_devices:
    | (RepairDeviceWithCategory & { repair_categories: RepairCategory | null })
    | null;
  steps: RepairStep[];
  tools: RepairTool[];
  parts: RepairPart[];
};

export function useRepairDevices() {
  return useQuery({
    queryKey: ["repair-devices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("repair_devices")
        .select("*")
        .order("name");
      if (error) {
        if (isSchemaMissingError(error)) return [];
        throw error;
      }
      return (data ?? []) as RepairDevice[];
    },
  });
}

export function useRepairDevice(slug: string) {
  return useQuery({
    queryKey: ["repair-device", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("repair_devices")
        .select(
          `
          *,
          repair_categories (*)
        `,
        )
        .eq("slug", slug)
        .single();
      if (error) {
        if (isSchemaMissingError(error)) return null;
        throw error;
      }
      return data;
    },
    enabled: !!slug,
  });
}

export function useRepairGuides(deviceId?: string) {
  return useQuery({
    queryKey: ["repair-guides", deviceId],
    queryFn: async () => {
      let query = supabase.from("repair_guides").select("*");
      if (deviceId) {
        query = query.eq("device_id", deviceId);
      }
      const { data, error } = await query.order("title");
      if (error) {
        if (isSchemaMissingError(error)) return [];
        throw error;
      }
      return (data ?? []) as RepairGuide[];
    },
    enabled: !!deviceId,
  });
}

export function useRepairGuide(slug: string) {
  return useQuery<RepairGuideFull | null>({
    queryKey: ["repair-guide", slug],
    queryFn: async () => {
      const { data: guide, error: guideError } = await supabase
        .from("repair_guides")
        .select(
          `
          *,
          repair_devices (
            *,
            repair_categories (*)
          ),
          repair_steps (*),
          repair_guide_tools (repair_tools (*)),
          repair_guide_parts (repair_parts (*))
        `,
        )
        .eq("slug", slug)
        .single();

      if (guideError) {
        if (isSchemaMissingError(guideError)) return null;
        throw guideError;
      }

      if (!guide) return null;

      // Flatten the tools and parts
      const guideRecord = guide as Record<string, unknown>;
      const steps = (
        Array.isArray(guideRecord.repair_steps)
          ? (guideRecord.repair_steps as RepairStep[])
          : []
      )
        .slice()
        .sort((a, b) => (a.step_number ?? 0) - (b.step_number ?? 0));
      const tools = (
        Array.isArray(guideRecord.repair_guide_tools)
          ? (guideRecord.repair_guide_tools as unknown[])
          : []
      )
        .map((gt) => (gt as Record<string, unknown>)?.repair_tools)
        .filter(Boolean) as RepairTool[];
      const parts = (
        Array.isArray(guideRecord.repair_guide_parts)
          ? (guideRecord.repair_guide_parts as unknown[])
          : []
      )
        .map((gp) => (gp as Record<string, unknown>)?.repair_parts)
        .filter(Boolean) as RepairPart[];

      return {
        ...guideRecord,
        steps,
        tools,
        parts,
      } as RepairGuideFull;
    },
    enabled: !!slug,
  });
}
