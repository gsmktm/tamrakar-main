BEGIN;
-- Retain linked orders/reviews; remove only fixtures created by known demo migrations.
UPDATE public.stores
SET public_status='draft', is_active=false, is_featured=false, is_verified=false
WHERE slug ~ '^demo-store-[0-9]+$'
   OR seo_slug ~ '^demo-store-[0-9]+$'
   OR slug='tamrakar-demo-store'
   OR seo_slug='tamrakar-demo-store'
   OR name ~ '^Demo Store [0-9]{4}( - .+)?$'
   OR name='Tamrakar Demo Store';
-- The public feed must not expose stock belonging to inactive or unpublished sellers.
CREATE OR REPLACE VIEW public.public_marketplace_items AS
SELECT
  'store_product'::text                             AS source_type,
  sp.id,
  sp.store_id,
  s.name                                            AS store_name,
  s.slug                                            AS store_slug,
  s.seo_slug                                        AS store_seo_slug,
  s.logo_url                                        AS store_logo_url,
  s.is_verified                                     AS store_is_verified,
  s.is_featured                                     AS store_is_featured,
  COALESCE(s.package_slug, 'free')                  AS store_package_slug,
  sp.catalog_product_id,
  COALESCE(sp.discount_price, sp.price_sale, sp.price)::numeric AS price,
  COALESCE(sp.stock_quantity, sp.stock, 0)::integer AS stock,
  sp.status,
  sp.created_by,
  sp.created_at,
  sp.updated_at,
  sp.title,
  sp.brand,
  sp.model,
  sp.description,
  s.location,
  CASE
    WHEN sp.product_type IN ('new_phone','used_phone','phone') THEN 'mobile'
    ELSE sp.product_type
  END                                               AS category,
  sp.condition,
  sp.images,
  CASE COALESCE(s.package_slug,'free')
    WHEN 'diamond' THEN 4 WHEN 'gold' THEN 3 WHEN 'silver' THEN 2 ELSE 1
  END + CASE WHEN s.is_featured THEN 1 ELSE 0 END  AS tier_weight
FROM public.store_products sp
LEFT JOIN public.stores s ON s.id = sp.store_id
WHERE sp.status = 'active'
  AND COALESCE(sp.stock_quantity, sp.stock, 0) > 0
  AND s.status='active' AND s.public_status='published'

UNION ALL

SELECT
  'user_listing'::text                              AS source_type,
  sl.id,
  sl.store_id,
  s.name                                            AS store_name,
  s.slug                                            AS store_slug,
  s.seo_slug                                        AS store_seo_slug,
  s.logo_url                                        AS store_logo_url,
  s.is_verified                                     AS store_is_verified,
  s.is_featured                                     AS store_is_featured,
  COALESCE(s.package_slug, 'free')                  AS store_package_slug,
  sl.catalog_product_id,
  sl.price::numeric                                 AS price,
  1::integer                                        AS stock,
  sl.status,
  sl.user_id                                        AS created_by,
  sl.created_at,
  sl.updated_at,
  sl.title,
  sl.brand,
  sl.model,
  sl.description,
  sl.location,
  CASE WHEN sl.category='watch' THEN 'smartwatch'
       ELSE COALESCE(sl.category,'other') END        AS category,
  sl.condition,
  to_jsonb(sl.images)                               AS images,
  CASE COALESCE(s.package_slug,'free')
    WHEN 'diamond' THEN 4 WHEN 'gold' THEN 3 WHEN 'silver' THEN 2 ELSE 1
  END + CASE WHEN s.is_featured THEN 1 ELSE 0 END  AS tier_weight
FROM public.sell_listings sl
LEFT JOIN public.stores s ON s.id = sl.store_id
WHERE sl.status = 'active'
  AND (sl.store_id IS NULL OR (s.status='active' AND s.public_status='published'));

COMMIT;
