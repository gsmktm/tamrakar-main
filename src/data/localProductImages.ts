/**
 * Local product images downloaded from evostore.com.np and picsum.photos.
 * Matched against product slugs using prefix matching since many slugs
 * have random database suffixes (e.g. "apple-iphone-15-562-xyz").
 *
 * Resolution priority:
 * 1. Exact slug match
 * 2. Prefix match (slug starts with known model prefix)
 * 3. Brand fallback for laptops (acer-laptop.jpg, dell-laptop.jpg, etc.)
 */
export const LOCAL_PRODUCT_IMAGE_PREFIXES: Record<string, string> = {
  // ── iPhones ──
  "apple-iphone-15": "/images/products/iphone-15.png",
  "iphone-15": "/images/products/iphone-15.png",
  "apple-iphone-16": "/images/products/iphone-16.png",
  "iphone-16": "/images/products/iphone-16.png",
  "apple-iphone-17": "/images/products/iphone-17-pro.jpg",
  "iphone-17": "/images/products/iphone-17-pro.jpg",
  "apple-iphone-17e": "/images/products/iphone-17-pro.jpg",
  "iphone-17e": "/images/products/iphone-17-pro.jpg",
  "apple-iphone-18-pro": "/images/products/iphone-18-pro.jpg",
  "iphone-18-pro": "/images/products/iphone-18-pro.jpg",
  "apple-iphone-18-pro-max": "/images/products/iphone-18-pro-max.jpg",
  "iphone-18-pro-max": "/images/products/iphone-18-pro-max.jpg",
  "apple-iphone-air": "/images/products/iphone-air.jpg",
  "iphone-air": "/images/products/iphone-air.jpg",
  "iphone-duo": "/images/products/iphone-duo.jpg",
  "apple-iphone-13-pro-max": "/images/products/iphone-13-pro-max.jpg",

  // ── MacBooks ──
  "macbook-air-m5": "/images/products/macbook-air-m5.webp",
  "macbook-neo": "/images/products/macbook-neo.webp",
  "macbook-pro-m5": "/images/products/macbook-pro-14-m5.jpg",
  "macbook-pro-m5-max": "/images/products/macbook-pro-14-m5-max.jpg",
  "macbook-pro-m5-pro": "/images/products/macbook-pro-14-m5-pro.jpg",
  "mac-mini": "/images/products/mac-mini-m5-pro.jpg",

  // ── iMac ──
  "imac": "/images/products/imac-24-m6.jpg",

  // ── iPads ──
  "ipad-10": "/images/products/ipad-a16.webp",
  "ipad-air-m2": "/images/products/ipad-a16.webp",
  "ipad-pro-m4": "/images/products/ipad-a16.webp",
  "ipad-mini-6": "/images/products/ipad-mini.webp",

  // ── Windows Laptops (brand fallback) ──
  "acer": "/images/products/acer-laptop.jpg",
  "asus": "/images/products/asus-laptop.jpg",
  "dell": "/images/products/dell-laptop.jpg",
  "hp": "/images/products/hp-laptop.jpg",
  "lenovo": "/images/products/lenovo-laptop.jpg",
  "msi": "/images/products/msi-laptop.jpg",
  "razer": "/images/products/razer-laptop.jpg",
};

export function getLocalProductImage(slug: string): string | undefined {
  const normalized = slug.toLowerCase();

  // Exact match first
  for (const [prefix, image] of Object.entries(LOCAL_PRODUCT_IMAGE_PREFIXES)) {
    if (normalized === prefix) return image;
  }

  // Prefix match: slug starts with a known model prefix
  for (const [prefix, image] of Object.entries(LOCAL_PRODUCT_IMAGE_PREFIXES)) {
    if (normalized.startsWith(prefix)) return image;
  }

  return undefined;
}
