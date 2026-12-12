BEGIN;
ALTER TABLE public.emi_plans ADD COLUMN IF NOT EXISTS min_price numeric NOT NULL DEFAULT 0;
ALTER TABLE public.emi_plans ADD COLUMN IF NOT EXISTS max_price numeric;
ALTER TABLE public.emi_plans ADD COLUMN IF NOT EXISTS down_payment_pct numeric NOT NULL DEFAULT 0;
ALTER TABLE public.emi_plans ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.emi_plans ADD COLUMN IF NOT EXISTS terms_verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.emi_plans ADD CONSTRAINT emi_terms_valid CHECK (duration_months BETWEEN 1 AND 120 AND interest_rate BETWEEN 0 AND 100 AND processing_fee>=0 AND min_price>=0 AND (max_price IS NULL OR max_price>=min_price) AND down_payment_pct>=0 AND down_payment_pct<100) NOT VALID;
ALTER TABLE public.emi_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage emi plans" ON public.emi_plans;
DROP POLICY IF EXISTS "auth_write_emi_plans" ON public.emi_plans;
DROP POLICY IF EXISTS "Public read active emi plans" ON public.emi_plans;
DROP POLICY IF EXISTS "public_read_emi_plans" ON public.emi_plans;
GRANT INSERT,UPDATE,DELETE ON public.emi_plans TO authenticated;
GRANT SELECT ON public.emi_plans TO anon,authenticated;
CREATE POLICY emi_active_read ON public.emi_plans FOR SELECT TO anon,authenticated USING(status='active' AND terms_verified);
CREATE POLICY emi_anon_verified ON public.emi_plans AS RESTRICTIVE FOR SELECT TO anon USING(status='active' AND terms_verified);
CREATE POLICY emi_public_verified ON public.emi_plans AS RESTRICTIVE FOR SELECT TO authenticated USING ((status='active' AND terms_verified) OR public.has_platform_permission('products','view'));
CREATE POLICY emi_admin_read ON public.emi_plans FOR SELECT TO authenticated USING(public.has_platform_permission('products','view'));
CREATE POLICY emi_admin_create ON public.emi_plans FOR INSERT TO authenticated WITH CHECK(public.has_platform_permission('products','create'));
CREATE POLICY emi_admin_edit ON public.emi_plans FOR UPDATE TO authenticated USING(public.has_platform_permission('products','edit')) WITH CHECK(public.has_platform_permission('products','edit'));
CREATE POLICY emi_admin_delete ON public.emi_plans FOR DELETE TO authenticated USING(public.has_platform_permission('products','delete'));
CREATE POLICY emi_create_guard ON public.emi_plans AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK(public.has_platform_permission('products','create'));
CREATE POLICY emi_edit_guard ON public.emi_plans AS RESTRICTIVE FOR UPDATE TO authenticated USING(public.has_platform_permission('products','edit')) WITH CHECK(public.has_platform_permission('products','edit'));
CREATE POLICY emi_delete_guard ON public.emi_plans AS RESTRICTIVE FOR DELETE TO authenticated USING(public.has_platform_permission('products','delete'));
CREATE TABLE public.emi_applications (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES auth.users(id),
 plan_id uuid NOT NULL REFERENCES public.emi_plans(id),
 customer_name text NOT NULL,
 phone text NOT NULL,
 device_name text NOT NULL,
 price numeric NOT NULL,
 down_payment numeric NOT NULL,
 monthly_estimate numeric NOT NULL,
 total_estimate numeric NOT NULL,
 plan_snapshot jsonb NOT NULL,
 consent_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'new' CHECK(status IN('new','contacted','closed')),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.emi_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY emi_application_read ON public.emi_applications FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_platform_permission('leads','view'));
CREATE POLICY emi_application_update ON public.emi_applications FOR UPDATE TO authenticated USING(public.has_platform_permission('leads','edit')) WITH CHECK(public.has_platform_permission('leads','edit'));
REVOKE ALL ON public.emi_applications FROM anon,authenticated;
GRANT SELECT ON public.emi_applications TO authenticated;
GRANT UPDATE(status) ON public.emi_applications TO authenticated;
REVOKE INSERT,DELETE ON public.emi_applications FROM anon,authenticated;
CREATE OR REPLACE FUNCTION public.submit_emi_application(p_id uuid,p_plan_id uuid,p_name text,p_phone text,p_device text,p_price numeric,p_down_payment numeric,p_consent boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_plan public.emi_plans; v_existing public.emi_applications; v_principal numeric; v_rate numeric; v_monthly numeric;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to submit an EMI inquiry'; END IF;
 IF p_id IS NULL OR p_consent IS DISTINCT FROM true OR p_name IS NULL OR length(trim(p_name)) NOT BETWEEN 2 AND 100 OR p_phone IS NULL OR p_phone !~ '^(\+?977)?9[78][0-9]{8}$' OR p_device IS NULL OR length(trim(p_device)) NOT BETWEEN 2 AND 150 THEN RAISE EXCEPTION 'Valid contact details and consent are required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 SELECT * INTO v_existing FROM public.emi_applications WHERE id=p_id;
 IF FOUND THEN
  IF v_existing.user_id=auth.uid() AND v_existing.plan_id=p_plan_id AND v_existing.customer_name=trim(p_name) AND v_existing.phone=p_phone AND v_existing.device_name=trim(p_device) AND v_existing.price=p_price AND v_existing.down_payment=p_down_payment THEN RETURN p_id; END IF;
  RAISE EXCEPTION 'Submission reference already used';
 END IF;
 SELECT * INTO v_plan FROM public.emi_plans WHERE id=p_plan_id AND status='active' AND terms_verified FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'This financing plan is no longer available'; END IF;
 IF p_price IS NULL OR p_down_payment IS NULL OR p_price<=0 OR p_price>10000000 OR p_price<v_plan.min_price OR p_price>v_plan.max_price OR p_down_payment<0 OR p_down_payment>=p_price OR p_down_payment<p_price*v_plan.down_payment_pct/100 THEN RAISE EXCEPTION 'Price or down payment is outside the plan limits'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('emi:'||auth.uid()::text,0));
 IF (SELECT count(*) FROM public.emi_applications WHERE user_id=auth.uid() AND created_at>now()-interval '1 hour')>=5 THEN RAISE EXCEPTION 'Please wait before submitting another inquiry'; END IF;
 v_principal:=p_price-p_down_payment; v_rate:=coalesce(v_plan.interest_rate,0)/1200;
 v_monthly:=CASE WHEN v_rate=0 THEN v_principal/v_plan.duration_months ELSE v_principal*v_rate/(1-power(1+v_rate,-v_plan.duration_months)) END;
 INSERT INTO public.emi_applications(id,user_id,plan_id,customer_name,phone,device_name,price,down_payment,monthly_estimate,total_estimate,plan_snapshot)
 VALUES(p_id,auth.uid(),p_plan_id,trim(p_name),p_phone,trim(p_device),p_price,p_down_payment,round(v_monthly,2),round(p_down_payment+v_monthly*v_plan.duration_months+coalesce(v_plan.processing_fee,0),2),to_jsonb(v_plan));
 RETURN p_id;
END $$;
REVOKE ALL ON FUNCTION public.submit_emi_application(uuid,uuid,text,text,text,numeric,numeric,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_emi_application(uuid,uuid,text,text,text,numeric,numeric,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
