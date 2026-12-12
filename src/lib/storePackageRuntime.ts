import {
  buildEntitlements,
  resolveEffectiveStorePackage,
} from "@/lib/storeEntitlements";
import {
  normalizeStorePackageSlug,
  type StorePackageSlug,
} from "@/lib/storePackages";

export type StorePackageRecord = {
  slug?: string | null;
  name?: string | null;
  price?: number | null;
  yearly_price?: number | null;
  is_active?: boolean | null;
  billing_cycle?: string | null;
  product_limit?: number | null;
  accessory_limit?: number | null;
  staff_limit?: number | null;
  exchange_enabled?: boolean | null;
  repair_enabled?: boolean | null;
  analytics_level?: string | null;
  featured_enabled?: boolean | null;
  verified_badge_enabled?: boolean | null;
  homepage_promotion_enabled?: boolean | null;
};

/** A missing or invalid configured price must never become a payable zero. */
export function getStorePackagePrice(
  pkg: StorePackageRecord | null | undefined,
  cycle: string,
): number | null {
  if (!pkg || pkg.is_active === false || !["monthly", "yearly"].includes(cycle))
    return null;
  const value = cycle === "yearly" ? pkg.yearly_price : pkg.price;
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  if (pkg.slug !== "free" && value === 0) return null;
  return value;
}

function runtimeLimit(
  value: number | null | undefined,
  fallback: number,
): number {
  if (value == null || !Number.isFinite(value)) return fallback;
  return value < 0 ? Number.MAX_SAFE_INTEGER : Math.floor(value);
}

export type StoreSubscriptionRecord = {
  status?: string | null;
  is_enabled?: boolean | null;
  start_date?: string | null;
  end_date?: string | null;
  billing_cycle?: string | null;
};

export type StorePackageSource = {
  package_slug?: string | null;
  subscription_status?: string | null;
  subscription_start_date?: string | null;
  subscription_end_date?: string | null;
  package?: StorePackageRecord | null;
  store_packages?: StorePackageRecord | null;
  store_subscriptions?:
    | StoreSubscriptionRecord
    | StoreSubscriptionRecord[]
    | null;
};

function firstSubscription(value: StorePackageSource["store_subscriptions"]) {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

/**
 * Canonical runtime package resolution.
 * The package FK join owns the tier identity; store status fields own whether
 * that paid tier is currently effective. Legacy subscription rows are only a
 * compatibility fallback when denormalized status fields are absent.
 */
export function resolveStorePackageContext(store: StorePackageSource) {
  const joinedPackage = store.package ?? store.store_packages ?? null;
  const legacySubscription = firstSubscription(store.store_subscriptions);
  const rawPackageSlug = normalizeStorePackageSlug(
    joinedPackage?.slug ?? store.package_slug,
  );
  const subscriptionStatus =
    store.subscription_status ??
    legacySubscription?.status ??
    (rawPackageSlug === "free" ? "active" : "inactive");
  const subscriptionEndDate =
    store.subscription_end_date ?? legacySubscription?.end_date ?? null;
  const subscriptionStartDate =
    store.subscription_start_date ?? legacySubscription?.start_date ?? null;
  const hasStarted = !subscriptionStartDate ||
    (Number.isFinite(Date.parse(subscriptionStartDate)) &&
      Date.parse(subscriptionStartDate) <= Date.now());
  const isEnabled =
    legacySubscription?.is_enabled !== false &&
    (joinedPackage?.is_active === undefined || joinedPackage.is_active === true) &&
    hasStarted;
  const effectivePackageSlug: StorePackageSlug = isEnabled
    ? resolveEffectiveStorePackage({
        package_slug: rawPackageSlug,
        subscription_status: subscriptionStatus,
        subscription_end_date: subscriptionEndDate,
      })
    : "free";

  const entitlements = buildEntitlements(effectivePackageSlug);
  // A downgraded paid row cannot lend its limits or flags to the Free tier.
  if (
    joinedPackage &&
    normalizeStorePackageSlug(joinedPackage.slug) === effectivePackageSlug
  ) {
    entitlements.productListingLimit = runtimeLimit(
      joinedPackage.product_limit,
      entitlements.productListingLimit,
    );
    entitlements.accessoryListingLimit = runtimeLimit(
      joinedPackage.accessory_limit,
      entitlements.accessoryListingLimit,
    );
    entitlements.staffMemberLimit = runtimeLimit(
      joinedPackage.staff_limit,
      entitlements.staffMemberLimit,
    );
    entitlements.canListProducts = entitlements.productListingLimit > 0;
    entitlements.canListAccessories = entitlements.accessoryListingLimit > 0;
    entitlements.canEnableTeamAccess = entitlements.staffMemberLimit > 0;
    if (joinedPackage.exchange_enabled != null)
      entitlements.canUseExchangeRequests = joinedPackage.exchange_enabled;
    if (joinedPackage.repair_enabled != null) {
      entitlements.canListRepairServices = joinedPackage.repair_enabled;
      if (!joinedPackage.repair_enabled) entitlements.repairLeadAccess = "none";
    }
    if (joinedPackage.featured_enabled != null)
      entitlements.canBeFeatured = joinedPackage.featured_enabled;
    if (joinedPackage.verified_badge_enabled != null)
      entitlements.canHaveVerifiedBadge = joinedPackage.verified_badge_enabled;
    if (joinedPackage.homepage_promotion_enabled != null)
      entitlements.canCustomizeBanner =
        joinedPackage.homepage_promotion_enabled;
    if (joinedPackage.analytics_level != null) {
      entitlements.canAccessAnalytics =
        joinedPackage.analytics_level !== "none";
      entitlements.canAccessFullAnalytics = ["advanced", "full"].includes(
        joinedPackage.analytics_level,
      );
    }
    entitlements.canAccessFeaturedSection =
      entitlements.canBeFeatured || entitlements.canCustomizeBanner;
  }

  return {
    rawPackageSlug,
    effectivePackageSlug,
    package: joinedPackage,
    subscriptionStatus,
    subscriptionStartDate,
    subscriptionEndDate,
    billingCycle:
      legacySubscription?.billing_cycle ??
      joinedPackage?.billing_cycle ??
      "monthly",
    entitlements,
    isActivePaid: effectivePackageSlug !== "free",
  };
}
