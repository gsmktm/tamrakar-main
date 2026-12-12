-- A successful sell request means the intake and customer history were persisted together.
-- A retry key is private, bound to the exact payload and authenticated caller (or guest).
CREATE TABLE public.sell_lead_receipts (
  submission_key uuid PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  lead_id uuid NOT NULL REFERENCES public.sell_phone_leads(id) ON DELETE CASCADE,
  request_payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sell_lead_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sell_lead_receipts FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.submit_sell_phone_lead(p_submission_key uuid,p_details jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE
  v_receipt public.sell_lead_receipts%ROWTYPE;
  v_id uuid;
  v_store_id uuid;
  v_name text:=btrim(p_details->>'customer_name');
  v_phone text:=btrim(p_details->>'customer_phone');
  v_email text:=lower(btrim(p_details->>'customer_email'));
  v_brand text:=btrim(p_details->>'brand');
  v_model text:=btrim(p_details->>'model');
  v_age integer;
  v_estimate numeric;
BEGIN
  IF p_submission_key IS NULL OR jsonb_typeof(p_details) IS DISTINCT FROM 'object' OR octet_length(p_details::text)>16384 THEN
    RAISE EXCEPTION 'Valid submission details and retry key are required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_submission_key::text,0));
  SELECT * INTO v_receipt FROM public.sell_lead_receipts WHERE submission_key=p_submission_key;
  IF FOUND THEN
    IF v_receipt.user_id IS DISTINCT FROM auth.uid() OR v_receipt.request_payload IS DISTINCT FROM p_details THEN
      RAISE EXCEPTION 'This submission key belongs to different request details' USING ERRCODE='22023'; END IF;
    RETURN v_receipt.lead_id;
  END IF;
  IF coalesce(length(v_name),0) NOT BETWEEN 2 AND 120 OR NOT coalesce(public.is_valid_nepal_phone(v_phone),false)
    OR NOT coalesce(public.is_valid_email(v_email),false) OR length(v_email)>254
    OR coalesce(length(v_brand),0) NOT BETWEEN 1 AND 80 OR coalesce(length(v_model),0) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'Valid contact and device details are required'; END IF;
  IF coalesce(p_details->>'condition','') NOT IN ('new','like_new','used','fair') THEN RAISE EXCEPTION 'Invalid device condition'; END IF;
  IF jsonb_typeof(p_details->'age_months') IS DISTINCT FROM 'number' OR jsonb_typeof(p_details->'quoted_value') IS DISTINCT FROM 'number' THEN
    RAISE EXCEPTION 'Age and estimate must be numbers'; END IF;
  IF (p_details->>'age_months')::numeric NOT BETWEEN 0 AND 360 OR trunc((p_details->>'age_months')::numeric)<>(p_details->>'age_months')::numeric
    OR (p_details->>'quoted_value')::numeric NOT BETWEEN 0 AND 10000000 THEN RAISE EXCEPTION 'Invalid age or estimate'; END IF;
  v_age:=(p_details->>'age_months')::integer; v_estimate:=(p_details->>'quoted_value')::numeric;
  IF jsonb_typeof(p_details->'defects') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Defects must be a list'; END IF;
  IF jsonb_array_length(p_details->'defects')>20 OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_details->'defects') value WHERE jsonb_typeof(value)<>'string' OR length(value#>>'{}')>80) THEN
    RAISE EXCEPTION 'Invalid defect list'; END IF;
  IF p_details ? 'inspection_details' AND jsonb_typeof(p_details->'inspection_details') NOT IN ('object','null') THEN RAISE EXCEPTION 'Invalid inspection details'; END IF;
  IF nullif(p_details->>'imei','') IS NOT NULL AND (p_details->>'imei')!~'^[0-9]{15}$' THEN RAISE EXCEPTION 'Invalid IMEI'; END IF;
  v_store_id:=nullif(p_details->>'assigned_store_id','')::uuid;
  IF v_store_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.stores s CROSS JOIN LATERAL public.store_os_package_for_store(s.id) p
    WHERE s.id=v_store_id AND s.status='active' AND s.public_status='published' AND p.slug IN ('silver','gold','diamond')) THEN
    RAISE EXCEPTION 'This store is not accepting sell requests'; END IF;
  IF NOT public.check_rate_limit('sell_phone_lead',coalesce(auth.uid()::text,v_phone),5,3600) THEN RAISE EXCEPTION 'Too many requests. Please try later.'; END IF;
  INSERT INTO public.sell_phone_leads(user_id,assigned_store_id,brand,model,storage,condition,defects,age_months,quoted_value,
    customer_name,customer_phone,customer_email,imei,source,inspection_details,submission_key,status)
  VALUES(auth.uid(),v_store_id,v_brand,v_model,left(p_details->>'storage',40),p_details->>'condition',p_details->'defects',v_age,v_estimate,
    v_name,v_phone,v_email,nullif(p_details->>'imei',''),left(coalesce(p_details->>'source','website'),60),p_details->'inspection_details',p_submission_key::text,'new')
  RETURNING id INTO v_id;
  INSERT INTO public.leads_quotes(user_id,name,phone,email,device_brand,device_model,condition,quote_amount,assigned_store,status,notes)
  VALUES(auth.uid(),v_name,v_phone,v_email,v_brand,v_model,p_details->>'condition',v_estimate,v_store_id,'new',
    (p_details || jsonb_build_object('sell_lead_id',v_id,'submission_key',p_submission_key,'estimate_only',true))::text);
  INSERT INTO public.sell_lead_receipts(submission_key,user_id,lead_id,request_payload) VALUES(p_submission_key,auth.uid(),v_id,p_details);
  RETURN v_id;
END; $$;
REVOKE ALL ON FUNCTION public.submit_sell_phone_lead(uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_sell_phone_lead(uuid,jsonb) TO anon,authenticated;
REVOKE INSERT ON public.sell_phone_leads FROM anon,authenticated;
