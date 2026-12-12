import { useQuery } from "@tanstack/react-query";
import { supabase, resetSupabaseRestCircuit } from "@/integrations/supabase/client";
import { useCrudResource } from "@/hooks/useCrudResource";
import { marketplaceSearchFilter } from "@/lib/marketplaceFilters";
import { isDemoStore } from "@/lib/storeAuthenticity";
import { resolveListingImage } from "@/lib/phoneImages";

export type MarketplaceListingRecord = {
  id: string;
  source_type?: "store_product" | "user_listing";
  user_id?: string | null;
  owner_user_id: string | null;
  store_id: string | null;
  store_name?: string | null;
  catalog_product_id?: string | null;
  stock?: number | null;
  created_by?: string | null;
  listing_type: string | null;
  title: string | null;
  brand: string | null;
  model: string | null;
  category: string | null;
  condition: string | null;
  price: number | null;
  description: string | null;
  images: string[] | null;
  location: string | null;
  status: string | null;
  verified: boolean | null;
  featured: boolean | null;
  is_featured?: boolean | null;
  contact_info?: string | null;
  created_at: string;
  updated_at: string;
  store_slug?: string | null;
  store_seo_slug?: string | null;
  store_logo_url?: string | null;
  store_is_verified?: boolean | null;
  store_is_featured?: boolean | null;
  store_package_slug?: string | null;
  tier_weight?: number | null;
  store?: {
    id: string;
    name: string;
    slug?: string | null;
    seo_slug?: string | null;
    location?: string | null;
    logo_url?: string | null;
    is_verified?: boolean | null;
    is_featured?: boolean | null;
    package_slug?: string | null;
    subscription_status?: string | null;
  } | null;
};

export type MarketplaceListingsParams = {
  category?: string;
  condition?: string;
  min_price?: number;
  max_price?: number;
  search?: string;
  store_id?: string;
  brands?: string[];
  conditions?: string[];
  limit?: number;
  offset?: number;
  sort_by?: string;
};

const marketplaceRequestSignal = () => AbortSignal.timeout(4000);

export function useMarketplaceListings(params: MarketplaceListingsParams = {}) {
  const query = useQuery({
    queryKey: ["marketplace-listings", params],
    staleTime: 3 * 60 * 1000, // 3 min — marketplace listings change frequently
    retry: false,
    queryFn: async () => {
      let request = (supabase as any)
        .from("public_marketplace_items")
        .select("*", { count: "exact" })
        .eq("status", "active")
        .or("store_slug.is.null,and(store_slug.not.like.demo-store-%,store_slug.neq.tamrakar-demo-store)");

      if (params.store_id) {
        request = request.eq("store_id", params.store_id);
      }
      if (params.category && params.category !== "all") {
        request = request.ilike("category", params.category === "used" ? "%mobile%" : `%${params.category}%`);
        if (params.category === "used") request = request.in("condition", ["used", "like_new", "refurbished", "fair"]);
      }
      if (params.condition && params.condition !== "all") {
        request = request.eq("condition", params.condition);
      }
      if (params.brands && params.brands.length > 0) {
        request = request.in("brand", params.brands);
      }
      if (params.conditions && params.conditions.length > 0) {
        request = request.in("condition", params.conditions);
      }
      if (params.min_price !== undefined) {
        request = request.gte("price", params.min_price);
      }
      if (params.max_price !== undefined) {
        request = request.lte("price", params.max_price);
      }
      if (params.search) {
        request = request.or(marketplaceSearchFilter(params.search));
      }

      if (params.sort_by === "price_asc") {
        request = request.order("price", { ascending: true });
      } else if (params.sort_by === "price_desc") {
        request = request.order("price", { ascending: false });
      } else if (params.sort_by === "oldest") {
        request = request.order("created_at", { ascending: true });
      } else {
        request = request.order("created_at", { ascending: false });
      }

      if (params.limit) {
        const from = params.offset || 0;
        const to = from + params.limit - 1;
        request = request.range(from, to);
      }
      request = request.order("id", { ascending: true }).abortSignal(marketplaceRequestSignal());

      let data: MarketplaceListingRecord[] | null = null;
      let count: number | null = null;
      let error: unknown = null;
      try {
        const result = await request;
        data = result.data as MarketplaceListingRecord[] | null;
        count = result.count;
        error = result.error;
      } catch (requestError) {
        error = requestError;
      }
      
      if (error) throw error;

      return {
        listings: ((data as MarketplaceListingRecord[]) ?? []).filter(row => !isDemoStore({name: row.store_name, slug: row.store_slug, seo_slug: row.store_seo_slug})).map(normalizeListing),
        total: count || 0,
      };
    },
  });

  const resource = useCrudResource<MarketplaceListingRecord>({
    table: "sell_listings",
    queryKey: "marketplace-listings",
    orderBy: "created_at",
  });

  return {
    data: query.data,
    loading: query.isLoading,
    error: query.error,
    refetch: () => { resetSupabaseRestCircuit(); return query.refetch(); },
    createListing: resource.create,
    updateListing: resource.update,
    deleteListing: resource.remove,
    approveListing: (id: string) => resource.update({ id, payload: { status: "active" } }),
    rejectListing: (id: string) => resource.update({ id, payload: { status: "rejected" } }),
  };
}

function normalizeListing(listing: MarketplaceListingRecord): MarketplaceListingRecord {
  const rawImages = Array.isArray(listing.images)
    ? listing.images
    : listing.images
      ? Object.values(listing.images as unknown as Record<string, string>).filter(Boolean)
      : [];

  const resolvedFirst = resolveListingImage(
    listing.title ?? null,
    listing.brand ?? null,
    rawImages,
    listing.model ?? null,
  );
  const images: string[] = resolvedFirst
    ? [resolvedFirst, ...rawImages.filter((u) => u !== resolvedFirst)]
    : rawImages;

  // Merge flat store_* columns (from view) into the store object
  const storeFromFlat = listing.store_id
    ? {
        id: listing.store_id,
        name: listing.store_name ?? "Store",
        slug: listing.store_slug ?? null,
        seo_slug: listing.store_seo_slug ?? null,
        location: listing.location ?? "Nepal",
        logo_url: listing.store_logo_url ?? null,
        is_verified: listing.store_is_verified ?? null,
        is_featured: listing.store_is_featured ?? null,
        package_slug: listing.store_package_slug ?? null,
        subscription_status: null,
      }
    : null;

  return {
    ...listing,
    owner_user_id: listing.owner_user_id ?? listing.user_id ?? listing.created_by ?? null,
    user_id: listing.user_id ?? listing.owner_user_id ?? listing.created_by ?? null,
    listing_type: listing.listing_type ?? listing.source_type ?? "sell",
    stock: listing.source_type === "user_listing" ? 1 : listing.stock ?? null,
    images,
    verified: listing.verified ?? false,
    featured: listing.featured ?? listing.is_featured ?? false,
    store: listing.store
      ? {
          ...listing.store,
          is_featured: listing.store?.is_featured ?? listing.store_is_featured ?? null,
          package_slug: listing.store?.package_slug ?? listing.store_package_slug ?? null,
        }
      : storeFromFlat,
  };
}
