-- Align 3 catalog display names with the 2026-12-18 price list source file
-- (file uses "(8/256GB)" slash notation for these Tecno models).

UPDATE public.catalog_products
SET name = 'Tecno Spark 40 Pro (8/256GB)', updated_at = now()
WHERE slug = 'tecno-spark-40-pro-8-256gb' AND name <> 'Tecno Spark 40 Pro (8/256GB)';

UPDATE public.catalog_products
SET name = 'Tecno Pova 6 (12/256GB)', updated_at = now()
WHERE slug = 'tecno-pova-6-12-256gb' AND name <> 'Tecno Pova 6 (12/256GB)';

UPDATE public.catalog_products
SET name = 'Tecno Pova Curve 2 5G (8/256GB)', updated_at = now()
WHERE slug = 'tecno-pova-curve-2-5g-8-256gb' AND name <> 'Tecno Pova Curve 2 5G (8/256GB)';
