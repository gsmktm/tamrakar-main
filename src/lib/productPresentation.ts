import type { Product } from "@/hooks/useProducts";
import { resolveMobileCatalogImage } from "@/data/mobileCatalogImages";
import { getLocalProductImage } from "@/data/localProductImages";

function slugify(value: string) {
  return value.toLowerCase().replace(/&/g, " and ").replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const GSMARENA_BASE = "https://fdn2.gsmarena.com/vv/bigpic";
const APPLE_BASE = "https://evostore.com.np";

const NON_PRODUCT_IMAGE = /unsplash\.com|wikimedia.*apple|placeholder/i;

export function isTrustedProductImage(product: Pick<Product, "brand" | "image">, image?: string | null) {
  if (!image) return false;
  if (NON_PRODUCT_IMAGE.test(image)) return false;
  if (image.startsWith("/")) return true;
  if (image.includes("apple.com") || image.includes("evostore.com.np")) return true;
  if (!image.includes("gsmarena.com")) return true;

  const brand = slugify(product.brand || "");
  if (!brand) return true;
  return image.toLowerCase().includes(`/${brand}-`) || image.toLowerCase().includes(`-${brand}-`);
}

function stripModelSpecs(value: string): string {
  return value
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\b(20\d{2}|19\d{2})\b/g, " ")
    .replace(/\b(core\s+(i3|i5|i7|i9|ultra\s*\d)|ryzen\s*\d|snapdragon\s*\d|apple\s*(m\d|a\d)|exynos\s*\d|tensor\s*\d|helium\s*\d|dimensity\s*\d)\b/gi, " ")
    .replace(/\b(\d+gb|\d+tb|\d+ram|\d+rom)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveProductDetailImage(product: Product) {
  const brand = slugify(product.brand || "");
  const modelName = stripModelSpecs(product.name);
  const name = slugify(modelName);

  // Uploaded and first-party images take precedence over catalog artwork.
  if (isTrustedProductImage(product, product.image)) {
    return product.image as string;
  }

  // Local downloaded images from evostore.com.np matched by product slug or name.
  const localImage =
    getLocalProductImage(product.slug) ?? getLocalProductImage(name);
  if (localImage) return localImage;

  // Apple products always resolve from evostore.com.np first.
  if (brand === "apple" && name) {
    return `${APPLE_BASE}/cdn/shop/products/${name}.jpg`;
  }

  // Try verified mobile catalog images (phones, tablets, laptops).
  const verified = resolveMobileCatalogImage(name, brand);
  if (verified) return verified;

  // Fallback: construct GSMArena URL for brand/model combinations.
  if (brand && name) {
    return `${GSMARENA_BASE}/${brand}-${name}.jpg`;
  }

  // Final fallback: Google Images search for the product when GSMArena has no match.
  const query = encodeURIComponent(
    `${product.brand || ""} ${product.name} price Nepal`.trim(),
  );
  return `https://www.google.com/search?tbm=isch&q=${query}`;
}

export function getProductAvailability(product: Pick<Product, "in_stock" | "price_value" | "price">) {
  const priceValue = Number(product.price_value);
  const hasPrice = Number.isFinite(priceValue) && priceValue > 0;
  const purchasable = product.in_stock === true && hasPrice;
  return {
    purchasable,
    hasPrice,
    status: purchasable ? "In stock" : "Out of stock",
    priceLabel: purchasable ? "Current selling price" : hasPrice ? "Last listed price" : "Price unavailable",
    displayPrice: hasPrice ? product.price : "Contact a verified seller",
  };
}
