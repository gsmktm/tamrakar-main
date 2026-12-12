import { createRepairRequest as submitRepairBooking } from "@/services/repairService";
import { createExchangeRequest as submitExchange } from "@/services/exchangeService";
// Store Directory Service - handles stores with package entitlements

import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { VERIFIED_STORE_REFERENCES } from "@/data/verifiedStoreReferences";
import { isDemoStore } from "@/lib/storeAuthenticity";
import {
  getStoreSortOrder,
  validateStoreAgainstPackage,
} from "@/lib/storePackages";
import {
  resolveStorePackageContext,
  type StorePackageRecord,
} from "@/lib/storePackageRuntime";
import { slugify } from "@/lib/utils";

export interface StoreDirectoryItem {
  id: string;
  name: string;
  slug?: string;
  seo_slug?: string;
  seo_title?: string;
  seo_description?: string;
  meta_keywords?: string;
  canonical_url?: string;
  public_status?: string;
  shop_no?: string;
  shop_number?: string;
  complex_zone?: string;
  floor?: string;
  block?: string;
  location: string;
  address?: string;
  description?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  map_url?: string;
  logo_url?: string;
  cover_image_url?: string;
  banner_url?: string;
  reference_only?: boolean;
  directory_source_url?: string;
  directory_checked_at?: string;
  is_verified: boolean;
  is_featured: boolean;
  package_slug: string;
  subscription_status: string;
  subscription_tier?: "diamond" | "gold" | "silver" | "free" | null;
  subscription_tier_name?: string;
  has_active_subscription?: boolean;
  subscription_end_date?: string | null;
  services?: string[];
  services_json: unknown[];
  opening_hours: unknown;
  social_links_json: unknown;
  theme_slug: string;
  status: string;
  entitlements: Record<string, unknown>; // From getStoreEntitlements
}

export type StoreDirectoryFilters = {
  package_slug?: string;
  complex_zone?: string;
  service?: string;
  floor?: string;
  block?: string;
  is_verified?: boolean;
  is_featured?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
};

type StoreSource = Omit<
  Partial<StoreDirectoryItem>,
  "services" | "services_json" | "subscription_tier"
> & {
  services?: unknown;
  services_json?: unknown;
  subscription_tier?: string | null;
  plan_slug?: string | null;
  opening_hours_text?: string | null;
  package?: StorePackageRecord | null;
  store_packages?: StorePackageRecord | null;
};

export type StoreProfileUpdate = Pick<
  TablesUpdate<"stores">,
  | "name"
  | "slug"
  | "shop_no"
  | "location"
  | "description"
  | "phone"
  | "whatsapp"
  | "email"
  | "website"
  | "map_url"
  | "logo_url"
  | "cover_image_url"
  | "banner_url"
  | "services"
  | "services_json"
  | "opening_hours_text"
  | "social_links_json"
  | "theme_slug"
>;

function normalizeServices(store: {
  services?: unknown;
  services_json?: unknown;
}) {
  if (Array.isArray(store.services)) return store.services.map(String);
  if (Array.isArray(store.services_json))
    return store.services_json.map(String);
  return [];
}

async function withStoreQueryTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs = 3000,
): Promise<T | { data: null; error: Error; count?: null }> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<{ data: null; error: Error; count: null }>((resolve) => {
      globalThis.setTimeout(
        () =>
          resolve({
            data: null,
            error: new Error("store_directory_timeout"),
            count: null,
          }),
        timeoutMs,
      );
    }),
  ]);
}

export function normalizeStore(
  store: StoreSource,
): StoreDirectoryItem & { sort_order: number } {
  // Prefer package.slug from join (source of truth), fall back to package_slug column, then subscription_tier
  const packageContext = resolveStorePackageContext({
    ...store,
    package_slug:
      store.package_slug || store.plan_slug || store.subscription_tier,
  });
  const packageSlug = packageContext.effectivePackageSlug;
  const hasActivePackage = packageSlug !== "free";
  const normalizedName = String(store.name ?? "store").trim();
  const fallbackSlug = slugify(normalizedName) || String(store.id ?? "");

  return {
    id: String(store.id),
    reference_only: store.reference_only,
    directory_source_url: store.directory_source_url,
    directory_checked_at: store.directory_checked_at,
    name: normalizedName,
    slug: store.seo_slug || store.slug || fallbackSlug,
    seo_slug: store.seo_slug || store.slug || fallbackSlug,
    seo_title: store.seo_title,
    seo_description: store.seo_description,
    meta_keywords: store.meta_keywords,
    canonical_url: store.canonical_url,
    public_status: store.public_status || "draft",
    shop_no: store.shop_number || store.shop_no || undefined,
    shop_number: store.shop_number || store.shop_no || undefined,
    complex_zone: store.complex_zone || "inside",
    floor: store.floor || undefined,
    location: store.location || "New Road, Kathmandu",
    address: store.address,
    description: store.description,
    phone: store.phone,
    whatsapp: store.whatsapp,
    email: store.email,
    website: store.website,
    map_url: store.map_url,
    logo_url: store.logo_url,
    cover_image_url: store.banner_url || store.cover_image_url,
    banner_url: store.banner_url || store.cover_image_url,
    is_verified:
      Boolean(store.is_verified) &&
      packageContext.entitlements.canHaveVerifiedBadge,
    is_featured:
      Boolean(store.is_featured) && packageContext.entitlements.canBeFeatured,
    package_slug: packageSlug,
    subscription_status: store.subscription_status || "inactive",
    subscription_tier: packageSlug,
    subscription_tier_name:
      packageSlug === "free"
        ? "Basic"
        : packageSlug.charAt(0).toUpperCase() + packageSlug.slice(1),
    has_active_subscription: hasActivePackage,
    subscription_end_date: store.subscription_end_date || null,
    services: normalizeServices(store),
    services_json: Array.isArray(store.services_json)
      ? store.services_json
      : normalizeServices(store),
    opening_hours: store.opening_hours_text || store.opening_hours || {},
    social_links_json: store.social_links_json || {},
    theme_slug: packageContext.entitlements.availableThemes.includes(
      store.theme_slug || "basic",
    )
      ? store.theme_slug || "basic"
      : "basic",
    status: store.status || "active",
    entitlements: packageContext.entitlements,
    sort_order: getStoreSortOrder(packageSlug),
  };
}

function mergeReferenceStores(stores: StoreDirectoryItem[]) {
  const live = stores.filter(store => !isDemoStore(store));
  const seen = new Set(live.flatMap(store => [store.slug, slugify(store.name)]).filter(Boolean));
  return [...live, ...VERIFIED_STORE_REFERENCES.filter(store => !seen.has(store.slug) && !seen.has(slugify(store.name))).map(normalizeStore)];
}

function sortStoresByPackage(
  stores: Array<StoreDirectoryItem & { sort_order?: number }>,
) {
  stores.sort((a, b) => {
    const aOrder = a.sort_order ?? getStoreSortOrder(a.package_slug);
    const bOrder = b.sort_order ?? getStoreSortOrder(b.package_slug);
    if (aOrder !== bOrder) return bOrder - aOrder;
    if (Number(a.is_featured) !== Number(b.is_featured))
      return Number(b.is_featured) - Number(a.is_featured);
    if (Number(a.is_verified) !== Number(b.is_verified))
      return Number(b.is_verified) - Number(a.is_verified);
    return a.name.localeCompare(b.name);
  });
  return stores;
}

function applyLegacyStoreFilters(
  stores: Array<StoreDirectoryItem & { sort_order?: number }>,
  filters?: StoreDirectoryFilters,
) {
  let list = stores.filter(
    (store) =>
      (!store.status || store.status === "active") &&
      (!store.public_status || store.public_status === "published"),
  );
  if (filters?.package_slug)
    list = list.filter((store) => store.package_slug === filters.package_slug);
  if (filters?.complex_zone)
    list = list.filter((store) => store.complex_zone === filters.complex_zone);
  if (filters?.floor)
    list = list.filter((store) => store.floor === filters.floor);
  if (filters?.block)
    list = list.filter((store) => store.block === filters.block);
  if (filters?.service) {
    const requested = filters.service.toLowerCase();
    list = list.filter((store) =>
      store.services?.some((service) =>
        service.toLowerCase().includes(requested),
      ),
    );
  }
  if (filters?.is_verified !== undefined)
    list = list.filter((store) => store.is_verified === filters.is_verified);
  if (filters?.is_featured !== undefined)
    list = list.filter((store) => store.is_featured === filters.is_featured);
  if (filters?.search) {
    const query = filters.search.toLowerCase();
    list = list.filter(
      (store) =>
        store.name.toLowerCase().includes(query) ||
        store.location.toLowerCase().includes(query) ||
        store.address?.toLowerCase().includes(query) ||
        store.shop_no?.toLowerCase().includes(query) ||
        store.services?.some((service) =>
          service.toLowerCase().includes(query),
        ) ||
        store.description?.toLowerCase().includes(query),
    );
  }
  if (filters?.offset || filters?.limit) {
    const start = filters.offset || 0;
    const end = start + (filters.limit || 50);
    list = list.slice(start, end);
  }
  return list;
}

function findLocalStoreFallback(identifier: {
  type: "id" | "slug" | "shop_no";
  value: string;
  complex_zone?: string;
}) {
  const value = identifier.value.toLowerCase();
  const compactValue = value.replace(/[^a-z0-9]/g, "");
  return VERIFIED_STORE_REFERENCES.find(
    (store) => {
      const normalized = normalizeStore(store);
      if (
        identifier.complex_zone &&
        normalized.complex_zone !== identifier.complex_zone
      )
        return false;
      if (identifier.type === "shop_no")
        return String(normalized.shop_no || "").toLowerCase() === value;
      return (
        normalized.id.toLowerCase() === value ||
        String(normalized.slug || "").toLowerCase() === value ||
        String(normalized.seo_slug || "").toLowerCase() === value ||
        slugify(normalized.name) === value ||
        normalized.name.toLowerCase().replace(/[^a-z0-9]/g, "") === compactValue
      );
    },
  );
}

export const storeDirectoryService = {
  // Get all stores for directory with entitlements
  async getStoresForDirectory(filters?: StoreDirectoryFilters) {
    const query = supabase.from("stores")
      .select("*")
      .eq("status", "active").eq("public_status", "published")
      .or("slug.is.null,and(slug.not.like.demo-store-%,slug.neq.tamrakar-demo-store)")
      .order("name", { ascending: true });
    const result = await withStoreQueryTimeout(query);
    const published = (result.data || []).filter(row => row.status === "active" && row.public_status === "published" && !isDemoStore(row));
    const combined = sortStoresByPackage(mergeReferenceStores(published.map(normalizeStore)));
    const matching = applyLegacyStoreFilters(combined, { ...filters, limit: undefined, offset: undefined });
    const start = Math.max(0, filters?.offset || 0);
    return {
      data: matching.slice(start, filters?.limit ? start + filters.limit : undefined),
      count: matching.length,
      isFallback: !!result.error,
    };
  },

  async getStoresList(filters?: StoreDirectoryFilters) {
    return this.getStoresForDirectory(filters);
  },

  async getPublicStoreBySlug(slug: string) {
    return this.getStoreByIdentifier({ type: "slug", value: slug });
  },

  // Get store by various identifiers
  async getStoreByIdentifier(identifier: {
    type: "id" | "slug" | "shop_no";
    value: string;
    complex_zone?: string;
  }) {
    let builder = supabase
      .from("stores")
      .select("*")
      .eq("status", "active").eq("public_status", "published");
    if (identifier.type === "slug") {
      const value = identifier.value.replace(/[(),]/g, "");
      builder = builder.or(`slug.eq.${value},seo_slug.eq.${value}`);
    } else if (identifier.type === "shop_no") {
      builder = builder.eq("shop_no", identifier.value);
      if (identifier.complex_zone)
        builder = builder.eq("complex_zone", identifier.complex_zone);
    } else {
      builder = builder.eq("id", identifier.value);
    }
    const { data, error } = await withStoreQueryTimeout(builder.maybeSingle());

    if (error) {
      const local = findLocalStoreFallback(identifier);
      if (local) return normalizeStore(local);
      throw error;
    }

    if (!data) {
      const local = findLocalStoreFallback(identifier);
      return local ? normalizeStore(local) : null;
    }

    return isDemoStore(data) || data.status !== "active" || data.public_status !== "published" ? null : normalizeStore(data);
  },

  // Get store products (if allowed by package)
  async getStoreProducts(storeId: string) {
    const store = await this.getStoreByIdentifier({
      type: "id",
      value: storeId,
    });

    if (!store?.entitlements.canListProducts) {
      return [];
    }

    const { data, error } = await supabase
      .from("store_products")
      .select("*")
      .eq("store_id", storeId)
      .eq("status", "active")
      .gt("stock_quantity", 0)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Get store listings (if marketplace enabled)
  async getStoreListings(storeId: string) {
    const store = await this.getStoreByIdentifier({
      type: "id",
      value: storeId,
    });

    if (!store?.entitlements.canEnableMarketplace) {
      return [];
    }

    const { data, error } = await supabase
      .from("sell_listings")
      .select("*")
      .eq("store_id", storeId)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Profile writes cannot carry package, payment or ownership fields.
  async updateStore(storeId: string, updates: StoreProfileUpdate) {
    const { data, error } = await supabase
      .from("stores")
      .update(updates)
      .eq("id", storeId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getStoreAdminProfile(userId: string) {
    const { data: memberships, error: membershipError } = await supabase
      .from("store_admins")
      .select("store_id")
      .eq("user_id", userId)
      .eq("status", "active")
      .limit(1);
    if (membershipError) throw membershipError;

    let query = supabase.from("stores").select("*, package:store_packages(*)");
    query = memberships?.[0]?.store_id
      ? query.eq("id", memberships[0].store_id)
      : query.or(`owner_user_id.eq.${userId},owner_id.eq.${userId}`);
    const { data, error } = await query.limit(1).maybeSingle();
    if (error) throw error;
    return data;
  },

  async updateStoreProfile(storeId: string, payload: StoreProfileUpdate) {
    return this.updateStore(storeId, payload);
  },

  async createStoreProduct(
    storeId: string,
    payload: Omit<TablesInsert<"store_products">, "store_id">,
  ) {
    const slug = String(
      payload.slug || slugify(String(payload.title || "product")),
    );
    const { data, error } = await supabase
      .from("store_products")
      .insert({ ...payload, store_id: storeId, slug })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async createStoreAccessory(
    storeId: string,
    payload: Omit<TablesInsert<"store_accessories">, "store_id">,
  ) {
    const slug = String(
      payload.slug || slugify(String(payload.title || "accessory")),
    );
    const { data, error } = await supabase
      .from("store_accessories")
      .insert({ ...payload, store_id: storeId, slug })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async createRepairService(
    storeId: string,
    payload: Omit<TablesInsert<"store_repair_services">, "store_id">,
  ) {
    const { data, error } = await supabase
      .from("store_repair_services")
      .insert({ ...payload, store_id: storeId })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async createExchangeRequest(
    storeId: string,
    payload: Record<string, unknown>,
  ) {
    const id = await submitExchange({
      storeId,
      name: String(payload.customer_name ?? ""),
      phone: String(payload.customer_phone ?? ""),
      email: String(payload.customer_email ?? ""),
      oldDevice: (payload.old_device ?? {}) as Record<string, unknown>,
      newDevice: (payload.new_device ?? {}) as Record<string, unknown>,
      estimate:
        payload.trade_in_value == null ? null : Number(payload.trade_in_value),
    });
    return { submitted: true, id };
  },

  async createRepairRequest(storeId: string, payload: Record<string, unknown>) {
    const request = await submitRepairBooking({
      assigned_store_id: storeId,
      name: String(payload.customer_name ?? payload.name ?? ""),
      phone: String(payload.customer_phone ?? payload.phone ?? ""),
      email: String(payload.email ?? ""),
      device_brand: String(payload.device_brand ?? ""),
      device_model: String(payload.device_model ?? ""),
      issue_type: String(payload.issue_type ?? ""),
      description: String(payload.description ?? ""),
    });
    return {
      submitted: true,
      id: request.id,
      tracking_id: request.public_tracking_token || request.tracking_id,
    };
  },

  async createStoreLead(storeId: string, payload: Record<string, unknown>) {
    const { error, status } = await supabase
      .from("store_leads")
      .insert({ ...payload, store_id: storeId });
    if (error) throw error;
    return { submitted: status >= 200 && status < 300 };
  },

  async assignStorePackage(storeId: string, packageId: string) {
    const { data, error } = await supabase
      .from("stores")
      .update({ package_id: packageId })
      .eq("id", storeId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async enforcePackageLimit(
    storeId: string,
    featureName: "product" | "accessory" | "repair",
  ) {
    const { data: store, error } = await supabase
      .from("stores")
      .select("*, package:store_packages(*)")
      .eq("id", storeId)
      .single();
    if (error) throw error;
    const { entitlements } = resolveStorePackageContext(store);
    const table =
      featureName === "product"
        ? "store_products"
        : featureName === "accessory"
          ? "store_accessories"
          : "store_repair_services";
    const limit =
      featureName === "product"
        ? entitlements.productListingLimit
        : featureName === "accessory"
          ? entitlements.accessoryListingLimit
          : entitlements.repairServiceLimit;
    const { count, error: countError } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId);
    if (countError) throw countError;
    return count != null && count < limit;
  },
};
