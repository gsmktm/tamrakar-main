-- Enforce staff action grants in the database, independent of visible menus.
CREATE OR REPLACE FUNCTION public.has_platform_permission(p_module text,p_action text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT auth.uid() IS NOT NULL AND (public.is_super_admin() OR (public.is_staff_admin() AND EXISTS (
   SELECT 1 FROM public.staff_permissions p WHERE p.staff_user_id=auth.uid() AND p.module_key=p_module
   AND CASE p_action WHEN 'view' THEN p.can_view WHEN 'create' THEN p.can_create WHEN 'edit' THEN p.can_edit
     WHEN 'delete' THEN p.can_delete WHEN 'approve' THEN p.can_approve WHEN 'assign' THEN p.can_assign
     WHEN 'export' THEN p.can_export ELSE false END)));
$$;
REVOKE ALL ON FUNCTION public.has_platform_permission(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_platform_permission(text,text) TO authenticated;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_roles_insert_authorization ON public.user_roles;
CREATE POLICY user_roles_insert_authorization ON public.user_roles AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK(public.is_super_admin());
DROP POLICY IF EXISTS user_roles_update_authorization ON public.user_roles;
CREATE POLICY user_roles_update_authorization ON public.user_roles AS RESTRICTIVE FOR UPDATE TO authenticated
  USING(public.is_super_admin()) WITH CHECK(public.is_super_admin());
DROP POLICY IF EXISTS user_roles_delete_authorization ON public.user_roles;
CREATE POLICY user_roles_delete_authorization ON public.user_roles AS RESTRICTIVE FOR DELETE TO authenticated USING(public.is_super_admin());

CREATE OR REPLACE FUNCTION public.guard_store_membership_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store_id uuid; v_action text;
BEGIN
 IF auth.uid() IS NULL THEN
   IF auth.role() IN ('anon','authenticated') THEN RAISE EXCEPTION 'Sign in to manage store membership' USING ERRCODE='42501'; END IF;
   RETURN coalesce(NEW,OLD);
 END IF;
 v_store_id:=CASE WHEN TG_OP='DELETE' THEN OLD.store_id ELSE NEW.store_id END;
 v_action:=CASE TG_OP WHEN 'INSERT' THEN 'create' WHEN 'DELETE' THEN 'delete' ELSE 'edit' END;
 IF TG_OP='UPDATE' AND (NEW.store_id IS DISTINCT FROM OLD.store_id OR NEW.user_id IS DISTINCT FROM OLD.user_id) THEN
   RAISE EXCEPTION 'Create a separate membership to change its owner or store' USING ERRCODE='42501'; END IF;
 IF NOT (public.has_platform_permission('store_admins',v_action) OR EXISTS(
   SELECT 1 FROM public.stores s WHERE s.id=v_store_id AND (s.owner_id=auth.uid() OR s.owner_user_id=auth.uid()))) THEN
   RAISE EXCEPTION 'Only the store owner or authorized platform administrator can change memberships' USING ERRCODE='42501'; END IF;
 RETURN coalesce(NEW,OLD);
END; $$;
DROP TRIGGER IF EXISTS guard_store_membership_admin ON public.store_admins;
CREATE TRIGGER guard_store_membership_admin BEFORE INSERT OR UPDATE OR DELETE ON public.store_admins
FOR EACH ROW EXECUTE FUNCTION public.guard_store_membership_admin();

-- Publishing and ownership are moderation decisions, including direct table writes.
CREATE OR REPLACE FUNCTION public.guard_store_identity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF auth.uid() IS NULL THEN
   IF auth.role() IN ('anon','authenticated') THEN RAISE EXCEPTION 'Sign in to manage stores' USING ERRCODE='42501'; END IF;
   RETURN NEW;
 END IF;
 IF TG_OP='INSERT' THEN
   IF NOT(public.has_platform_permission('stores','create') OR public.has_platform_permission('stores','approve')) AND (
     NEW.is_verified=true OR NEW.public_status='published' OR NEW.status='active' OR
     (NEW.owner_id IS NOT NULL AND NEW.owner_id<>auth.uid()) OR (NEW.owner_user_id IS NOT NULL AND NEW.owner_user_id<>auth.uid())) THEN
     RAISE EXCEPTION 'Published stores require administrator approval' USING ERRCODE='42501';
   END IF;
   RETURN NEW;
 END IF;
 IF NOT public.has_platform_permission('stores','edit') AND (NEW.owner_id IS DISTINCT FROM OLD.owner_id OR
   NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id OR NEW.is_verified IS DISTINCT FROM OLD.is_verified) THEN
   RAISE EXCEPTION 'Store ownership and verification require an authorized platform administrator' USING ERRCODE='42501';
 END IF;
 IF (NEW.public_status IS DISTINCT FROM OLD.public_status OR NEW.status IS DISTINCT FROM OLD.status) AND
   NOT public.has_platform_permission('stores','approve') AND NOT (
     public.has_platform_permission('subscriptions','approve') AND OLD.public_status='draft' AND NEW.public_status='published'
     AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW.subscription_status='active'
     AND EXISTS(SELECT 1 FROM public.store_applications a WHERE a.linked_store_id=NEW.id AND a.status='approved')
     AND EXISTS(SELECT 1 FROM public.subscription_payments p WHERE p.store_id=NEW.id AND p.status='completed' AND p.verified_by=auth.uid())) THEN
   RAISE EXCEPTION 'Store publication requires administrator approval' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_store_identity ON public.stores;
CREATE TRIGGER guard_store_identity BEFORE INSERT OR UPDATE ON public.stores FOR EACH ROW EXECUTE FUNCTION public.guard_store_identity();
