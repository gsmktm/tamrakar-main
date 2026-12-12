ALTER TABLE public.exchange_requests
 ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id),
 ADD COLUMN IF NOT EXISTS customer_email text,
 ADD COLUMN IF NOT EXISTS offered_value numeric,
 ADD COLUMN IF NOT EXISTS offer_revision integer NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS offered_at timestamptz,
 ADD COLUMN IF NOT EXISTS responded_at timestamptz,
 ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.submit_exchange_request(p_store_id uuid,p_name text,p_phone text,p_email text,p_old_device jsonb,p_new_device jsonb DEFAULT '{}'::jsonb,p_estimate numeric DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_id uuid;
BEGIN
 IF length(trim(coalesce(p_name,'')))<2 OR NOT public.is_valid_nepal_phone(p_phone)
   OR jsonb_typeof(p_old_device) IS DISTINCT FROM 'object' OR nullif(trim(p_old_device->>'model'),'') IS NULL THEN RAISE EXCEPTION 'Valid contact and device details are required'; END IF;
 IF nullif(p_email,'') IS NOT NULL AND NOT public.is_valid_email(p_email) THEN RAISE EXCEPTION 'Invalid email'; END IF;
 IF p_estimate<0 OR p_estimate>10000000 THEN RAISE EXCEPTION 'Invalid estimate'; END IF;
 IF p_store_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.stores s CROSS JOIN LATERAL public.store_os_package_for_store(s.id) p
   WHERE s.id=p_store_id AND s.status='active' AND s.public_status='published' AND p.exchange_enabled) THEN RAISE EXCEPTION 'Store is not accepting exchanges'; END IF;
 IF NOT public.check_rate_limit('exchange_request',coalesce(auth.uid()::text,p_phone),5,3600) THEN RAISE EXCEPTION 'Too many requests. Please try later.'; END IF;
 INSERT INTO public.exchange_requests(user_id,store_id,customer_name,customer_phone,customer_email,old_device,new_device,trade_in_value,status)
 VALUES(auth.uid(),p_store_id,left(trim(p_name),120),left(p_phone,32),left(lower(trim(p_email)),254),p_old_device,p_new_device,p_estimate,'pending') RETURNING id INTO v_id;
 RETURN v_id;
END; $$;

CREATE OR REPLACE FUNCTION public.update_exchange_workflow(p_request_id uuid,p_status text,p_offer_value numeric DEFAULT NULL,p_note text DEFAULT NULL)
RETURNS public.exchange_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_request public.exchange_requests%ROWTYPE; v_before jsonb;
BEGIN
 SELECT * INTO v_request FROM public.exchange_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Exchange request not found'; END IF;
 IF auth.uid() IS NULL OR NOT(public.has_platform_permission('leads','edit') OR EXISTS(
   SELECT 1 FROM public.stores s WHERE s.id=v_request.store_id AND (s.owner_id=auth.uid() OR s.owner_user_id=auth.uid())) OR EXISTS(
   SELECT 1 FROM public.store_admins sa WHERE sa.store_id=v_request.store_id AND sa.user_id=auth.uid() AND sa.status='active' AND 'leads'=ANY(sa.permissions))) THEN
   RAISE EXCEPTION 'Exchange access denied' USING ERRCODE='42501'; END IF;
 IF p_status IS NULL THEN RAISE EXCEPTION 'Exchange status is required'; END IF;
 IF NOT ((coalesce(v_request.status,'pending') IN ('pending','new') AND p_status IN ('contacted','rejected')) OR
   (v_request.status='contacted' AND p_status IN ('inspected','rejected')) OR
   (v_request.status='inspected' AND p_status IN ('offered','rejected')) OR
   (v_request.status='offered' AND p_status IN ('offered','rejected')) OR
   (v_request.status='accepted' AND p_status IN ('completed','cancelled'))) THEN RAISE EXCEPTION 'Invalid exchange transition'; END IF;
 IF p_status='offered' AND (p_offer_value IS NULL OR p_offer_value<=0 OR p_offer_value>10000000) THEN RAISE EXCEPTION 'Enter a valid inspected offer'; END IF;
 v_before:=to_jsonb(v_request);
 UPDATE public.exchange_requests SET status=p_status,
   offered_value=CASE WHEN p_status='offered' THEN p_offer_value ELSE offered_value END,
   offer_revision=offer_revision+CASE WHEN p_status='offered' THEN 1 ELSE 0 END,
   offered_at=CASE WHEN p_status='offered' THEN now() ELSE offered_at END,
   notes=coalesce(nullif(left(trim(p_note),2000),''),notes),updated_at=now() WHERE id=p_request_id RETURNING * INTO v_request;
 PERFORM public.log_privileged_action('EXCHANGE_'||upper(p_status),'leads','exchange_requests',p_request_id,v_request.store_id,v_before,to_jsonb(v_request));
 RETURN v_request;
END; $$;

CREATE OR REPLACE FUNCTION public.respond_to_exchange_offer(p_request_id uuid,p_accept boolean,p_offer_revision integer)
RETURNS public.exchange_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_request public.exchange_requests%ROWTYPE;
BEGIN
 SELECT * INTO v_request FROM public.exchange_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND OR auth.uid() IS NULL OR v_request.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Exchange access denied' USING ERRCODE='42501'; END IF;
 IF p_accept IS NULL OR v_request.status<>'offered' OR v_request.offered_value IS NULL
   OR v_request.offer_revision IS DISTINCT FROM p_offer_revision THEN RAISE EXCEPTION 'The offer changed. Refresh and review the latest offer.'; END IF;
 UPDATE public.exchange_requests SET status=CASE WHEN p_accept THEN 'accepted' ELSE 'declined' END,responded_at=now(),updated_at=now()
 WHERE id=p_request_id RETURNING * INTO v_request;
 PERFORM public.log_privileged_action('EXCHANGE_CUSTOMER_RESPONSE','leads','exchange_requests',p_request_id,v_request.store_id,NULL,
   jsonb_build_object('accepted',p_accept,'offer_revision',p_offer_revision,'offered_value',v_request.offered_value));
 RETURN v_request;
END; $$;
ALTER TABLE public.exchange_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customer_read_exchange ON public.exchange_requests;
CREATE POLICY customer_read_exchange ON public.exchange_requests FOR SELECT TO authenticated USING(user_id=auth.uid());
-- A restrictive policy also closes legacy overly broad SELECT policies.
DROP POLICY IF EXISTS exchange_read_boundary ON public.exchange_requests;
CREATE POLICY exchange_read_boundary ON public.exchange_requests AS RESTRICTIVE FOR SELECT TO authenticated USING(
 user_id=auth.uid() OR public.has_platform_permission('leads','view') OR EXISTS(SELECT 1 FROM public.stores s WHERE s.id=store_id AND (s.owner_id=auth.uid() OR s.owner_user_id=auth.uid())) OR
 EXISTS(SELECT 1 FROM public.store_admins sa WHERE sa.store_id=exchange_requests.store_id AND sa.user_id=auth.uid() AND sa.status='active' AND 'leads'=ANY(sa.permissions)));
GRANT SELECT ON public.exchange_requests TO authenticated;
REVOKE ALL ON public.exchange_requests FROM anon;
REVOKE INSERT,UPDATE,DELETE ON public.exchange_requests FROM authenticated;
REVOKE ALL ON FUNCTION public.submit_exchange_request(uuid,text,text,text,jsonb,jsonb,numeric) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_exchange_workflow(uuid,text,numeric,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.respond_to_exchange_offer(uuid,boolean,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_exchange_request(uuid,text,text,text,jsonb,jsonb,numeric) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.update_exchange_workflow(uuid,text,numeric,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_exchange_offer(uuid,boolean,integer) TO authenticated;

-- Only a verified account can claim guest requests matching its confirmed email.
CREATE OR REPLACE FUNCTION public.claim_my_exchange_requests()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_email text; v_count integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to view your exchanges' USING ERRCODE='42501'; END IF;
 SELECT lower(trim(email)) INTO v_email FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL;
 IF nullif(v_email,'') IS NULL THEN RETURN 0; END IF;
 UPDATE public.exchange_requests SET user_id=auth.uid(),updated_at=now()
 WHERE user_id IS NULL AND lower(trim(customer_email))=v_email;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 RETURN v_count;
END; $$;
REVOKE ALL ON FUNCTION public.claim_my_exchange_requests() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_my_exchange_requests() TO authenticated;
DROP POLICY IF EXISTS operator_read_exchange ON public.exchange_requests;
CREATE POLICY operator_read_exchange ON public.exchange_requests FOR SELECT TO authenticated USING(
 public.has_platform_permission('leads','view') OR EXISTS(SELECT 1 FROM public.stores s WHERE s.id=store_id AND (s.owner_id=auth.uid() OR s.owner_user_id=auth.uid())) OR
 EXISTS(SELECT 1 FROM public.store_admins sa WHERE sa.store_id=exchange_requests.store_id AND sa.user_id=auth.uid() AND sa.status='active' AND 'leads'=ANY(sa.permissions)));
