export const MARKETPLACE_SETTINGS_KEY = "marketplace_settings";

export const DEFAULT_MARKETPLACE_SETTINGS = {
  bannerEnabled: true,
  bannerEyebrow: "YOUR LOCAL TECH MARKETPLACE",
  bannerTitle: "Local stores. Better phones. Smarter deals.",
  bannerDescription: "Find your next phone, discover local stores, and give great devices a second life. Buy, sell and explore at Tamrakar Complex.",
  bannerImageUrl: "/marketplace/shop-mobile.webp",
  diamondEnabled: true,
  goldEnabled: true,
  usedPhonesEnabled: true,
  rotationSeconds: 15,
};
export type MarketplaceSettings = typeof DEFAULT_MARKETPLACE_SETTINGS;

export function isMarketplaceBannerImage(value: string) {
  return value === "" || /^\/(?!\/)[^\s\\]*$/.test(value) || /^https:\/\/[^\s\\]+$/i.test(value);
}

export function normalizeMarketplaceSettings(value: unknown): MarketplaceSettings {
  const input = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
  const defaults = DEFAULT_MARKETPLACE_SETTINGS;
  const text = (key: "bannerEyebrow" | "bannerTitle" | "bannerDescription", max: number) =>
    typeof input[key] === "string" && input[key].trim() ? input[key].trim().slice(0, max) : defaults[key];
  const flag = (key: "bannerEnabled" | "diamondEnabled" | "goldEnabled" | "usedPhonesEnabled") =>
    typeof input[key] === "boolean" ? input[key] : defaults[key];
  return {
    bannerEnabled: flag("bannerEnabled"),
    bannerEyebrow: text("bannerEyebrow", 80),
    bannerTitle: text("bannerTitle", 140),
    bannerDescription: text("bannerDescription", 400),
    bannerImageUrl: typeof input.bannerImageUrl === "string" && isMarketplaceBannerImage(input.bannerImageUrl)
      ? input.bannerImageUrl : defaults.bannerImageUrl,
    diamondEnabled: flag("diamondEnabled"),
    goldEnabled: flag("goldEnabled"),
    usedPhonesEnabled: flag("usedPhonesEnabled"),
    rotationSeconds: typeof input.rotationSeconds === "number" && Number.isFinite(input.rotationSeconds)
      ? Math.max(10, Math.min(120, Math.round(input.rotationSeconds))) : defaults.rotationSeconds,
  };
}
