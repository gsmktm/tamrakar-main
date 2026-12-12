-- ============================================================
-- Sync catalog_products into public.products for home page display
-- Idempotent: ON CONFLICT (slug) updates price, specs, brand_id
-- ============================================================

INSERT INTO public.products
  (id, name, slug, brand, brand_id, category, price, price_value,
   description, image, specs, source_site, in_stock, featured, created_at, updated_at)
SELECT
  gen_random_uuid(),
  cp.name,
  cp.slug,
  b.name,
  b.id,
  'Smartphones',
  'Rs. ' || to_char(cp.price_npr, 'FM999,999,999'),
  cp.price_npr,
  cp.name || ' — ' || b.name || ' smartphone available at Rs. ' || to_char(cp.price_npr, 'FM999,999,999') || ' in Nepal. ' ||
  COALESCE(
    'RAM: ' || (cp.specs_json->>'ram') || ' GB, Storage: ' || (cp.specs_json->>'storage') || ' GB. ',
    ''
  ) || 'Shop now at Tamrakar Complex.',
  COALESCE(cp.image_url,
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80'),
  cp.specs_json,
  'tamrakar',
  true,
  cp.price_npr >= 50000,
  now(),
  now()
FROM public.catalog_products cp
JOIN public.brands b ON b.id = cp.brand_id
WHERE cp.is_price_list_item = true
  AND cp.verified = true
  AND cp.price_npr IS NOT NULL
ON CONFLICT (slug) DO UPDATE SET
  name        = EXCLUDED.name,
  brand       = EXCLUDED.brand,
  brand_id    = EXCLUDED.brand_id,
  category    = EXCLUDED.category,
  price       = EXCLUDED.price,
  price_value = EXCLUDED.price_value,
  description = EXCLUDED.description,
  image       = EXCLUDED.image,
  specs       = EXCLUDED.specs,
  source_site = EXCLUDED.source_site,
  in_stock    = EXCLUDED.in_stock,
  featured    = EXCLUDED.featured,
  updated_at  = now();
