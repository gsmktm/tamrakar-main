-- Authenticated eligibility inquiries; no browser-controlled price, payment, or identity.
ALTER TABLE public.unlock_requests
 ADD COLUMN IF NOT EXISTS request_key uuid,
 ADD COLUMN IF NOT EXISTS request_payload jsonb,
 ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
 ADD COLUMN IF NOT EXISTS ownership_confirmed_at timestamptz,
 ADD COLUMN IF NOT EXISTS data_consent_at timestamptz,
 ADD COLUMN IF NOT EXISTS operator_notes text;
CREATE UNIQUE INDEX IF NOT EXISTS unlock_request_key_unique ON public.unlock_requests(user_id,request_key) WHERE request_key IS NOT NULL;
ALTER TABLE public.unlock_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.unlock_requests FROM anon,authenticated;
GRANT SELECT ON public.unlock_requests TO authenticated;

CREATE OR REPLACE FUNCTION public.can_manage_unlock_store(p_store_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT auth.uid() IS NOT NULL AND public.is_repair_store_admin(p_store_id) AND EXISTS(
 SELECT 1 FROM public.get_eligible_repair_stores() s WHERE s.id=p_store_id);
$$;
REVOKE ALL ON FUNCTION public.can_manage_unlock_store(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_manage_unlock_store(uuid) TO authenticated;
DROP POLICY IF EXISTS unlock_inquiry_read ON public.unlock_requests;
CREATE POLICY unlock_inquiry_read ON public.unlock_requests FOR SELECT TO authenticated USING (
 user_id=auth.uid() OR public.has_platform_permission('unlocking_requests','view') OR public.can_manage_unlock_store(assigned_store_id));
-- Restrictive policy also closes legacy broad staff policies without dropping unrelated policy names.
DROP POLICY IF EXISTS unlock_inquiry_read_guard ON public.unlock_requests;
CREATE POLICY unlock_inquiry_read_guard ON public.unlock_requests AS RESTRICTIVE FOR SELECT TO authenticated USING (
 user_id=auth.uid() OR public.has_platform_permission('unlocking_requests','view') OR public.can_manage_unlock_store(assigned_store_id));

CREATE OR REPLACE FUNCTION public.submit_unlock_inquiry(
 p_request_key uuid,p_brand text,p_model text,p_service_type text,p_customer_name text,p_customer_phone text,
 p_ownership_confirmed boolean,p_data_consent boolean,p_notes text DEFAULT NULL,p_product_id uuid DEFAULT NULL)
RETURNS public.unlock_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.unlock_requests%ROWTYPE; v_payload jsonb; v_phone text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to submit an inquiry' USING ERRCODE='42501'; END IF;
 v_phone:=regexp_replace(regexp_replace(trim(p_customer_phone),'[\s()-]','','g'),'^\+?977','');
 IF p_request_key IS NULL OR coalesce(length(trim(p_brand)),0) NOT BETWEEN 1 AND 80 OR coalesce(length(trim(p_model)),0) NOT BETWEEN 1 AND 160
 OR p_service_type IS NULL OR p_service_type NOT IN ('carrier_unlock','account_recovery') OR coalesce(length(trim(p_customer_name)),0) NOT BETWEEN 2 AND 120
 OR v_phone IS NULL OR v_phone !~ '^9[678][0-9]{8}$' OR coalesce(length(p_notes),0)>1000 OR p_ownership_confirmed IS DISTINCT FROM true OR p_data_consent IS DISTINCT FROM true
 THEN RAISE EXCEPTION 'Provide valid device, contact, ownership and consent details' USING ERRCODE='22023'; END IF;
 v_payload:=jsonb_build_object('brand',trim(p_brand),'model',trim(p_model),'service_type',p_service_type,'name',trim(p_customer_name),'phone',v_phone,'notes',nullif(trim(p_notes),''),'product_id',p_product_id);
 PERFORM pg_advisory_xact_lock(hashtextextended('unlock:'||auth.uid()::text,0));
 SELECT * INTO v_row FROM public.unlock_requests WHERE user_id=auth.uid() AND request_key=p_request_key;
 IF FOUND THEN
  IF v_row.request_payload IS DISTINCT FROM v_payload THEN RAISE EXCEPTION 'Request key already belongs to different inquiry details' USING ERRCODE='22023'; END IF;
  RETURN v_row;
 END IF;
 IF p_product_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.products WHERE id=p_product_id) THEN RAISE EXCEPTION 'Unknown product' USING ERRCODE='22023'; END IF;
 IF (SELECT count(*) FROM public.unlock_requests WHERE user_id=auth.uid() AND created_at>now()-interval '1 hour')>=5 THEN RAISE EXCEPTION 'Too many inquiries. Please try again later' USING ERRCODE='P0001'; END IF;
 INSERT INTO public.unlock_requests(user_id,request_key,request_payload,product_id,brand,model,service_type,customer_name,customer_phone,notes,status,payment_method,payment_status,quoted_price_npr,ownership_confirmed_at,data_consent_at)
 VALUES(auth.uid(),p_request_key,v_payload,p_product_id,trim(p_brand),trim(p_model),p_service_type,trim(p_customer_name),v_phone,nullif(trim(p_notes),''),'pending',NULL,'pending',NULL,now(),now()) RETURNING * INTO v_row;
 RETURN v_row;
END; $$;
REVOKE ALL ON FUNCTION public.submit_unlock_inquiry(uuid,text,text,text,text,text,boolean,boolean,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_unlock_inquiry(uuid,text,text,text,text,text,boolean,boolean,text,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_unlock_request_status(p_request_id uuid,p_status text,p_notes text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.unlock_requests%ROWTYPE; v_old jsonb;
BEGIN
 SELECT * INTO v_row FROM public.unlock_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Inquiry not found' USING ERRCODE='P0002'; END IF;
 IF auth.uid() IS NULL OR NOT(public.has_platform_permission('unlocking_requests','edit') OR public.can_manage_unlock_store(v_row.assigned_store_id)) THEN RAISE EXCEPTION 'Unlocking edit permission required' USING ERRCODE='42501'; END IF;
 IF v_row.status NOT IN ('pending','processing') THEN RAISE EXCEPTION 'Closed inquiries cannot be changed' USING ERRCODE='22023'; END IF;
 IF p_status IS NULL OR NOT(p_status=v_row.status OR (v_row.status='pending' AND p_status IN ('processing','cancelled')) OR (v_row.status='processing' AND p_status IN ('completed','cancelled')))
 THEN RAISE EXCEPTION 'Invalid inquiry status transition' USING ERRCODE='22023'; END IF;
 IF coalesce(length(p_notes),0)>1000 THEN RAISE EXCEPTION 'Notes too long' USING ERRCODE='22023'; END IF;
 v_old:=to_jsonb(v_row);
 UPDATE public.unlock_requests SET status=p_status,operator_notes=coalesce(nullif(trim(p_notes),''),operator_notes),updated_at=now() WHERE id=p_request_id RETURNING * INTO v_row;
 PERFORM public.log_privileged_action('UPDATE_UNLOCK','unlocking_requests','unlock_requests',p_request_id,v_row.assigned_store_id,v_old,to_jsonb(v_row));
END; $$;
REVOKE ALL ON FUNCTION public.update_unlock_request_status(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.update_unlock_request_status(uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.assign_unlock_inquiry(p_request_id uuid,p_store_id uuid)
RETURNS public.unlock_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.unlock_requests%ROWTYPE; v_old jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_platform_permission('unlocking_requests','assign') THEN RAISE EXCEPTION 'Unlocking assignment permission required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_row FROM public.unlock_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND OR v_row.status NOT IN ('pending','processing') THEN RAISE EXCEPTION 'Only open inquiries can be assigned' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.get_eligible_repair_stores() WHERE id=p_store_id) THEN RAISE EXCEPTION 'Select an eligible service store' USING ERRCODE='22023'; END IF;
 v_old:=to_jsonb(v_row);
 UPDATE public.unlock_requests SET assigned_store_id=p_store_id,updated_at=now() WHERE id=p_request_id RETURNING * INTO v_row;
 PERFORM public.log_privileged_action('ASSIGN_UNLOCK','unlocking_requests','unlock_requests',p_request_id,p_store_id,v_old,to_jsonb(v_row));
 RETURN v_row;
END; $$;
REVOKE ALL ON FUNCTION public.assign_unlock_inquiry(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.assign_unlock_inquiry(uuid,uuid) TO authenticated;
