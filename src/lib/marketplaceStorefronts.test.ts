import { describe, expect, it } from "vitest";
import { normalizeStorefrontFeed } from "./marketplaceStorefronts";
import { normalizeMarketplaceSettings, isMarketplaceBannerImage } from "./marketplaceSettings";
import { resolveStorePackageContext } from "./storePackageRuntime";
import { storeMarketplaceBenefits, storeMarketplaceReadiness } from "./storeMarketplaceBenefits";

const store = { id: "store-a", name: "Local store", slug: "local-store", package_slug: "gold", is_verified: false };
const phone = { id: "phone-a", store_id: store.id, title: "Used phone", price: 100, stock: 1, category: "mobile", condition: "used", status: "active" };
const feed = { diamond: [], gold: [store], used_phone_stores: [{ store, listings: [phone], total: 1 }], counts: { diamond: 0, gold: 6, used_phone_stores: 1 } };

describe("marketplace storefront contract", () => {
  it("caps each tier at four unique matching stores", () => {
    const result = normalizeStorefrontFeed({ ...feed, gold: [store, store, { ...store, package_slug: "silver" }, ...Array.from({ length: 6 }, (_, id) => ({ ...store, id: String(id) }))] });
    expect(result.gold).toHaveLength(4);
    expect(new Set(result.gold.map(row => row.id)).size).toBe(4);
    expect(result.counts.gold).toBe(6);
  });
  it("excludes demo stores", () => expect(normalizeStorefrontFeed({ ...feed, gold: [{ ...store, slug: "demo-store-0001" }] }).gold).toEqual([]));
  it("keeps only available used phones from their displayed store", () => {
    const result = normalizeStorefrontFeed({ ...feed, used_phone_stores: [{ store, total: 6, listings: [phone, phone, { ...phone, store_id: "other" }, { ...phone, stock: 0 }, { ...phone, condition: "new" }, { ...phone, price: -1 }] }] });
    expect(result.used_phone_stores[0].listings).toEqual([phone]);
  });
  it("treats a missing RPC response as failure rather than fake empty stock", () => expect(() => normalizeStorefrontFeed(null)).toThrow());
});

describe("marketplace configuration", () => {
  it("keeps explicit disabled sections and bounds rotation", () => {
    expect(normalizeMarketplaceSettings({ goldEnabled: false, rotationSeconds: 1 })).toMatchObject({ goldEnabled: false, rotationSeconds: 10 });
    expect(normalizeMarketplaceSettings({ rotationSeconds: Infinity }).rotationSeconds).toBe(15);
  });
  it("rejects unsafe banner image URLs", () => {
    for (const url of ["javascript:alert(1)", "//untrusted.test/image", "/\\untrusted.test", "http://plain.test/image"]) expect(isMarketplaceBannerImage(url)).toBe(false);
    expect(isMarketplaceBannerImage("/marketplace/shop-mobile.webp")).toBe(true);
  });
});

describe("marketplace subscription eligibility", () => {
  const active = { package: { slug: "gold", is_active: true, product_limit: 50, featured_enabled: true }, subscription_status: "active" };
  it.each([
    { subscription_start_date: "2999-01-01" },
    { subscription_end_date: "2000-01-01" },
    { package: { ...active.package, is_active: false } },
    { store_subscriptions: { status: "active", is_enabled: true, end_date: "2000-01-01" } },
    { store_subscriptions: { status: "suspended", is_enabled: true } },
  ])("downgrades invalid paid activation %#", override => expect(resolveStorePackageContext({ ...active, ...override }).effectivePackageSlug).toBe("free"));
  it("requires publication and an effective paid plan", () => {
    expect(storeMarketplaceReadiness({ ...active, status: "active", public_status: "draft" }).ready).toBe(false);
    expect(storeMarketplaceReadiness({ ...active, status: "active", public_status: "published" }).ready).toBe(true);
  });
  it("uses canonical benefits for all four tiers", () => {
    expect(storeMarketplaceBenefits({ slug: "free" }).usedPhones).toBe(false);
    expect(storeMarketplaceBenefits({ slug: "silver" }).usedPhones).toBe(true);
    expect(storeMarketplaceBenefits({ slug: "gold", featured_enabled: true }).showcaseTier).toBe("gold");
    expect(storeMarketplaceBenefits({ slug: "diamond", featured_enabled: true }).themes).toContain("atelier");
    expect(storeMarketplaceBenefits({ slug: "gold", featured_enabled: false }).showcaseTier).toBeNull();
  });
});
