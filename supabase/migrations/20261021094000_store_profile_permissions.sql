-- Profile updates use the actual store columns and require the relevant module.
CREATE OR REPLACE FUNCTION public.guard_store_profile_permissions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_owner boolean; v_permissions text[];
BEGIN
 IF auth.uid() IS NULL THEN
   IF auth.role() IN ('anon','authenticated') THEN RAISE EXCEPTION 'Sign in to edit store settings' USING ERRCODE='42501'; END IF;
   RETURN NEW;
 END IF;
 IF public.has_platform_permission('stores','edit') THEN RETURN NEW; END IF;
 v_owner:=coalesce(OLD.owner_id=auth.uid() OR OLD.owner_user_id=auth.uid(),false);
 IF v_owner THEN RETURN NEW; END IF;
 SELECT permissions INTO v_permissions FROM public.store_admins WHERE store_id=OLD.id AND user_id=auth.uid() AND status='active';
 IF jsonb_build_array(NEW.name,NEW.phone,NEW.email,NEW.location,NEW.opening_hours_text,NEW.description,NEW.whatsapp,NEW.website,NEW.services,NEW.services_json,NEW.social_links_json,NEW.opening_hours)
   IS DISTINCT FROM jsonb_build_array(OLD.name,OLD.phone,OLD.email,OLD.location,OLD.opening_hours_text,OLD.description,OLD.whatsapp,OLD.website,OLD.services,OLD.services_json,OLD.social_links_json,OLD.opening_hours)
   AND NOT coalesce('settings'=ANY(v_permissions),false) THEN
   RAISE EXCEPTION 'Store settings permission is required' USING ERRCODE='42501';
 END IF;
 IF jsonb_build_array(NEW.logo_url,NEW.banner_url,NEW.cover_image_url,NEW.theme_color,NEW.theme_slug,NEW.banner_json,NEW.custom_design_json,NEW.featured_product_ids)
   IS DISTINCT FROM jsonb_build_array(OLD.logo_url,OLD.banner_url,OLD.cover_image_url,OLD.theme_color,OLD.theme_slug,OLD.banner_json,OLD.custom_design_json,OLD.featured_product_ids)
   AND NOT coalesce('branding'=ANY(v_permissions),false) THEN
   RAISE EXCEPTION 'Store branding permission is required' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_store_profile_permissions ON public.stores;
CREATE TRIGGER guard_store_profile_permissions BEFORE UPDATE ON public.stores
FOR EACH ROW EXECUTE FUNCTION public.guard_store_profile_permissions();
