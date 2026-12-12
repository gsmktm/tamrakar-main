import { isDemoStore } from "@/lib/storeAuthenticity";
import {
  resolveStorePackageContext,
  type StorePackageSource,
  type StorePackageRecord,
} from "@/lib/storePackageRuntime";
import { getStorePackageMeta } from "@/lib/storePackages";

/** Marketplace placement is a tier benefit, independent of billing frequency. */
export function storeMarketplaceBenefits(plan: StorePackageRecord) {
  const context = resolveStorePackageContext({
    package: plan,
    subscription_status: "active",
  });
  const tier = context.effectivePackageSlug;
  const usedPhones = context.entitlements.canEnableMarketplace &&
    context.entitlements.canListProducts;
  const showcaseTier = (tier === "gold" || tier === "diamond") &&
    plan.featured_enabled === true ? tier : null;

  return {
    usedPhones,
    showcaseTier,
    showcaseLabel: showcaseTier
      ? `${getStorePackageMeta(showcaseTier).shortName} showcase: 4 shared rotating spots`
      : null,
    themes: context.entitlements.availableThemes,
  };
}

type MarketplaceStore = StorePackageSource & {
  name?: string | null;
  slug?: string | null;
  seo_slug?: string | null;
  status?: string | null;
  public_status?: string | null;
};

export function storeMarketplaceReadiness(store: MarketplaceStore) {
  const context = resolveStorePackageContext(store);
  const benefits = storeMarketplaceBenefits({
    ...context.package,
    slug: context.effectivePackageSlug,
    // Do not lend paid flags or limits to an expired Free fallback.
    ...(context.isActivePaid ? {} : { product_limit: 5, featured_enabled: false }),
  });
  const blockers: string[] = [];
  if (isDemoStore(store)) blockers.push("Demo stores are excluded from public discovery.");
  if (store.status !== "active") blockers.push("The store must be active.");
  if (store.public_status !== "published") blockers.push("The store must be published.");
  if (!context.isActivePaid) {
    blockers.push(context.rawPackageSlug !== "free"
      ? "The paid plan is not currently effective. Free benefits apply until activation or renewal."
      : "Silver, Gold or Diamond is required for store inventory in the marketplace.");
  } else if (!benefits.usedPhones) {
    blockers.push("Product listings are disabled for this package.");
  }
  return { ...benefits, blockers, ready: blockers.length === 0 };
}
