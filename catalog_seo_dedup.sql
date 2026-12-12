-- Tamrakar catalog SEO + dedup cleanup (generated 2026-12-11)
-- =====================================================================
-- RUN ORDER: run catalog_import.sql FIRST, then run this file.
-- Run in the Supabase SQL Editor. Idempotent: safe to re-run.
-- NO rows are deleted. Duplicate extras are set out of stock
-- (in_stock = false), which removes them from homepage/category
-- listings and (after re-running the sitemap script) from the sitemap.
-- To restore one: UPDATE public.products SET in_stock = true WHERE id = ...;
--
-- Canonical row per normalized name = in stock first, then has image,
-- then has price, then oldest row. Normalization: lowercase, every run
-- of non-alphanumeric characters becomes one space, trimmed.
--
-- After running this file, regenerate the sitemap:
--   node scripts/generate-sitemap.mjs
--
-- Known limitation: products with no image (17 rows at audit time)
-- cannot be fixed by SQL. They stay non-indexable until an image is
-- added in the super-admin catalog; the storefront falls back to
-- /default-product.svg when displaying them.
-- =====================================================================

BEGIN;

-- 1) Slug collisions (case-insensitive): keep the oldest slug, suffix
--    duplicates with -2, -3, ... (audit found none live; guard anyway).
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY lower(slug)
      ORDER BY created_at ASC NULLS LAST, id ASC
    ) AS rn
  FROM public.products
  WHERE slug IS NOT NULL AND btrim(slug) <> ''
)
UPDATE public.products p
SET slug = p.slug || '-' || ranked.rn::text,
    updated_at = now()
FROM ranked
WHERE p.id = ranked.id
  AND ranked.rn > 1;

-- 2) price_value backfill from the display price string where missing.
--    Digits and commas only ("Rs. 18,999" -> 18999); runs before the
--    description backfill so generated descriptions include the price.
UPDATE public.products
SET price_value = replace(regexp_replace(price, '[^0-9,]', '', 'g'), ',', '')::numeric,
    updated_at = now()
WHERE price_value IS NULL
  AND price IS NOT NULL
  AND replace(regexp_replace(price, '[^0-9,]', '', 'g'), ',', '') ~ '^[0-9]+$';

-- 3) Description backfill for empty descriptions (4101 rows at audit).
UPDATE public.products p
SET description =
      'The ' || btrim(p.name) ||
      CASE WHEN p.brand IS NOT NULL AND btrim(p.brand) <> ''
           THEN ' by ' || btrim(p.brand) ELSE '' END ||
      ' is listed at Tamrakar Complex, New Road, Kathmandu.' ||
      CASE WHEN p.category IS NOT NULL AND btrim(p.category) <> ''
           THEN ' Category: ' || btrim(p.category) || '.' ELSE '' END ||
      CASE WHEN p.price_value IS NOT NULL AND p.price_value > 0
           THEN ' Current price in Nepal: Rs. ' || to_char(p.price_value, 'FM999,999,999') || '.'
           ELSE '' END ||
      ' Check stock, warranty and EMI options with the seller before ordering.',
    updated_at = now()
WHERE p.description IS NULL OR btrim(p.description) = '';

-- 4) Extend very short descriptions once (< 80 chars; 20 rows at audit).
UPDATE public.products
SET description = description ||
      ' Available at Tamrakar Complex, New Road, Kathmandu — check stock, warranty and EMI options before ordering.',
    updated_at = now()
WHERE description IS NOT NULL
  AND btrim(description) <> ''
  AND length(btrim(description)) < 80
  AND description NOT LIKE '%Available at Tamrakar Complex%';

-- 5) Duplicate normalized names: extras go out of stock (no deletes).
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY regexp_replace(
        btrim(regexp_replace(lower(name), '[^a-z0-9]+', ' ', 'g')),
        '\s+', ' ', 'g')
      ORDER BY
        (in_stock IS TRUE) DESC,
        (image IS NOT NULL AND btrim(image) <> '') DESC,
        (price_value IS NOT NULL) DESC,
        created_at ASC NULLS LAST,
        id ASC
    ) AS rn
  FROM public.products
  WHERE name IS NOT NULL AND btrim(name) <> ''
)
UPDATE public.products p
SET in_stock = false,
    updated_at = now()
FROM ranked
WHERE p.id = ranked.id
  AND ranked.rn > 1
  AND p.in_stock IS DISTINCT FROM false;

COMMIT;

-- Verification (expect: missing_description = 0,
-- in_stock_duplicate_groups = 0):
SELECT
  count(*) AS total_products,
  count(*) FILTER (WHERE in_stock IS TRUE) AS in_stock_products,
  count(*) FILTER (WHERE description IS NULL OR btrim(description) = '') AS missing_description,
  count(*) FILTER (WHERE image IS NULL OR btrim(image) = '') AS missing_image
FROM public.products;

SELECT count(*) AS in_stock_duplicate_groups
FROM (
  SELECT regexp_replace(
           btrim(regexp_replace(lower(name), '[^a-z0-9]+', ' ', 'g')),
           '\s+', ' ', 'g') AS norm_name
  FROM public.products
  WHERE in_stock IS TRUE
    AND name IS NOT NULL AND btrim(name) <> ''
  GROUP BY 1
  HAVING count(*) > 1
) dup;
