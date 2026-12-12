BEGIN;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS video_url text;
-- Platform catalog entries have no seller; checkout still requires a published store.
ALTER TABLE public.products ALTER COLUMN store_id DROP NOT NULL;
-- Atomic checkout reserves store inventory. This legacy trigger used reviews_count as stock.
DROP TRIGGER IF EXISTS trg_deduct_stock_on_order ON public.order_items;
-- The old trigger silently rewrote stock flags. Validate explicitly after price normalization.
DROP TRIGGER IF EXISTS products_enforce_publish_eligibility ON public.products;

-- Existing permissive policies must not let staff bypass module permissions.
CREATE OR REPLACE FUNCTION public.guard_product_management() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store uuid; v_action text; v_allowed boolean; v_amount text; v_reference record; v_used boolean; v_review_product public.products;
BEGIN
 -- Review aggregation runs under the customer's identity. Permit only derived totals,
 -- at trigger depth, with every other field unchanged (including legacy incomplete rows).
 IF TG_OP='UPDATE' AND pg_trigger_depth()>1 THEN
  SELECT populated.* INTO v_review_product FROM jsonb_populate_record(OLD,
    (SELECT jsonb_build_object('rating',coalesce(avg(rating),0),'reviews_count',count(*))
      FROM public.product_reviews WHERE product_id=OLD.id)) AS populated;
  IF (to_jsonb(NEW)-'updated_at')=(to_jsonb(v_review_product)-'updated_at') THEN
   NEW.updated_at:=clock_timestamp();
   RETURN NEW;
  END IF;
 END IF;
 v_action:=CASE TG_OP WHEN 'INSERT' THEN 'create' WHEN 'UPDATE' THEN 'edit' ELSE 'delete' END;
 v_store:=CASE WHEN TG_OP='INSERT' THEN NEW.store_id ELSE OLD.store_id END;
 IF auth.uid() IS NULL THEN
  IF auth.role() IN ('anon','authenticated') THEN RAISE EXCEPTION 'Sign in to manage products' USING ERRCODE='42501'; END IF;
 ELSE
  v_allowed:=public.has_platform_permission('products',v_action);
  IF NOT coalesce(v_allowed,false) THEN
   IF v_store IS NULL OR NOT EXISTS(SELECT 1 FROM public.stores s WHERE s.id=v_store AND
      (s.owner_id=auth.uid() OR s.owner_user_id=auth.uid() OR EXISTS(
        SELECT 1 FROM public.store_admins a WHERE a.store_id=s.id AND a.user_id=auth.uid() AND a.status='active' AND 'products'=ANY(a.permissions)))) THEN
    RAISE EXCEPTION 'Product management permission is required' USING ERRCODE='42501';
   END IF;
   IF TG_OP='UPDATE' AND NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'Only a platform product editor can transfer a product' USING ERRCODE='42501';
   END IF;
  END IF;
 END IF;
 IF TG_OP='DELETE' THEN
  -- Protect history even where older foreign keys use cascading deletion.
  FOR v_reference IN SELECT n.nspname AS schema_name,c.relname AS table_name,a.attname AS column_name
    FROM pg_constraint f JOIN pg_class c ON c.oid=f.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
    JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=f.conkey[1]
    WHERE f.contype='f' AND f.confrelid='public.products'::regclass AND cardinality(f.conkey)=1
  LOOP
   EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I.%I WHERE %I=$1)',v_reference.schema_name,v_reference.table_name,v_reference.column_name) INTO v_used USING OLD.id;
   IF v_used THEN RAISE EXCEPTION 'This product is referenced by other records. Mark it out of stock instead of deleting it.' USING ERRCODE='23503'; END IF;
  END LOOP;
  RETURN OLD;
 END IF;
 IF TG_OP='INSERT' OR ROW(NEW.name,NEW.category,NEW.slug) IS DISTINCT FROM ROW(OLD.name,OLD.category,OLD.slug) THEN
  IF nullif(trim(NEW.name),'') IS NULL OR nullif(trim(NEW.category),'') IS NULL OR NEW.slug IS NULL OR NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN
   RAISE EXCEPTION 'Name, category and a valid product slug are required' USING ERRCODE='22023';
  END IF;
  NEW.name:=trim(NEW.name); NEW.category:=trim(NEW.category);
 END IF;
 IF TG_OP='INSERT' OR ROW(NEW.price,NEW.price_value) IS DISTINCT FROM ROW(OLD.price,OLD.price_value) THEN
  v_amount:=regexp_replace(trim(NEW.price),'^(NPR|Rs[.]?)[[:space:]]*','','i');
  IF v_amount IS NULL OR v_amount !~ '^[0-9][0-9,]*([.][0-9]{1,2})?$' THEN RAISE EXCEPTION 'Enter a valid positive NPR price' USING ERRCODE='22023'; END IF;
  NEW.price_value:=round(replace(v_amount,',','')::numeric);
  IF NEW.price_value<=0 OR NEW.price_value>1000000000 THEN RAISE EXCEPTION 'Price is outside the supported range' USING ERRCODE='22023'; END IF;
 END IF;
 IF (TG_OP='INSERT' OR NEW.specs IS DISTINCT FROM OLD.specs) AND NEW.specs IS NOT NULL AND jsonb_typeof(NEW.specs::jsonb)<>'object' THEN
  RAISE EXCEPTION 'Specifications must be a JSON object' USING ERRCODE='22023';
 END IF;
 IF NEW.in_stock IS TRUE AND (nullif(trim(NEW.brand),'') IS NULL OR nullif(trim(NEW.description),'') IS NULL OR nullif(trim(NEW.image),'') IS NULL OR coalesce(NEW.price_value,0)<=0) THEN
  RAISE EXCEPTION 'Complete brand, description, image and price before enabling stock' USING ERRCODE='22023';
 END IF;
 IF NEW.video_url IS NOT NULL AND NEW.video_url !~ '^https?://' THEN RAISE EXCEPTION 'Video URL must use http or https' USING ERRCODE='22023'; END IF;
 NEW.updated_at:=clock_timestamp();
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS zz_guard_product_management ON public.products;
CREATE TRIGGER zz_guard_product_management BEFORE INSERT OR UPDATE OR DELETE ON public.products FOR EACH ROW EXECUTE FUNCTION public.guard_product_management();

CREATE OR REPLACE FUNCTION public.audit_product_management() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF auth.uid() IS NOT NULL THEN
  PERFORM public.log_privileged_action('PRODUCT_'||TG_OP,'products','products',coalesce(NEW.id,OLD.id),coalesce(NEW.store_id,OLD.store_id),CASE WHEN TG_OP<>'INSERT' THEN to_jsonb(OLD) END,CASE WHEN TG_OP<>'DELETE' THEN to_jsonb(NEW) END);
 END IF;
 RETURN coalesce(NEW,OLD);
END; $$;
DROP TRIGGER IF EXISTS audit_product_management ON public.products;
CREATE TRIGGER audit_product_management AFTER INSERT OR UPDATE OR DELETE ON public.products FOR EACH ROW EXECUTE FUNCTION public.audit_product_management();
REVOKE ALL ON FUNCTION public.guard_product_management() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.audit_product_management() FROM PUBLIC,anon,authenticated;
COMMIT;
