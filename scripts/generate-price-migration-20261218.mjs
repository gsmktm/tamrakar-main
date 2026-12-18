import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("src/data/latestMobileBuyingPrices.ts", "utf8");
const rows = [...src.matchAll(/\{\s*brand:\s*"([^"]+)",\s*model:\s*"([^"]+)",\s*price:\s*(\d+)(?:,\s*previousPrice:\s*(\d+))?\s*\}/g)].map(
  (m) => ({ brand: m[1], model: m[2], price: +m[3], old: m[4] ? +m[4] : null }),
);

const BRAND_SLUGS = {
  Samsung: "samsung",
  Apple: "apple",
  Xiaomi: "xiaomi",
  Honor: "honor",
  OPPO: "oppo",
  POCO: "poco",
  Vivo: "vivo",
  Nothing: "nothing",
  OnePlus: "oneplus",
  Infinix: "infinix",
  Realme: "realme",
  Motorola: "motorola",
  ZTE: "zte",
  "Ai+": "aiplus",
  Tecno: "tecno",
};

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function parseVariant(model) {
  // Last parenthetical anywhere: (4+64GB) | (6/128GB) | (12GB + 256GB) | (128GB)
  const open = model.lastIndexOf("(");
  const close = open >= 0 ? model.indexOf(")", open) : -1;
  if (open < 0 || close < 0) return { base: model.trim(), ram: null, storage: null, variantLabel: null };
  const inner = model.slice(open + 1, close).trim();
  const after = model.slice(close + 1).trim();
  const joinBase = (head) => `${head} ${after}`.trim();
  let mm = inner.match(/^(\d+)\s*(GB)?\s*\+\s*(\d+)\s*(GB|TB)$/i);
  if (mm) return { base: joinBase(model.slice(0, open).trim()), ram: `${mm[1]}GB`, storage: `${mm[3]}${mm[4]}`, variantLabel: inner };
  mm = inner.match(/^(\d+)\s*\/\s*(\d+)\s*(GB|TB)$/i);
  if (mm) return { base: joinBase(model.slice(0, open).trim()), ram: `${mm[1]}GB`, storage: `${mm[2]}${mm[3]}`, variantLabel: inner };
  mm = inner.match(/^(\d+)\s*(GB|TB)$/i);
  if (mm) return { base: joinBase(model.slice(0, open).trim()), ram: null, storage: `${mm[1]}${mm[2]}`, variantLabel: inner };
  // Non ram/storage parenthetical (e.g. Aston Martin Edition) — keep in base
  return { base: model.trim(), ram: null, storage: null, variantLabel: null };
}

const esc = (s) => s.replace(/'/g, "''");

const seen = new Set();
const out = [];
for (const row of rows) {
  const brandSlug = BRAND_SLUGS[row.brand];
  if (!brandSlug) throw new Error(`Unknown brand: ${row.brand}`);
  const { base, ram, storage, variantLabel } = parseVariant(row.model);
  const modelSlug = slugify(`${row.brand}-${base.replace(/\+/g, " plus")}`);
  const key = `${modelSlug}|${ram}|${storage}`;
  if (seen.has(key)) throw new Error(`Duplicate: ${key}`);
  seen.add(key);
  const displayName = row.model.toLowerCase().startsWith(row.brand.toLowerCase())
    ? row.model
    : `${row.brand} ${row.model}`;
  const catalogName = displayName;
  const catalogSlug = slugify(catalogName.replace(/\+/g, " plus"));
  out.push({ brandSlug, brandName: row.brand, modelDisplay: row.model, catalogName, catalogSlug, modelBase: base, modelSlug, ram, storage, price: row.price, old: row.old });
}

const values = out
  .map(
    (r) =>
      `('${esc(r.brandSlug)}', '${esc(r.brandName)}', '${esc(r.modelBase)}', '${esc(r.modelSlug)}', '${esc(r.catalogName)}', '${esc(r.catalogSlug)}', ${r.ram ? `'${r.ram}'` : "NULL"}, ${r.storage ? `'${r.storage}'` : "NULL"}, ${r.price}, ${r.old ?? "NULL"})`,
  )
  .join(",\n");

const sql = `-- Nepal mobile buying-price list supplied 2026-12-18.
-- Full-stack sync: brands -> phone_models -> phone_variants -> phone_variant_prices
-- (master tables used by staffadmin PriceListManager / MobileMasterManager / ModelHub),
-- device_models -> device_variants (valuation bridge), and catalog_products
-- (public /mobile-price listing). Idempotent: safe to re-run.
-- Price convention: first amount = current best buying price, second = previous.

CREATE TEMP TABLE _mobile_prices_20261218 (
  brand_slug TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  model_base TEXT NOT NULL,
  model_slug TEXT NOT NULL,
  catalog_name TEXT NOT NULL,
  catalog_slug TEXT NOT NULL,
  ram TEXT,
  storage TEXT,
  price INTEGER NOT NULL,
  old_price INTEGER
) ON COMMIT DROP;

INSERT INTO _mobile_prices_20261218
  (brand_slug, brand_name, model_base, model_slug, catalog_name, catalog_slug, ram, storage, price, old_price)
VALUES
${values};

-- 0. Consolidate the duplicate Ai+ brand rows (aiplus + ai-plus).
UPDATE public.catalog_products cp
SET brand_id = keep.id
FROM public.brands keep
WHERE keep.slug = 'aiplus'
  AND cp.brand_id IN (SELECT id FROM public.brands WHERE slug = 'ai-plus');

UPDATE public.phone_models pm
SET brand_id = keep.id
FROM public.brands keep
WHERE keep.slug = 'aiplus'
  AND pm.brand_id IN (SELECT id FROM public.brands WHERE slug = 'ai-plus');

UPDATE public.brands
SET status = 'inactive', active = false, updated_at = now()
WHERE slug = 'ai-plus';

-- 1. Brands
INSERT INTO public.brands (name, slug, status, active)
SELECT DISTINCT brand_name, brand_slug, 'active', true
FROM _mobile_prices_20261218
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  status = 'active',
  active = true,
  updated_at = now();

-- 2. Master models (phone_models)
INSERT INTO public.phone_models (brand_id, name, slug, release_year, status, market_status, search_keywords)
SELECT DISTINCT
  b.id,
  prices.model_base,
  prices.model_slug,
  2026,
  'active',
  'available',
  concat_ws(', ', prices.model_base, b.name, 'mobile price Nepal', 'best buying price')
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
ON CONFLICT (slug) DO UPDATE SET
  brand_id = EXCLUDED.brand_id,
  name = EXCLUDED.name,
  status = 'active',
  market_status = 'available',
  updated_at = now();

-- 3. Master variants (phone_variants) — NULL-safe, idempotent
INSERT INTO public.phone_variants (model_id, ram, storage, condition_type, status)
SELECT models.id, prices.ram, prices.storage, 'new', 'active'
FROM _mobile_prices_20261218 prices
JOIN public.phone_models models ON models.slug = prices.model_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.phone_variants existing
  WHERE existing.model_id = models.id
    AND existing.ram IS NOT DISTINCT FROM prices.ram
    AND existing.storage IS NOT DISTINCT FROM prices.storage
    AND existing.condition_type = 'new'
);

-- 4. Master prices (phone_variant_prices, is_default per variant)
UPDATE public.phone_variant_prices current_price
SET
  regular_price = CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.old_price
    ELSE prices.price
  END,
  sale_price = CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.price
    ELSE NULL
  END,
  currency = 'NPR',
  stock_status = 'in_stock',
  updated_at = now()
FROM _mobile_prices_20261218 prices
JOIN public.phone_models models ON models.slug = prices.model_slug
JOIN public.phone_variants variants
  ON variants.model_id = models.id
 AND variants.ram IS NOT DISTINCT FROM prices.ram
 AND variants.storage IS NOT DISTINCT FROM prices.storage
 AND variants.condition_type = 'new'
WHERE current_price.variant_id = variants.id
  AND current_price.is_default = true;

INSERT INTO public.phone_variant_prices
  (model_id, variant_id, regular_price, sale_price, currency, stock_status, is_default, sort_order)
SELECT
  models.id,
  variants.id,
  CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.old_price
    ELSE prices.price
  END,
  CASE
    WHEN prices.old_price IS NOT NULL AND prices.old_price > prices.price THEN prices.price
    ELSE NULL
  END,
  'NPR',
  'in_stock',
  true,
  0
FROM _mobile_prices_20261218 prices
JOIN public.phone_models models ON models.slug = prices.model_slug
JOIN public.phone_variants variants
  ON variants.model_id = models.id
 AND variants.ram IS NOT DISTINCT FROM prices.ram
 AND variants.storage IS NOT DISTINCT FROM prices.storage
 AND variants.condition_type = 'new'
WHERE NOT EXISTS (
  SELECT 1 FROM public.phone_variant_prices existing
  WHERE existing.variant_id = variants.id AND existing.is_default = true
);

-- 5. Device models (valuation bridge side)
INSERT INTO public.device_models
  (brand_id, name, slug, category, launch_year, source_site, verified, verified_at, status)
SELECT DISTINCT
  b.id,
  prices.model_base,
  prices.model_slug,
  'phone',
  2026,
  'Price List 2026-12-18',
  true,
  now(),
  'active'
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
ON CONFLICT (slug) DO UPDATE SET
  brand_id = EXCLUDED.brand_id,
  name = EXCLUDED.name,
  category = 'phone',
  verified = true,
  verified_at = now(),
  status = 'active',
  updated_at = now();

-- 6. Device variants (valuation bridge side)
INSERT INTO public.device_variants (model_id, ram, storage, region, status)
SELECT models.id, prices.ram, prices.storage, 'NP', 'active'
FROM _mobile_prices_20261218 prices
JOIN public.device_models models ON models.slug = prices.model_slug
WHERE prices.ram IS NOT NULL OR prices.storage IS NOT NULL
ON CONFLICT DO NOTHING;

-- 7. Public price list (catalog_products) — update existing rows by name first,
--    then insert rows that do not exist yet.
UPDATE public.catalog_products catalog
SET
  price_npr = prices.price,
  official_price = prices.price,
  price_text = concat('Rs. ', trim(to_char(prices.price, 'FM999,999,999'))),
  market_price = prices.old_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  verified_at = CASE WHEN catalog.verified THEN catalog.verified_at ELSE now() END,
  release_year = 2026,
  specs_json = catalog.specs_json || jsonb_build_object(
    'brand', prices.brand_name,
    'ram', split_part(coalesce(prices.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(prices.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  ),
  updated_at = now()
FROM _mobile_prices_20261218 prices
WHERE lower(catalog.name) = lower(prices.catalog_name)
  AND catalog.is_price_list_item = true;

UPDATE public.catalog_products catalog
SET
  brand_id = b.id,
  price_npr = prices.price,
  official_price = prices.price,
  price_text = concat('Rs. ', trim(to_char(prices.price, 'FM999,999,999'))),
  market_price = prices.old_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  verified_at = COALESCE(catalog.verified_at, now()),
  release_year = 2026,
  specs_json = jsonb_build_object(
    'brand', prices.brand_name,
    'ram', split_part(coalesce(prices.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(prices.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  ),
  updated_at = now()
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
WHERE lower(catalog.name) = lower(prices.catalog_name)
  AND catalog.is_price_list_item = false;

INSERT INTO public.catalog_products
  (brand_id, name, slug, price_npr, official_price, price_text, market_price, release_year, verified, verified_at, is_price_list_item, is_active, specs_json)
SELECT
  b.id,
  prices.catalog_name,
  prices.catalog_slug,
  prices.price,
  prices.price,
  concat('Rs. ', trim(to_char(prices.price, 'FM999,999,999'))),
  prices.old_price,
  2026,
  true,
  now(),
  true,
  true,
  jsonb_build_object(
    'brand', prices.brand_name,
    'ram', split_part(coalesce(prices.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(prices.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  )
FROM _mobile_prices_20261218 prices
JOIN public.brands b ON b.slug = prices.brand_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.catalog_products existing
  WHERE lower(existing.name) = lower(prices.catalog_name)
)
ON CONFLICT (slug) DO UPDATE SET
  price_npr = EXCLUDED.price_npr,
  official_price = EXCLUDED.official_price,
  price_text = EXCLUDED.price_text,
  market_price = EXCLUDED.market_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  updated_at = now();

-- 8. Retire price-list rows that are no longer part of the current list.
UPDATE public.catalog_products catalog
SET is_active = false, updated_at = now()
WHERE catalog.is_price_list_item = true
  AND catalog.is_active = true
  AND lower(catalog.name) NOT IN (
    SELECT lower(catalog_name) FROM _mobile_prices_20261218
  );
`;

writeFileSync("supabase/migrations/20261218120000_mobile_price_list_20261218.sql", sql);
console.log(`rows: ${out.length}`);
const newModels = out.filter((r) => !["samsung-galaxy-a07", "samsung-galaxy-a17", "samsung-galaxy-a27", "samsung-galaxy-a37", "samsung-galaxy-a57", "samsung-galaxy-m17", "samsung-galaxy-s25-ultra", "samsung-galaxy-z-flip-7", "samsung-galaxy-z-fold-7", "apple-iphone-15", "apple-iphone-17"].includes(r.modelSlug));
console.log(`distinct model slugs: ${new Set(out.map((r) => r.modelSlug)).size}`);
