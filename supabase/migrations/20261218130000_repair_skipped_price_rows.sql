-- Repair: re-insert 7 price-list rows skipped by 20261218120000 (slug conflicts
-- with legacy import rows that were later retired), and reactivate any
-- price-list rows whose names are part of the current list.

INSERT INTO public.catalog_products
  (brand_id, name, slug, price_npr, official_price, price_text, market_price, release_year, verified, is_price_list_item, is_active, specs_json)
SELECT
  b.id,
  v.catalog_name,
  v.catalog_slug,
  v.price,
  v.price,
  concat('Rs. ', trim(to_char(v.price, 'FM999,999,999'))),
  v.old_price,
  2026,
  true,
  true,
  true,
  jsonb_build_object(
    'brand', v.brand_name,
    'ram', split_part(coalesce(v.ram, ''), 'GB', 1),
    'storage', split_part(coalesce(v.storage, ''), 'GB', 1),
    'source', 'price-list-2026-12-18'
  )
FROM (VALUES
  ('zte', 'ZTE', 'ZTE Nubia V80 Design (8/256GB)', 'zte-nubia-v80-design-8-256gb', '8GB', '256GB', 32499, NULL::integer),
  ('tecno', 'Tecno', 'Tecno Spark Go 3 (4/64GB)', 'tecno-spark-go-3-4-64gb', '4GB', '64GB', 21999, NULL),
  ('tecno', 'Tecno', 'Tecno Spark Go 3 (4/128GB)', 'tecno-spark-go-3-4-128gb', '4GB', '128GB', 25999, NULL),
  ('tecno', 'Tecno', 'Tecno Spark 30 (8/256GB)', 'tecno-spark-30-8-256gb', '8GB', '256GB', 29999, NULL),
  ('tecno', 'Tecno', 'Tecno Spark 40 Pro (8+256GB)', 'tecno-spark-40-pro-8-256gb', '8GB', '256GB', 33999, NULL),
  ('tecno', 'Tecno', 'Tecno Pova 6 (12+256GB)', 'tecno-pova-6-12-256gb', '12GB', '256GB', 44990, NULL),
  ('tecno', 'Tecno', 'Tecno Pova Curve 2 5G (8+256GB)', 'tecno-pova-curve-2-5g-8-256gb', '8GB', '256GB', 52999, NULL)
) AS v(brand_slug, brand_name, catalog_name, catalog_slug, ram, storage, price, old_price)
JOIN public.brands b ON b.slug = v.brand_slug
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  price_npr = EXCLUDED.price_npr,
  official_price = EXCLUDED.official_price,
  price_text = EXCLUDED.price_text,
  market_price = EXCLUDED.market_price,
  is_price_list_item = true,
  is_active = true,
  verified = true,
  updated_at = now();

-- Reactivate any price-list rows carrying a current-list name that ended up inactive.
UPDATE public.catalog_products catalog
SET is_active = true, updated_at = now()
WHERE catalog.is_price_list_item = true
  AND catalog.is_active = false
  AND lower(catalog.name) IN (
    'zte nubia v80 design (8/256gb)',
    'tecno spark go 3 (4/64gb)',
    'tecno spark go 3 (4/128gb)',
    'tecno spark 30 (8/256gb)',
    'tecno spark 40 pro (8+256gb)',
    'tecno pova 6 (12+256gb)',
    'tecno pova curve 2 5g (8+256gb)'
  );
