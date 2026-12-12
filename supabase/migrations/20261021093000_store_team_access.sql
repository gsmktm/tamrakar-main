-- Store access lives in store_admins. store_staff is a separate personnel directory.
-- Serialize activation with package renewal and other team writes for this store.
CREATE OR REPLACE FUNCTION public.enforce_store_team_capacity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store public.stores%rowtype; v_limit integer; v_count integer;
BEGIN
 IF NEW.status IS DISTINCT FROM 'active' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND OLD.status='active' THEN RETURN NEW; END IF;
 SELECT * INTO v_store FROM public.stores WHERE id=NEW.store_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Store not found'; END IF;
 IF NEW.user_id=v_store.owner_id OR NEW.user_id=v_store.owner_user_id THEN RETURN NEW; END IF;
 SELECT staff_limit INTO v_limit FROM public.store_os_package_for_store(NEW.store_id);
 SELECT count(*) INTO v_count FROM public.store_admins a WHERE a.store_id=NEW.store_id AND a.status='active'
   AND a.user_id IS DISTINCT FROM v_store.owner_id AND a.user_id IS DISTINCT FROM v_store.owner_user_id;
 IF coalesce(v_limit,0)>=0 AND v_count>=coalesce(v_limit,0) THEN
   RAISE EXCEPTION 'Team limit reached for this store. Upgrade the plan or remove an active member.';
 END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS enforce_store_team_capacity ON public.store_admins;
CREATE TRIGGER enforce_store_team_capacity BEFORE INSERT OR UPDATE OF status ON public.store_admins
FOR EACH ROW EXECUTE FUNCTION public.enforce_store_team_capacity();

CREATE OR REPLACE FUNCTION public.get_store_team(p_store_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store public.stores%rowtype; v_members jsonb; v_plan public.store_packages%rowtype;
BEGIN
 SELECT * INTO v_store FROM public.stores WHERE id=p_store_id;
 IF auth.uid() IS NULL OR NOT FOUND OR NOT (auth.uid()=v_store.owner_id OR auth.uid()=v_store.owner_user_id
   OR public.has_platform_permission('store_admins','view')) IS TRUE THEN
   RAISE EXCEPTION 'Only the owner or an authorized administrator can view the team' USING ERRCODE='42501';
 END IF;
 SELECT * INTO v_plan FROM public.store_os_package_for_store(p_store_id);
 SELECT coalesce(jsonb_agg(jsonb_build_object('user_id',a.user_id,'email',u.email,'role',a.role,'status',a.status,
   'permissions',coalesce(to_jsonb(a.permissions),'[]'::jsonb),'created_at',a.created_at,
   'is_owner',a.user_id=v_store.owner_id OR a.user_id=v_store.owner_user_id) ORDER BY a.created_at),'[]'::jsonb)
 INTO v_members FROM public.store_admins a JOIN auth.users u ON u.id=a.user_id WHERE a.store_id=p_store_id;
 RETURN jsonb_build_object('members',v_members,'plan_name',coalesce(v_plan.name,'Free'),'staff_limit',coalesce(v_plan.staff_limit,0));
END; $$;

CREATE OR REPLACE FUNCTION public.set_store_team_member(p_store_id uuid,p_email text,p_permissions text[]) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store public.stores%rowtype; v_user uuid; v_before jsonb; v_exists boolean; v_permissions text[];
BEGIN
 SELECT * INTO v_store FROM public.stores WHERE id=p_store_id FOR UPDATE;
 IF auth.uid() IS NULL OR NOT FOUND OR NOT (auth.uid()=v_store.owner_id OR auth.uid()=v_store.owner_user_id
   OR public.has_platform_permission('store_admins','create') OR public.has_platform_permission('store_admins','edit')) IS TRUE THEN
   RAISE EXCEPTION 'Only the owner or an authorized administrator can change the team' USING ERRCODE='42501';
 END IF;
 IF p_permissions IS NULL OR cardinality(p_permissions)=0 OR array_position(p_permissions,NULL) IS NOT NULL OR
   NOT p_permissions <@ ARRAY['products','orders','leads','settings','branding','staff','payouts']::text[] THEN
   RAISE EXCEPTION 'Select at least one valid store permission';
 END IF;
 SELECT array_agg(DISTINCT permission ORDER BY permission) INTO v_permissions FROM unnest(p_permissions) permission;
 SELECT id INTO v_user FROM auth.users WHERE lower(email)=lower(trim(p_email)) AND email_confirmed_at IS NOT NULL LIMIT 1;
 IF v_user IS NULL THEN RAISE EXCEPTION 'A verified account with this email was not found'; END IF;
 IF v_user=v_store.owner_id OR v_user=v_store.owner_user_id THEN RAISE EXCEPTION 'Owner access cannot be changed here'; END IF;
 SELECT to_jsonb(a) INTO v_before FROM public.store_admins a WHERE store_id=p_store_id AND user_id=v_user;
 v_exists:=FOUND;
 IF NOT (auth.uid()=v_store.owner_id OR auth.uid()=v_store.owner_user_id OR
   public.has_platform_permission('store_admins',CASE WHEN v_exists THEN 'edit' ELSE 'create' END)) IS TRUE THEN
   RAISE EXCEPTION 'This membership action is not permitted' USING ERRCODE='42501';
 END IF;
 IF v_exists THEN
   UPDATE public.store_admins SET permissions=v_permissions,status='active' WHERE store_id=p_store_id AND user_id=v_user;
 ELSE
   INSERT INTO public.store_admins(store_id,user_id,role,status,permissions) VALUES(p_store_id,v_user,'staff','active',v_permissions);
 END IF;
 -- The store panel still checks membership and module grants; no platform role is assigned.
 INSERT INTO public.user_roles(user_id,role) VALUES(v_user,'storeadmin') ON CONFLICT(user_id,role) DO NOTHING;
 PERFORM public.log_privileged_action('STORE_TEAM_ACCESS_UPDATED','store_admins','store_admins',v_user,p_store_id,v_before,
   jsonb_build_object('permissions',v_permissions,'status','active'));
 RETURN v_user;
END; $$;

CREATE OR REPLACE FUNCTION public.remove_store_team_member(p_store_id uuid,p_user_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store public.stores%rowtype; v_before jsonb;
BEGIN
 SELECT * INTO v_store FROM public.stores WHERE id=p_store_id FOR UPDATE;
 IF auth.uid() IS NULL OR NOT FOUND OR NOT (auth.uid()=v_store.owner_id OR auth.uid()=v_store.owner_user_id
   OR public.has_platform_permission('store_admins','delete')) IS TRUE THEN
   RAISE EXCEPTION 'Only the owner or an authorized administrator can remove team access' USING ERRCODE='42501';
 END IF;
 IF p_user_id=v_store.owner_id OR p_user_id=v_store.owner_user_id THEN RAISE EXCEPTION 'Owner access cannot be removed here'; END IF;
 SELECT to_jsonb(a) INTO v_before FROM public.store_admins a WHERE store_id=p_store_id AND user_id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Membership not found. Refresh the team list.'; END IF;
 DELETE FROM public.store_admins WHERE store_id=p_store_id AND user_id=p_user_id;
 PERFORM public.log_privileged_action('STORE_TEAM_ACCESS_REMOVED','store_admins','store_admins',p_user_id,p_store_id,v_before,NULL);
END; $$;

REVOKE ALL ON FUNCTION public.get_store_team(uuid),public.set_store_team_member(uuid,text,text[]),public.remove_store_team_member(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_store_team(uuid),public.set_store_team_member(uuid,text,text[]),public.remove_store_team_member(uuid,uuid) TO authenticated;
