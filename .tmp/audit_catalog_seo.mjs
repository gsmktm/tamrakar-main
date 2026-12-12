// Read-only catalog data audit: duplicates, slug collisions, SEO field gaps.
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .map((l) => l.match(/^([^#=]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1].trim(), m[2].trim()]),
);
const BASE = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;

const rows = [];
for (let from = 0; ; from += 1000) {
  const res = await fetch(
    `${BASE}/rest/v1/products?select=id,name,slug,brand,category,price,price_value,image,description,in_stock,store_id,source_site,created_at,updated_at&order=id.asc`,
    { headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${from}-${from + 999}` } },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const batch = await res.json();
  rows.push(...batch);
  if (batch.length < 1000) break;
}

const normName = (n) =>
  (n ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
const groupBy = (keyFn) => {
  const map = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!k) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  return [...map.entries()].filter(([, v]) => v.length > 1);
};
const slim = (r) => ({ id: r.id, name: r.name, slug: r.slug, brand: r.brand, category: r.category, price_value: r.price_value, in_stock: r.in_stock, image: !!r.image, store_id: r.store_id, source_site: r.source_site });

const dupSlugExact = groupBy((r) => r.slug || null);
const dupSlugLower = groupBy((r) => (r.slug ? r.slug.toLowerCase() : null));
const dupName = groupBy((r) => normName(r.name) || null);
const dupNamePrice = groupBy((r) => (normName(r.name) && r.price_value != null ? `${normName(r.name)}|${r.price_value}` : null));
const dupNameBrand = groupBy((r) => (normName(r.name) ? `${normName(r.name)}|${(r.brand ?? "").toLowerCase()}` : null));

const countWhere = (fn) => rows.filter(fn).length;
const categories = {};
const brands = {};
for (const r of rows) {
  categories[r.category ?? "(null)"] = (categories[r.category ?? "(null)"] ?? 0) + 1;
  brands[r.brand ?? "(null)"] = (brands[r.brand ?? "(null)"] ?? 0) + 1;
}

const report = {
  generatedFromRows: rows.length,
  duplicateSlugExactGroups: dupSlugExact.length,
  duplicateSlugExactExtraRows: dupSlugExact.reduce((a, [, v]) => a + v.length - 1, 0),
  duplicateSlugLowerGroups: dupSlugLower.length,
  duplicateNormalizedNameGroups: dupName.length,
  duplicateNormalizedNameExtraRows: dupName.reduce((a, [, v]) => a + v.length - 1, 0),
  duplicateNamePriceGroups: dupNamePrice.length,
  duplicateNameBrandGroups: dupNameBrand.length,
  missingSlug: countWhere((r) => !r.slug),
  missingName: countWhere((r) => !r.name),
  missingBrand: countWhere((r) => !r.brand),
  missingCategory: countWhere((r) => !r.category),
  nullPriceValue: countWhere((r) => r.price_value == null),
  zeroOrNegativePriceValue: countWhere((r) => r.price_value != null && Number(r.price_value) <= 0),
  emptyPriceString: countWhere((r) => !r.price),
  missingImage: countWhere((r) => !r.image),
  missingDescription: countWhere((r) => !r.description || !String(r.description).trim()),
  shortDescriptionUnder80: countWhere((r) => (r.description ?? "").trim().length > 0 && (r.description ?? "").trim().length < 80),
  inStockTrue: countWhere((r) => r.in_stock === true),
  inStockFalse: countWhere((r) => r.in_stock === false),
  inStockNull: countWhere((r) => r.in_stock == null),
  distinctCategories: Object.keys(categories).length,
  distinctBrands: Object.keys(brands).length,
  topCategories: Object.entries(categories).sort((a, b) => b[1] - a[1]).slice(0, 20),
  sampleDuplicateSlugGroups: dupSlugLower.slice(0, 15).map(([k, v]) => ({ slug: k, rows: v.map(slim) })),
  sampleDuplicateNameGroups: dupName.slice(0, 15).map(([k, v]) => ({ normalizedName: k, count: v.length, rows: v.slice(0, 6).map(slim) })),
  duplicateSlugLowerAll: dupSlugLower.map(([k, v]) => ({ slug: k, ids: v.map((r) => r.id) })),
  duplicateNamePriceAll: dupNamePrice.map(([k, v]) => ({ key: k, ids: v.map((r) => r.id) })),
};

writeFileSync(new URL("./seo_data_audit.json", import.meta.url), JSON.stringify(report, null, 2));
const { duplicateSlugLowerAll, duplicateNamePriceAll, ...summary } = report;
console.log(JSON.stringify(summary, null, 2));
