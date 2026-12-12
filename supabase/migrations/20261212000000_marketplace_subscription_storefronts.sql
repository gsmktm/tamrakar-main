BEGIN;

-- Package identity belongs to store_packages; dates and disabled subscriptions
-- must be checked at read time, including before the expiry job has run.
CREATE OR REPLACE FUNCTION public.store_os_package_for_store(input_store_id uuid)
RETURNS public.store_packages
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT effective.*
  FROM public.stores s
  LEFT JOIN public.store_packages configured
    ON configured.id = s.package_id
      OR (s.package_id IS NULL AND configured.slug = lower(trim(s.package_slug)))
  JOIN public.store_packages effective ON effective.slug = CASE
    WHEN configured.slug IN ('silver', 'gold', 'diamond')
      AND configured.is_active IS TRUE
      AND s.subscription_status = 'active'
      AND (s.subscription_start_date IS NULL OR s.subscription_start_date <= now())
      AND (s.subscription_end_date IS NULL OR s.subscription_end_date > now())
      AND NOT EXISTS (
        SELECT 1 FROM public.store_subscriptions sub WHERE sub.store_id = s.id
          AND (sub.is_enabled IS DISTINCT FROM true OR sub.status IS DISTINCT FROM 'active'
            OR sub.start_date > now() OR sub.end_date <= now())
      )
    THEN configured.slug ELSE 'free' END
  WHERE s.id = input_store_id
  LIMIT 1;
$$;

-- Explicit public columns only. The helper view centralizes publication and
-- entitlement checks for the listing feed and the rotating storefront RPC.
CREATE OR REPLACE VIEW public.public_marketplace_stores AS
SELECT s.id, s.name, s.slug, s.seo_slug, s.logo_url,
  CASE WHEN p.slug IN ('gold', 'diamond')
    THEN coalesce(nullif(s.cover_image_url, ''), nullif(s.banner_url, '')) END AS cover_url,
  s.location, s.description, p.slug AS package_slug,
  (s.is_verified IS TRUE AND p.verified_badge_enabled IS TRUE) AS is_verified,
  (p.featured_enabled IS TRUE) AS featured_enabled,
  p.product_limit,
  CASE
    WHEN p.slug = 'diamond' AND s.theme_slug IN ('default','basic','modern','editorial','premium','luxury','atelier','custom') THEN s.theme_slug
    WHEN p.slug IN ('silver','gold') AND s.theme_slug IN ('default','basic','modern','editorial','premium') THEN s.theme_slug
    ELSE 'basic'
  END AS theme_slug
FROM public.stores s
CROSS JOIN LATERAL public.store_os_package_for_store(s.id) p
WHERE s.status = 'active' AND s.public_status = 'published'
  AND s.is_active IS DISTINCT FROM false
  AND p.slug IN ('silver','gold','diamond')
  AND coalesce(p.product_limit, 0) <> 0
  AND coalesce(s.slug, '') !~* '^(demo-store-[0-9]+|tamrakar-demo-store)$'
  AND coalesce(s.seo_slug, '') !~* '^(demo-store-[0-9]+|tamrakar-demo-store)$'
  AND trim(coalesce(s.name, '')) !~* '^(Demo Store [0-9]{4}( - .+)?|Tamrakar Demo Store)$';

REVOKE ALL ON public.public_marketplace_stores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_marketplace_stores TO anon, authenticated, service_role;

-- Preserve the existing column order/types so all listing consumers continue
-- to work. Independent sellers do not require a store subscription.
CREATE OR REPLACE VIEW public.public_marketplace_items AS
SELECT 'store_product'::text AS source_type,
  sp.id, sp.store_id, s.name AS store_name, s.slug AS store_slug,
  s.seo_slug AS store_seo_slug, s.logo_url AS store_logo_url,
  s.is_verified AS store_is_verified, s.featured_enabled AS store_is_featured,
  s.package_slug AS store_package_slug, sp.catalog_product_id,
  coalesce(sp.discount_price, sp.price_sale, sp.price)::numeric AS price,
  coalesce(sp.stock_quantity, sp.stock, 0)::integer AS stock,
  sp.status, sp.created_by, sp.created_at, sp.updated_at,
  sp.title, sp.brand, sp.model, sp.description, s.location,
  CASE WHEN lower(sp.product_type) IN ('new_phone','used_phone','phone','mobile','smartphone','smartphones')
    THEN 'mobile' ELSE lower(sp.product_type) END AS category,
  coalesce(nullif(regexp_replace(lower(trim(sp.condition)), '[- ]+', '_', 'g'), ''),
    CASE WHEN sp.product_type = 'used_phone' THEN 'used' ELSE 'new' END) AS condition,
  sp.images,
  CASE s.package_slug WHEN 'diamond' THEN 4 WHEN 'gold' THEN 3 WHEN 'silver' THEN 2 ELSE 1 END AS tier_weight
FROM public.store_products sp
JOIN public.public_marketplace_stores s ON s.id = sp.store_id
WHERE sp.status = 'active' AND coalesce(sp.stock_quantity, sp.stock, 0) > 0
  AND coalesce(sp.discount_price, sp.price_sale, sp.price, 0) > 0
UNION ALL
SELECT 'user_listing'::text AS source_type,
  sl.id, sl.store_id, s.name AS store_name, s.slug AS store_slug,
  s.seo_slug AS store_seo_slug, s.logo_url AS store_logo_url,
  s.is_verified AS store_is_verified, s.featured_enabled AS store_is_featured,
  coalesce(s.package_slug, 'free') AS store_package_slug, sl.catalog_product_id,
  sl.price::numeric AS price, 1::integer AS stock,
  sl.status, sl.user_id AS created_by, sl.created_at, sl.updated_at,
  sl.title, sl.brand, sl.model, sl.description, sl.location,
  CASE WHEN lower(sl.category) = 'watch' THEN 'smartwatch'
    WHEN lower(sl.category) IN ('phone','smartphone','smartphones') THEN 'mobile'
    ELSE coalesce(lower(sl.category), 'other') END AS category,
  regexp_replace(lower(trim(sl.condition)), '[- ]+', '_', 'g') AS condition,
  to_jsonb(sl.images) AS images,
  CASE s.package_slug WHEN 'diamond' THEN 4 WHEN 'gold' THEN 3 WHEN 'silver' THEN 2 ELSE 1 END AS tier_weight
FROM public.sell_listings sl
LEFT JOIN public.public_marketplace_stores s ON s.id = sl.store_id
WHERE sl.status = 'active' AND sl.price > 0
  AND (sl.store_id IS NULL OR s.id IS NOT NULL);

REVOKE ALL ON public.public_marketplace_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_marketplace_items TO anon, authenticated, service_role;

CREATE INDEX IF NOT EXISTS marketplace_store_products_active_idx
  ON public.store_products (store_id, created_at DESC, id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS marketplace_store_listings_active_idx
  ON public.sell_listings (store_id, created_at DESC, id) WHERE status = 'active';

-- One bounded request returns four spots per paid tier and four used-phone
-- groups. A caller-provided seed gives random ordering without duplicates and
-- allows a new selection on the next rotation, without fetching every store.
CREATE OR REPLACE FUNCTION public.get_marketplace_storefronts(
  p_seed text DEFAULT '', p_limit integer DEFAULT 4
) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH eligible AS MATERIALIZED (
    SELECT s.*, md5(left(coalesce(p_seed, ''), 128) || ':' || s.id::text) AS rotation_key
    FROM public.public_marketplace_stores s
  ), used_items AS MATERIALIZED (
    SELECT i.*, row_number() OVER (PARTITION BY i.store_id ORDER BY i.created_at DESC NULLS LAST, i.id) AS listing_position
    FROM public.public_marketplace_items i
    WHERE i.store_id IS NOT NULL AND i.category = 'mobile'
      AND i.condition IN ('used', 'like_new', 'refurbished', 'fair')
  ), used_counts AS (
    SELECT store_id, count(*) AS total FROM used_items GROUP BY store_id
  ), stores AS MATERIALIZED (
    SELECT e.id, e.package_slug, e.featured_enabled, e.rotation_key,
      coalesce(c.total, 0) AS used_phone_count,
      jsonb_build_object('id',e.id,'name',e.name,'slug',e.slug,'seo_slug',e.seo_slug,
        'logo_url',e.logo_url,'cover_url',e.cover_url,'location',e.location,
        'description',e.description,'package_slug',e.package_slug,
        'is_verified',e.is_verified,'theme_slug',e.theme_slug,
        'used_phone_count',coalesce(c.total,0)) AS card
    FROM eligible e LEFT JOIN used_counts c ON c.store_id = e.id
  ), diamond AS (
    SELECT * FROM stores WHERE package_slug='diamond' AND featured_enabled
    ORDER BY rotation_key, id LIMIT least(greatest(coalesce(p_limit,4),1),4)
  ), gold AS (
    SELECT * FROM stores WHERE package_slug='gold' AND featured_enabled
    ORDER BY rotation_key, id LIMIT least(greatest(coalesce(p_limit,4),1),4)
  ), used_stores AS (
    SELECT * FROM stores WHERE used_phone_count>0
    ORDER BY rotation_key, id LIMIT least(greatest(coalesce(p_limit,4),1),4)
  )
  SELECT jsonb_build_object(
    'diamond', coalesce((SELECT jsonb_agg(card ORDER BY rotation_key, id) FROM diamond),'[]'::jsonb),
    'gold', coalesce((SELECT jsonb_agg(card ORDER BY rotation_key, id) FROM gold),'[]'::jsonb),
    'used_phone_stores', coalesce((SELECT jsonb_agg(jsonb_build_object(
      'store',s.card,'total',s.used_phone_count,
      'listings',(SELECT jsonb_agg(to_jsonb(i)-'listing_position' ORDER BY i.listing_position)
        FROM used_items i WHERE i.store_id=s.id AND i.listing_position<=4)
    ) ORDER BY s.rotation_key,s.id) FROM used_stores s),'[]'::jsonb),
    'counts',jsonb_build_object(
      'diamond',(SELECT count(*) FROM stores WHERE package_slug='diamond' AND featured_enabled),
      'gold',(SELECT count(*) FROM stores WHERE package_slug='gold' AND featured_enabled),
      'used_phone_stores',(SELECT count(*) FROM stores WHERE used_phone_count>0)
    )
  );
$$;
REVOKE ALL ON FUNCTION public.get_marketplace_storefronts(text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_marketplace_storefronts(text,integer) TO anon, authenticated, service_role;

-- An explicit administrator override is separate from payment verification.
-- It never claims an invoice was paid, never republishes a store, and updates
-- both canonical runtime records in the same audited transaction.
CREATE OR REPLACE FUNCTION public.admin_set_store_subscription(
  p_store_id uuid, p_package_slug text, p_status text DEFAULT 'active',
  p_billing_cycle text DEFAULT 'monthly', p_end_date timestamptz DEFAULT NULL,
  p_reason text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_store public.stores%ROWTYPE;
  v_package public.store_packages%ROWTYPE;
  v_start timestamptz;
  v_end timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_platform_permission('subscriptions','approve'),false) THEN
    RAISE EXCEPTION 'Subscription approval permission is required' USING ERRCODE='42501';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('active','suspended','cancelled','expired') THEN
    RAISE EXCEPTION 'Unsupported subscription status' USING ERRCODE='22023';
  END IF;
  IF p_billing_cycle IS NULL OR p_billing_cycle NOT IN ('monthly','yearly') THEN
    RAISE EXCEPTION 'Unsupported billing cycle' USING ERRCODE='22023';
  END IF;
  IF length(trim(coalesce(p_reason,'')))<3 OR length(p_reason)>1000 THEN
    RAISE EXCEPTION 'Provide an administrative reason between 3 and 1000 characters' USING ERRCODE='22023';
  END IF;
  SELECT * INTO v_package FROM public.store_packages
    WHERE slug=p_package_slug AND slug IN ('free','silver','gold','diamond')
      AND (slug='free' OR is_active IS TRUE);
  IF NOT FOUND THEN RAISE EXCEPTION 'Active package not found' USING ERRCODE='22023'; END IF;
  SELECT * INTO v_store FROM public.stores WHERE id=p_store_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Store not found' USING ERRCODE='P0002'; END IF;
  v_start := CASE WHEN v_store.package_id=v_package.id AND v_store.subscription_start_date<=now()
    THEN v_store.subscription_start_date ELSE now() END;
  v_end := CASE WHEN v_package.slug='free' THEN NULL
    WHEN p_end_date IS NOT NULL THEN p_end_date
    WHEN v_store.package_id=v_package.id AND (p_status<>'active' OR v_store.subscription_end_date>now())
      THEN v_store.subscription_end_date
    WHEN p_status='expired' THEN now()
    ELSE now()+make_interval(days=>CASE WHEN p_billing_cycle='yearly' THEN 365 ELSE 30 END) END;
  IF p_status='active' AND v_package.slug<>'free' AND (v_end IS NULL OR v_end<=now()) THEN
    RAISE EXCEPTION 'An active paid subscription needs a future end date' USING ERRCODE='22023';
  END IF;
  INSERT INTO public.store_subscriptions(store_id,package_id,status,is_enabled,start_date,end_date,billing_cycle,auto_renew)
  VALUES(p_store_id,v_package.id,p_status,p_status='active',v_start,v_end,p_billing_cycle,false)
  ON CONFLICT(store_id) DO UPDATE SET package_id=EXCLUDED.package_id,status=EXCLUDED.status,
    is_enabled=EXCLUDED.is_enabled,start_date=EXCLUDED.start_date,end_date=EXCLUDED.end_date,
    billing_cycle=EXCLUDED.billing_cycle,updated_at=now();
  UPDATE public.stores SET package_id=v_package.id,package_slug=v_package.slug,
    subscription_status=p_status,subscription_start_date=v_start,subscription_end_date=v_end,updated_at=now()
  WHERE id=p_store_id;
  INSERT INTO public.audit_logs(actor_id,actor_role,action,module,target_id,old_data,new_data)
  VALUES(auth.uid(),'admin','subscription.admin_override','subscriptions',p_store_id,
    jsonb_build_object('package_id',v_store.package_id,'status',v_store.subscription_status,'end_date',v_store.subscription_end_date),
    jsonb_build_object('package_id',v_package.id,'package_slug',v_package.slug,'status',p_status,
      'end_date',v_end,'billing_cycle',p_billing_cycle,'reason',trim(p_reason)));
  RETURN p_store_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_store_subscription(uuid,text,text,text,timestamptz,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_store_subscription(uuid,text,text,text,timestamptz,text) TO authenticated;

-- Match the theme catalog in storeThemeBuilder.ts. Expired subscriptions can
-- retain their saved design but cannot select paid-only themes or settings.
CREATE OR REPLACE FUNCTION public.store_theme_min_rank(p_theme_slug text)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path=public,pg_temp AS $$
  SELECT CASE p_theme_slug WHEN 'default' THEN 0 WHEN 'basic' THEN 0
    WHEN 'modern' THEN 1 WHEN 'editorial' THEN 1 WHEN 'premium' THEN 1
    WHEN 'luxury' THEN 3 WHEN 'atelier' THEN 3 WHEN 'custom' THEN 3 ELSE 99 END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_store_theme_package()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE
  v_package text := 'free';
  v_configured public.store_packages%ROWTYPE;
  v_theme text := coalesce(NEW.theme_slug,'basic');
  v_subscription_change boolean := TG_OP='INSERT';
BEGIN
  SELECT * INTO v_configured FROM public.store_packages
    WHERE id=NEW.package_id OR (NEW.package_id IS NULL AND slug=lower(trim(NEW.package_slug))) LIMIT 1;
  NEW.package_slug := coalesce(v_configured.slug,'free');
  IF v_configured.is_active IS TRUE AND NEW.subscription_status='active'
    AND (NEW.subscription_start_date IS NULL OR NEW.subscription_start_date<=now())
    AND (NEW.subscription_end_date IS NULL OR NEW.subscription_end_date>now())
    AND NOT EXISTS(SELECT 1 FROM public.store_subscriptions sub WHERE sub.store_id=NEW.id
      AND (sub.is_enabled IS DISTINCT FROM true OR sub.status IS DISTINCT FROM 'active'
        OR sub.start_date>now() OR sub.end_date<=now())) THEN
    v_package := NEW.package_slug;
  END IF;
  IF TG_OP='UPDATE' THEN
    v_subscription_change := ROW(NEW.package_id,NEW.package_slug,NEW.subscription_status,NEW.subscription_start_date,NEW.subscription_end_date)
      IS DISTINCT FROM ROW(OLD.package_id,OLD.package_slug,OLD.subscription_status,OLD.subscription_start_date,OLD.subscription_end_date);
  END IF;
  IF public.store_theme_rank(v_package)<public.store_theme_min_rank(v_theme) THEN
    IF v_subscription_change THEN
      NEW.theme_slug := CASE WHEN v_package IN ('silver','gold','diamond') THEN 'modern' ELSE 'basic' END;
    ELSIF TG_OP='INSERT' OR NEW.theme_slug IS DISTINCT FROM OLD.theme_slug THEN
      RAISE EXCEPTION 'Theme % is locked for % stores',v_theme,v_package USING ERRCODE='42501';
    END IF;
  END IF;
  -- Preserve saved presentation during automatic expiry. Enforce every direct
  -- customization attempt using the effective tier, including stale sessions.
  IF TG_OP='INSERT' OR (NOT v_subscription_change AND TG_OP='UPDATE') THEN
    IF v_package<>'diamond' AND (
      (TG_OP='INSERT' AND (NEW.theme_color IS NOT NULL OR coalesce(NEW.custom_design_json,'{}'::jsonb)<>'{}'::jsonb))
      OR (TG_OP='UPDATE' AND (NEW.theme_color IS DISTINCT FROM OLD.theme_color OR NEW.custom_design_json IS DISTINCT FROM OLD.custom_design_json))
    ) THEN RAISE EXCEPTION 'Custom design requires Diamond' USING ERRCODE='42501'; END IF;
    IF v_package NOT IN ('gold','diamond') AND (
      (TG_OP='INSERT' AND coalesce(NEW.banner_json,'{}'::jsonb)<>'{}'::jsonb)
      OR (TG_OP='UPDATE' AND NEW.banner_json IS DISTINCT FROM OLD.banner_json)
    ) THEN RAISE EXCEPTION 'Store banners require Gold or Diamond' USING ERRCODE='42501'; END IF;
  END IF;
  NEW.opening_hours:=coalesce(NEW.opening_hours,'{}'::jsonb);
  NEW.services_json:=coalesce(NEW.services_json,'[]'::jsonb);
  NEW.social_links_json:=coalesce(NEW.social_links_json,'{}'::jsonb);
  NEW.featured_product_ids:=coalesce(NEW.featured_product_ids,'[]'::jsonb);
  NEW.banner_json:=coalesce(NEW.banner_json,'{}'::jsonb);
  NEW.custom_design_json:=coalesce(NEW.custom_design_json,'{}'::jsonb);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS enforce_store_theme_package ON public.stores;
CREATE TRIGGER enforce_store_theme_package
BEFORE INSERT OR UPDATE OF package_id,package_slug,subscription_status,subscription_start_date,subscription_end_date,
  theme_slug,theme_color,banner_json,custom_design_json,featured_product_ids,opening_hours,services_json,social_links_json
ON public.stores FOR EACH ROW EXECUTE FUNCTION public.enforce_store_theme_package();
REVOKE ALL ON FUNCTION public.enforce_store_theme_package() FROM PUBLIC,anon,authenticated;

COMMENT ON FUNCTION public.get_marketplace_storefronts(text,integer) IS
  'Public active subscription storefronts: up to four Diamond, four Gold, and four used-phone store groups. Seed rotates eligible stores; inventory and packages are resolved server-side.';
NOTIFY pgrst, 'reload schema';
COMMIT;
