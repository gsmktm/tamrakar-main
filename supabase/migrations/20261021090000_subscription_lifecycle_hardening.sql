-- Keep the current paid period intact while a renewal awaits verification.
-- Prices, authorization and activation remain in one database transaction.
-- Preserve historical package identities while moving the active relationship to the canonical catalog.
ALTER TABLE public.store_subscriptions ADD COLUMN IF NOT EXISTS legacy_package_id uuid;
ALTER TABLE public.store_subscriptions ALTER COLUMN start_date DROP NOT NULL, ALTER COLUMN end_date DROP NOT NULL;
UPDATE public.store_subscriptions SET legacy_package_id=package_id WHERE legacy_package_id IS NULL;
ALTER TABLE public.store_subscriptions DROP CONSTRAINT IF EXISTS store_subscriptions_package_id_fkey;
UPDATE public.store_subscriptions s SET package_id=p.id FROM public.packages old
JOIN public.store_packages p ON lower(p.slug)=lower(old.slug)
WHERE s.package_id=old.id AND NOT EXISTS(SELECT 1 FROM public.store_packages current WHERE current.id=s.package_id);
ALTER TABLE public.store_subscriptions ADD CONSTRAINT store_subscriptions_package_id_fkey
  FOREIGN KEY(package_id) REFERENCES public.store_packages(id);
CREATE OR REPLACE FUNCTION public.request_store_subscription_payment(
  p_store_id uuid, p_package_slug text, p_billing_cycle text DEFAULT 'monthly',
  p_payment_method text DEFAULT 'esewa', p_transaction_reference text DEFAULT NULL
) RETURNS public.subscription_payments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_package public.store_packages%ROWTYPE;
  v_subscription public.store_subscriptions%ROWTYPE;
  v_payment public.subscription_payments%ROWTYPE;
  v_amount numeric;
  v_reference text := nullif(trim(p_transaction_reference), '');
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.stores s WHERE s.id = p_store_id AND (
      s.owner_id = auth.uid() OR s.owner_user_id = auth.uid() OR
      EXISTS (SELECT 1 FROM public.store_admins sa WHERE sa.store_id=s.id AND sa.user_id=auth.uid() AND sa.status='active' AND 'settings'=ANY(sa.permissions)))
  ) THEN RAISE EXCEPTION 'Not authorized for this store' USING ERRCODE='42501'; END IF;
  IF p_billing_cycle IS NULL OR p_billing_cycle NOT IN ('monthly','yearly') THEN RAISE EXCEPTION 'Invalid billing cycle'; END IF;
  IF p_payment_method IS NULL OR p_payment_method NOT IN ('esewa','bank_transfer','cash') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  IF p_payment_method <> 'cash' AND v_reference IS NULL THEN RAISE EXCEPTION 'Transaction reference is required'; END IF;
  IF length(v_reference) > 120 THEN RAISE EXCEPTION 'Transaction reference is too long'; END IF;
  PERFORM 1 FROM public.stores WHERE id=p_store_id FOR UPDATE;
  SELECT * INTO v_package FROM public.store_packages WHERE slug=p_package_slug AND is_active IS DISTINCT FROM false;
  IF NOT FOUND OR v_package.slug='free' THEN RAISE EXCEPTION 'Paid package not available'; END IF;
  v_amount := CASE WHEN p_billing_cycle='yearly' THEN v_package.yearly_price ELSE v_package.price END;
  IF v_amount IS NULL OR v_amount <= 0 THEN RAISE EXCEPTION 'Package price is not configured'; END IF;
  IF v_reference IS NOT NULL THEN
    SELECT * INTO v_payment FROM public.subscription_payments WHERE provider=p_payment_method AND provider_transaction_id=v_reference;
    IF FOUND THEN
      IF v_payment.store_id=p_store_id AND v_payment.package_id=v_package.id AND v_payment.billing_cycle=p_billing_cycle
        AND v_payment.status IN ('pending','completed') THEN RETURN v_payment; END IF;
      RAISE EXCEPTION 'This payment reference has already been used';
    END IF;
  END IF;
  -- Serialize per store, including cash payments without a provider reference.
  SELECT * INTO v_payment FROM public.subscription_payments
    WHERE store_id=p_store_id AND status='pending' ORDER BY created_at LIMIT 1;
  IF FOUND THEN
    IF v_payment.package_id=v_package.id AND v_payment.billing_cycle=p_billing_cycle
      AND v_payment.payment_method=p_payment_method
      AND v_payment.provider_transaction_id IS NOT DISTINCT FROM v_reference THEN RETURN v_payment; END IF;
    RAISE EXCEPTION 'A payment for this store is already awaiting verification';
  END IF;
  SELECT * INTO v_subscription FROM public.store_subscriptions WHERE store_id=p_store_id FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.store_subscriptions(store_id,package_id,status,is_enabled,billing_cycle,auto_renew)
    VALUES(p_store_id,v_package.id,'pending',false,p_billing_cycle,false) RETURNING * INTO v_subscription;
  END IF;
  -- The requested plan belongs to the invoice; do not replace the effective subscription yet.
  INSERT INTO public.subscription_payments(subscription_id,store_id,package_id,amount,status,payment_method,
    provider,provider_transaction_id,billing_cycle,invoice_no,metadata)
  VALUES(v_subscription.id,p_store_id,v_package.id,v_amount,'pending',p_payment_method,p_payment_method,v_reference,
    p_billing_cycle,'TC-'||to_char(now(),'YYYYMMDD')||'-'||upper(substr(gen_random_uuid()::text,1,8)),
    jsonb_build_object('requested_by',auth.uid(),'quoted_amount',v_amount)) RETURNING * INTO v_payment;
  RETURN v_payment;
END; $$;

CREATE OR REPLACE FUNCTION public.verify_store_subscription_payment(p_payment_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE
  v_payment public.subscription_payments%ROWTYPE;
  v_subscription public.store_subscriptions%ROWTYPE;
  v_package public.store_packages%ROWTYPE;
  v_store_id uuid;
  v_end timestamptz;
  v_start timestamptz := now();
  v_days integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_platform_permission('subscriptions','approve') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;
  SELECT store_id INTO v_store_id FROM public.subscription_payments WHERE id=p_payment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
  PERFORM 1 FROM public.stores WHERE id=v_store_id FOR UPDATE;
  SELECT * INTO v_payment FROM public.subscription_payments WHERE id=p_payment_id FOR UPDATE;
  IF v_payment.status='completed' THEN RETURN v_payment.store_id; END IF;
  IF v_payment.status<>'pending' THEN RAISE EXCEPTION 'Only pending payments can be verified'; END IF;
  IF v_payment.amount IS NULL OR v_payment.amount<=0 OR v_payment.billing_cycle NOT IN ('monthly','yearly') THEN
    RAISE EXCEPTION 'Invalid subscription invoice';
  END IF;
  IF v_payment.payment_method NOT IN ('esewa','bank_transfer','cash') OR v_payment.payment_method IS NULL
    OR (v_payment.payment_method<>'cash' AND nullif(trim(v_payment.provider_transaction_id),'') IS NULL) THEN
    RAISE EXCEPTION 'Payment evidence is incomplete';
  END IF;
  SELECT * INTO v_package FROM public.store_packages WHERE id=v_payment.package_id AND is_active IS DISTINCT FROM false;
  IF NOT FOUND OR v_package.slug='free' THEN RAISE EXCEPTION 'Paid package not available'; END IF;
  SELECT * INTO v_subscription FROM public.store_subscriptions WHERE id=v_payment.subscription_id AND store_id=v_payment.store_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Subscription not found'; END IF;
  v_days := CASE WHEN v_payment.billing_cycle='yearly' THEN 365 ELSE 30 END;
  IF v_subscription.package_id=v_payment.package_id AND v_subscription.status='active'
    AND v_subscription.is_enabled AND v_subscription.end_date>now() THEN
    v_end := v_subscription.end_date + make_interval(days=>v_days);
    v_start := coalesce(v_subscription.start_date,now());
  ELSE v_end := now()+make_interval(days=>v_days); END IF;
  UPDATE public.store_subscriptions SET package_id=v_payment.package_id,status='active',is_enabled=true,
    start_date=v_start,end_date=v_end,billing_cycle=v_payment.billing_cycle,updated_at=now() WHERE id=v_subscription.id;
  UPDATE public.stores SET package_id=v_payment.package_id,package_slug=v_package.slug,subscription_status='active',
    subscription_start_date=v_start,subscription_end_date=v_end,updated_at=now() WHERE id=v_payment.store_id;
  UPDATE public.subscription_payments SET status='completed',paid_at=now(),verified_at=now(),verified_by=auth.uid(),updated_at=now() WHERE id=p_payment_id;
  -- Publish approved onboarding drafts only; never republish a suspended store.
  UPDATE public.stores s SET public_status='published' WHERE s.id=v_payment.store_id AND s.public_status='draft'
    AND EXISTS(SELECT 1 FROM public.store_applications a WHERE a.linked_store_id=s.id AND a.status='approved');
  INSERT INTO public.audit_logs(actor_id,actor_role,action,module,target_id,new_data)
  VALUES(auth.uid(),'admin','subscription.payment_verified','subscriptions',v_payment.store_id,
    jsonb_build_object('payment_id',p_payment_id,'amount',v_payment.amount,'end_date',v_end));
  RETURN v_payment.store_id;
END; $$;

CREATE OR REPLACE FUNCTION public.reject_store_subscription_payment(p_payment_id uuid,p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_payment public.subscription_payments%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_platform_permission('subscriptions','approve') THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  IF nullif(trim(p_reason),'') IS NULL THEN RAISE EXCEPTION 'A rejection reason is required'; END IF;
  SELECT * INTO v_payment FROM public.subscription_payments WHERE id=p_payment_id FOR UPDATE;
  IF NOT FOUND OR v_payment.status<>'pending' THEN RAISE EXCEPTION 'Only pending payments can be rejected'; END IF;
  UPDATE public.subscription_payments SET status='failed',updated_at=now(),metadata=coalesce(metadata,'{}'::jsonb)||
    jsonb_build_object('rejection_reason',left(trim(p_reason),1000),'reviewed_by',auth.uid()) WHERE id=p_payment_id;
  INSERT INTO public.audit_logs(actor_id,actor_role,action,module,target_id,new_data)
  VALUES(auth.uid(),'admin','subscription.payment_rejected','subscriptions',v_payment.store_id,
    jsonb_build_object('payment_id',p_payment_id,'reason',left(trim(p_reason),1000)));
END; $$;

CREATE OR REPLACE FUNCTION public.authorize_store_package_transition()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_platform_permission('subscriptions','approve') THEN
    IF TG_OP='INSERT' THEN
      IF coalesce(NEW.package_slug,'free')<>'free' OR
        EXISTS(SELECT 1 FROM public.store_packages WHERE id=NEW.package_id AND slug<>'free') THEN
        RAISE EXCEPTION 'Paid store packages require verified administrator activation' USING ERRCODE='42501';
      END IF;
    ELSIF NEW.package_id IS DISTINCT FROM OLD.package_id OR NEW.package_slug IS DISTINCT FROM OLD.package_slug
      OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
      OR NEW.subscription_start_date IS DISTINCT FROM OLD.subscription_start_date
      OR NEW.subscription_end_date IS DISTINCT FROM OLD.subscription_end_date THEN
      RAISE EXCEPTION 'Subscription changes require verified administrator activation' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS authorize_store_package_transition ON public.stores;
CREATE TRIGGER authorize_store_package_transition BEFORE INSERT OR UPDATE OF package_id,package_slug,
  subscription_status,subscription_start_date,subscription_end_date ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.authorize_store_package_transition();

CREATE OR REPLACE FUNCTION public.store_os_package_for_store(input_store_id uuid)
RETURNS public.store_packages LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT p.* FROM public.stores s
  JOIN public.store_packages p ON p.slug=CASE
    WHEN s.subscription_status='active' AND (s.subscription_end_date IS NULL OR s.subscription_end_date>now())
      AND NOT EXISTS(SELECT 1 FROM public.store_subscriptions sub WHERE sub.store_id=s.id AND
        (sub.is_enabled=false OR sub.status<>'active' OR sub.end_date<=now()))
    THEN coalesce((SELECT sp.slug FROM public.store_packages sp WHERE sp.id=s.package_id AND sp.is_active),'free') ELSE 'free' END
  WHERE s.id=input_store_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_store_package(p_store_id uuid)
RETURNS public.store_packages LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT * FROM public.store_os_package_for_store(p_store_id);
$$;

-- Application review is a single idempotent transaction. A verified account is
-- required before ownership is provisioned; store name alone is never identity.
CREATE OR REPLACE FUNCTION public.approve_store_application(p_application_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE
  v_app public.store_applications%ROWTYPE;
  v_package public.store_packages%ROWTYPE;
  v_free_id uuid;
  v_store public.stores%ROWTYPE;
  v_owner_id uuid;
  v_slug text;
  v_conflicts integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_platform_permission('stores','approve') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_app FROM public.store_applications WHERE id=p_application_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF v_app.status='approved' THEN
    IF v_app.linked_store_id IS NULL THEN RAISE EXCEPTION 'Approved application has no linked store; contact support'; END IF;
    RETURN v_app.linked_store_id;
  END IF;
  IF v_app.status NOT IN ('pending','needs_info') THEN RAISE EXCEPTION 'Application cannot be approved from its current state'; END IF;
  SELECT * INTO v_package FROM public.store_packages
    WHERE slug=coalesce(nullif(v_app.requested_package_slug,''),'free') AND is_active IS DISTINCT FROM false;
  IF NOT FOUND THEN RAISE EXCEPTION 'Requested package is not available'; END IF;
  IF v_app.billing_cycle IS NULL OR v_app.billing_cycle NOT IN ('monthly','yearly') THEN RAISE EXCEPTION 'Invalid billing cycle'; END IF;
  SELECT id INTO v_free_id FROM public.store_packages WHERE slug='free';
  IF v_free_id IS NULL THEN RAISE EXCEPTION 'Free package is not configured'; END IF;
  SELECT au.id INTO v_owner_id FROM auth.users au
    WHERE lower(trim(au.email))=lower(trim(v_app.email)) AND au.email_confirmed_at IS NOT NULL
      AND (v_app.user_id IS NULL OR au.id=v_app.user_id)
    ORDER BY au.created_at LIMIT 1;
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'The applicant must create and verify an account using the application email before approval';
  END IF;
  -- A lock on the identity prevents concurrent applications creating duplicate stores.
  PERFORM pg_advisory_xact_lock(hashtextextended(lower(trim(v_app.email)),0));
  IF v_app.linked_store_id IS NOT NULL THEN
    SELECT * INTO v_store FROM public.stores WHERE id=v_app.linked_store_id FOR UPDATE;
    IF NOT FOUND OR lower(trim(coalesce(v_store.email,'')))<>lower(trim(v_app.email))
      OR lower(trim(v_store.name))<>lower(trim(v_app.store_name)) THEN
      RAISE EXCEPTION 'Linked store identity does not match the application';
    END IF;
  ELSE
    SELECT count(*) INTO v_conflicts FROM public.stores s
      WHERE lower(trim(coalesce(s.email,'')))=lower(trim(v_app.email)) OR lower(trim(s.name))=lower(trim(v_app.store_name));
    IF v_conflicts>1 THEN RAISE EXCEPTION 'Multiple matching stores require manual ownership review'; END IF;
    SELECT * INTO v_store FROM public.stores s
      WHERE lower(trim(coalesce(s.email,'')))=lower(trim(v_app.email)) AND lower(trim(s.name))=lower(trim(v_app.store_name))
      FOR UPDATE;
    IF v_conflicts>0 AND v_store.id IS NULL THEN RAISE EXCEPTION 'Store name or email already exists; resolve ownership before approval'; END IF;
  END IF;
  IF v_store.id IS NULL THEN
    v_slug := trim(both '-' from regexp_replace(lower(v_app.store_name),'[^a-z0-9]+','-','g'));
    INSERT INTO public.stores(name,slug,owner_id,owner_user_id,phone,email,location,shop_no,description,logo_url,
      is_verified,status,public_status,package_id,package_slug,subscription_status,subscription_start_date,subscription_end_date)
    VALUES(v_app.store_name,coalesce(nullif(v_slug,''),'store')||'-'||substr(gen_random_uuid()::text,1,8),v_owner_id,v_owner_id,
      v_app.phone,v_app.email,v_app.location,v_app.shop_number,coalesce(v_app.message,v_app.description),v_app.logo_url,
      true,'active',CASE WHEN v_package.slug='free' THEN 'published' ELSE 'draft' END,v_free_id,'free',
      CASE WHEN v_package.slug='free' THEN 'active' ELSE 'pending_payment' END,
      CASE WHEN v_package.slug='free' THEN now() ELSE NULL END,NULL) RETURNING * INTO v_store;
  ELSE
    IF (v_store.owner_id IS NOT NULL AND v_store.owner_id<>v_owner_id)
      OR (v_store.owner_user_id IS NOT NULL AND v_store.owner_user_id<>v_owner_id) THEN
      RAISE EXCEPTION 'The store belongs to another account; resolve ownership before approval';
    END IF;
    IF v_store.owner_id IS NULL OR v_store.owner_user_id IS NULL THEN
      IF NOT public.has_platform_permission('stores','edit') THEN
        RAISE EXCEPTION 'Claiming an unowned store requires store editing permission' USING ERRCODE='42501';
      END IF;
      UPDATE public.stores SET owner_id=v_owner_id,owner_user_id=v_owner_id,updated_at=now() WHERE id=v_store.id;
    END IF;
  END IF;
  -- Existing subscriptions and remaining paid time are preserved on re-application.
  INSERT INTO public.store_subscriptions(store_id,package_id,status,is_enabled,start_date,end_date,billing_cycle,auto_renew)
  VALUES(v_store.id,CASE WHEN v_store.subscription_status='active' THEN coalesce(v_store.package_id,v_free_id) ELSE v_package.id END,
    CASE WHEN v_store.subscription_status='active' THEN 'active' ELSE 'pending' END,
    v_store.subscription_status='active',v_store.subscription_start_date,v_store.subscription_end_date,v_app.billing_cycle,false)
  ON CONFLICT(store_id) DO NOTHING;
  UPDATE public.store_applications SET status='approved',requested_package_id=v_package.id,linked_store_id=v_store.id,
    reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now() WHERE id=p_application_id;
  INSERT INTO public.user_roles(user_id,role) VALUES(v_owner_id,'storeadmin') ON CONFLICT DO NOTHING;
  INSERT INTO public.store_admins(store_id,user_id,role,status,permissions)
    VALUES(v_store.id,v_owner_id,'admin','active',ARRAY['products','orders','leads','settings','branding','staff','payouts']) ON CONFLICT(store_id,user_id) DO NOTHING;
  INSERT INTO public.audit_logs(actor_id,actor_role,action,module,target_id,new_data)
    VALUES(auth.uid(),'admin','store_application.approved','stores',v_store.id,
      jsonb_build_object('application_id',p_application_id,'package',v_package.slug,'owner_id',v_owner_id,'billing_cycle',v_app.billing_cycle));
  RETURN v_store.id;
END; $$;

CREATE OR REPLACE FUNCTION public.review_store_application(p_application_id uuid,p_status text,
  p_review_notes text DEFAULT NULL,p_package_slug text DEFAULT 'free',p_billing_cycle text DEFAULT 'monthly')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_app public.store_applications%ROWTYPE; v_package public.store_packages%ROWTYPE; v_store_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_platform_permission('stores','approve') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('approved','rejected','needs_info') THEN RAISE EXCEPTION 'Invalid review status'; END IF;
  IF p_status IN ('rejected','needs_info') AND nullif(trim(p_review_notes),'') IS NULL THEN RAISE EXCEPTION 'Review notes are required'; END IF;
  SELECT * INTO v_app FROM public.store_applications WHERE id=p_application_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF v_app.status IN ('approved','rejected') THEN
    IF v_app.status<>p_status THEN RAISE EXCEPTION 'A completed decision cannot be changed'; END IF;
    RETURN jsonb_build_object('application_id',v_app.id,'status',v_app.status,'store_id',v_app.linked_store_id,'unchanged',true);
  END IF;
  IF p_status='approved' THEN
    IF p_billing_cycle IS NULL OR p_billing_cycle NOT IN ('monthly','yearly') THEN RAISE EXCEPTION 'Invalid billing cycle'; END IF;
    SELECT * INTO v_package FROM public.store_packages WHERE slug=p_package_slug AND is_active IS DISTINCT FROM false;
    IF NOT FOUND THEN RAISE EXCEPTION 'Selected package not available'; END IF;
    UPDATE public.store_applications SET requested_package_slug=v_package.slug,requested_package_id=v_package.id,
      billing_cycle=p_billing_cycle,review_notes=nullif(left(trim(p_review_notes),3000),'') WHERE id=p_application_id;
    v_store_id := public.approve_store_application(p_application_id);
  ELSE
    UPDATE public.store_applications SET status=p_status,review_notes=left(trim(p_review_notes),3000),reviewed_by=auth.uid(),
      reviewed_at=now(),updated_at=now() WHERE id=p_application_id;
    INSERT INTO public.audit_logs(actor_id,actor_role,action,module,target_id,new_data)
      VALUES(auth.uid(),'admin','store_application.'||p_status,'stores',p_application_id,
        jsonb_build_object('review_notes',left(trim(p_review_notes),3000)));
  END IF;
  RETURN jsonb_build_object('application_id',p_application_id,'status',p_status,'store_id',v_store_id,
    'payment_required',coalesce(v_package.slug<>'free',false),'owner_linked',v_store_id IS NOT NULL);
END; $$;

CREATE OR REPLACE FUNCTION public.expire_store_subscriptions()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_store public.stores%ROWTYPE; v_count integer:=0;
BEGIN
  IF coalesce(auth.role(),'')<>'service_role' AND NOT (auth.uid() IS NOT NULL AND public.is_super_admin()) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
  END IF;
  FOR v_store IN SELECT * FROM public.stores WHERE subscription_status='active' AND subscription_end_date<=now() FOR UPDATE SKIP LOCKED LOOP
    UPDATE public.stores SET subscription_status='expired',updated_at=now() WHERE id=v_store.id;
    UPDATE public.store_subscriptions SET status='expired',is_enabled=false,updated_at=now() WHERE store_id=v_store.id AND end_date<=now();
    INSERT INTO public.audit_logs(actor_id,actor_role,action,module,target_id,new_data)
      VALUES(auth.uid(),coalesce(auth.role(),'system'),'subscription.expired','subscriptions',v_store.id,
        jsonb_build_object('end_date',v_store.subscription_end_date));
    v_count:=v_count+1;
  END LOOP;
  RETURN v_count;
END; $$;

-- Old permissive INSERT policies must not let browser clients forge a completed invoice.
REVOKE INSERT,UPDATE,DELETE ON public.subscription_payments,public.store_subscriptions FROM anon,authenticated;
REVOKE ALL ON FUNCTION public.request_store_subscription_payment(uuid,text,text,text,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.verify_store_subscription_payment(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.reject_store_subscription_payment(uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.authorize_store_package_transition() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_store_subscription_payment(uuid,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_store_subscription_payment(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_store_subscription_payment(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION public.approve_store_application(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.review_store_application(uuid,text,text,text,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.expire_store_subscriptions() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.approve_store_application(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_store_application(uuid,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expire_store_subscriptions() TO authenticated,service_role;
