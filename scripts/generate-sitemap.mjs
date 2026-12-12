// Regenerates public/sitemap.xml: keeps existing static URLs, adds one
// /product/<slug> URL per canonical indexable product (mirrors the
// indexability rule in ProductDetail.tsx and the dedupe ranking in
// catalog_seo_dedup.sql). Safe to re-run after catalog SQL is applied.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const env = Object.fromEntries(
  readFileSync(new URL(".env", ROOT), "utf8")
    .split("\n")
    .map((l) => l.match(/^([^#=]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1].trim(), m[2].trim()]),
);
const BASE = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const SITE_RAW = (env.SITE_URL || "https://tamrakarcomplex.com").replace(/\/$/, "");
const SITE = /localhost|127\.0\.0\.1/.test(SITE_RAW) ? "https://tamrakarcomplex.com" : SITE_RAW;
const dryRun = process.argv.includes("--dry-run");

const rows = [];
for (let from = 0; ; from += 1000) {
  const res = await fetch(
    `${BASE}/rest/v1/products?select=id,name,slug,brand,category,price_value,image,description,in_stock,created_at,updated_at&order=id.asc`,
    { headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${from}-${from + 999}` } },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const batch = await res.json();
  rows.push(...batch);
  if (batch.length < 1000) break;
}

const normName = (n) =>
  (n ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

const isIndexable = (r) =>
  r.price_value != null &&
  Number(r.price_value) > 0 &&
  Boolean(r.name?.trim()) &&
  Boolean(r.slug?.trim()) &&
  Boolean(r.description?.trim()) &&
  Boolean(r.image?.trim()) &&
  Boolean(r.brand?.trim()) &&
  Boolean(r.category?.trim());

// Mirrors catalog_seo_dedup.sql step 5 ORDER BY exactly (best first):
// in_stock, has image, has price_value, oldest created_at, smallest id.
// Canonical is chosen over ALL named rows, then indexability is applied,
// so a group whose canonical row is not indexable contributes no URL.
const isBetter = (a, b) => {
  const stockA = a.in_stock === true ? 1 : 0;
  const stockB = b.in_stock === true ? 1 : 0;
  if (stockA !== stockB) return stockA > stockB;
  const imgA = a.image?.trim() ? 1 : 0;
  const imgB = b.image?.trim() ? 1 : 0;
  if (imgA !== imgB) return imgA > imgB;
  const priceA = a.price_value != null ? 1 : 0;
  const priceB = b.price_value != null ? 1 : 0;
  if (priceA !== priceB) return priceA > priceB;
  const createdA = a.created_at || null;
  const createdB = b.created_at || null;
  if (createdA || createdB) {
    if (!createdA) return false; // NULLS LAST
    if (!createdB) return true;
    if (createdA !== createdB) return createdA < createdB;
  }
  return String(a.id) < String(b.id);
};

const canonical = new Map();
for (const r of rows.filter((r) => r.name?.trim())) {
  const k = normName(r.name);
  const cur = canonical.get(k);
  if (!cur || isBetter(r, cur)) canonical.set(k, r);
}
const products = [...canonical.values()]
  .filter(isIndexable)
  .sort((a, b) => a.slug.localeCompare(b.slug));

const sitemapPath = new URL("public/sitemap.xml", ROOT);
const existing = existsSync(sitemapPath) ? readFileSync(sitemapPath, "utf8") : "";
const staticBlocks = [...existing.matchAll(/<url><loc>([^<]+)<\/loc>.*?<\/url>/g)]
  .filter((m) => !m[1].includes("/product/"))
  .map((m) => m[0]);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const productBlocks = products.map((r) => {
  const lastmod = (r.updated_at || r.created_at || "").slice(0, 10);
  const lm = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? `<lastmod>${lastmod}</lastmod>` : "";
  return `  <url><loc>${esc(`${SITE}/product/${r.slug}`)}</loc>${lm}<changefreq>weekly</changefreq><priority>0.7</priority></url>`;
});

const xml = [
  `<?xml version="1.0" encoding="UTF-8"?>`,
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
  ...staticBlocks.map((b) => `  ${b}`),
  ...productBlocks,
  `</urlset>`,
  ``,
].join("\n");

console.log(`rows=${rows.length} indexable=${rows.filter(isIndexable).length} canonicalProducts=${products.length} staticUrls=${staticBlocks.length} totalUrls=${staticBlocks.length + products.length}`);
if (dryRun) {
  console.log("dry-run: sitemap not written");
} else {
  writeFileSync(sitemapPath, xml);
  console.log("wrote public/sitemap.xml");
}
