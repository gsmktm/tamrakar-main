import { z } from "zod";
import { isDemoStore } from "@/lib/storeAuthenticity";

const storeSchema = z.object({
  id: z.string().min(1), name: z.string().min(1),
  slug: z.string().nullish(), seo_slug: z.string().nullish(),
  logo_url: z.string().nullish(), cover_url: z.string().nullish(),
  location: z.string().nullish(), description: z.string().nullish(),
  package_slug: z.enum(["silver", "gold", "diamond"]),
  is_verified: z.boolean().default(false), theme_slug: z.string().optional(),
  used_phone_count: z.number().nonnegative().optional(),
});
const listingSchema = z.object({
  id: z.string().min(1), store_id: z.string(), title: z.string(),
  price: z.number().positive(), stock: z.number().positive(),
  category: z.literal("mobile"), status: z.literal("active"),
  condition: z.enum(["used", "like_new", "refurbished", "fair"]),
  images: z.array(z.string()).nullish(), brand: z.string().nullish(), model: z.string().nullish(),
});
export type MarketplaceStorefront = z.infer<typeof storeSchema>;
export type StorefrontPhone = z.infer<typeof listingSchema>;
export type StorefrontFeed = {
  diamond: MarketplaceStorefront[];
  gold: MarketplaceStorefront[];
  used_phone_stores: { store: MarketplaceStorefront; listings: StorefrontPhone[]; total: number }[];
  counts: { diamond: number; gold: number; used_phone_stores: number };
};

const envelopeSchema = z.object({
  diamond: z.array(z.unknown()), gold: z.array(z.unknown()), used_phone_stores: z.array(z.unknown()),
  counts: z.object({ diamond: z.number().nonnegative(), gold: z.number().nonnegative(), used_phone_stores: z.number().nonnegative() }),
});
export function normalizeStorefrontFeed(value: unknown): StorefrontFeed {
  const data = envelopeSchema.parse(value);
  const stores = (rows: unknown[], tier: "diamond" | "gold") => {
    const seen = new Set<string>();
    return rows.flatMap(row => {
      const result = storeSchema.safeParse(row);
      if (!result.success || result.data.package_slug !== tier || isDemoStore(result.data) || seen.has(result.data.id)) return [];
      seen.add(result.data.id);
      return [result.data];
    }).slice(0, 4);
  };
  const seenGroups = new Set<string>();
  const used = data.used_phone_stores.flatMap(row => {
    const group = z.object({ store: storeSchema, listings: z.array(z.unknown()), total: z.number().nonnegative() }).safeParse(row);
    if (!group.success || isDemoStore(group.data.store) || seenGroups.has(group.data.store.id)) return [];
    const seen = new Set<string>();
    const listings = group.data.listings.flatMap(item => {
      const phone = listingSchema.safeParse(item);
      if (!phone.success || phone.data.store_id !== group.data.store.id || seen.has(phone.data.id)) return [];
      seen.add(phone.data.id);
      return [phone.data];
    }).slice(0, 4);
    if (!listings.length) return [];
    seenGroups.add(group.data.store.id);
    return [{ ...group.data, listings }];
  }).slice(0, 4);
  return { diamond: stores(data.diamond, "diamond"), gold: stores(data.gold, "gold"), used_phone_stores: used, counts: data.counts };
}
