CREATE TABLE IF NOT EXISTS public.payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('esewa', 'khalti', 'fonepay', 'bank', 'cod')),
  provider_transaction_id text,
  amount decimal(10,2) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
  raw_response jsonb DEFAULT '{}',
  verified_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS notes text;
CREATE TABLE IF NOT EXISTS public.store_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  gross_amount numeric(12,2) NOT NULL CHECK (gross_amount >= 0),
  commission_percent numeric(5,2) NOT NULL CHECK (commission_percent >= 0),
  commission_amount numeric(12,2) NOT NULL CHECK (commission_amount >= 0),
  store_earning numeric(12,2) NOT NULL CHECK (store_earning >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','calculated','paid','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, store_id)
);
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customer_payment_history ON public.payments;
CREATE POLICY customer_payment_history ON public.payments FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.orders o WHERE o.id=order_id AND o.user_id=auth.uid()));
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments,public.store_commissions TO service_role;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS session_payload jsonb, ADD COLUMN IF NOT EXISTS session_claim_token uuid, ADD COLUMN IF NOT EXISTS session_claimed_at timestamptz, ADD COLUMN IF NOT EXISTS provider_mode text;
-- Server-authoritative inventory and strict quantity validation.
CREATE OR REPLACE FUNCTION public.create_order_commissions(p_order_id uuid) RETURNS void
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v_store record; v_commission numeric;
BEGIN
  FOR v_store IN SELECT store_id,sum(total_price) AS gross FROM public.order_items
    WHERE order_id=p_order_id AND store_id IS NOT NULL GROUP BY store_id LOOP
    IF v_store.gross<=0 THEN RAISE EXCEPTION 'Invalid commission base'; END IF;
    v_commission:=public.calculate_store_commission(v_store.store_id,v_store.gross);
    IF v_commission IS NULL OR v_commission<0 OR v_commission>v_store.gross THEN RAISE EXCEPTION 'Invalid commission rate'; END IF;
    INSERT INTO public.store_commissions(order_id,store_id,gross_amount,commission_percent,commission_amount,store_earning)
    VALUES(p_order_id,v_store.store_id,v_store.gross,v_commission/v_store.gross*100,v_commission,v_store.gross-v_commission)
    ON CONFLICT(order_id,store_id) DO NOTHING;
  END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.create_order_commissions(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_commissions(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.settle_verified_order_payment(
  p_order_id uuid,p_provider text,p_transaction_id text,p_amount numeric,p_response jsonb DEFAULT '{}'::jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_order public.orders%ROWTYPE; v_payment public.payments%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id=p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF p_amount IS NULL OR p_amount<=0 OR p_amount<>v_order.total_amount OR v_order.payment_method IS DISTINCT FROM p_provider THEN
    RAISE EXCEPTION 'Payment does not match the order';
  END IF;
  SELECT * INTO v_payment FROM public.payments WHERE order_id=p_order_id AND provider=p_provider
    AND provider_transaction_id=p_transaction_id AND status IN ('pending','completed') ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND OR v_payment.amount<>p_amount THEN RAISE EXCEPTION 'Matching payment attempt not found'; END IF;
  IF v_order.payment_status='paid' AND v_payment.status='completed' THEN RETURN jsonb_build_object('success',true,'replayed',true); END IF;
  IF v_order.payment_status IS DISTINCT FROM 'pending' OR v_payment.status<>'pending'
    OR v_order.order_status IN ('cancelled','refunded','failed') OR v_order.inventory_released_at IS NOT NULL THEN
    RAISE EXCEPTION 'Order cannot be settled in its current state';
  END IF;
  UPDATE public.payments SET status='completed',verified_at=now(),raw_response=p_response WHERE id=v_payment.id;
  UPDATE public.orders SET payment_status='paid',order_status='paid',updated_at=now() WHERE id=p_order_id;
  PERFORM public.create_order_commissions(p_order_id);
  PERFORM public.create_order_payouts(p_order_id);
  RETURN jsonb_build_object('success',true,'replayed',false);
END; $$;
REVOKE ALL ON FUNCTION public.settle_verified_order_payment(uuid,text,text,numeric,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_verified_order_payment(uuid,text,text,numeric,jsonb) TO service_role;
REVOKE INSERT,UPDATE,DELETE ON public.payments FROM anon,authenticated;

CREATE OR REPLACE FUNCTION public.guard_store_fulfillment_transition() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v_order public.orders%ROWTYPE;
BEGIN
  IF NEW.order_id IS DISTINCT FROM OLD.order_id OR NEW.store_id IS DISTINCT FROM OLD.store_id THEN
    RAISE EXCEPTION 'Fulfillment ownership cannot be changed' USING ERRCODE='42501';
  END IF;
  IF NEW.status IS NULL OR NEW.status NOT IN ('pending','confirmed','packed','shipped','delivered','cancelled') THEN RAISE EXCEPTION 'Invalid fulfillment status'; END IF;
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  SELECT * INTO v_order FROM public.orders WHERE id=OLD.order_id;
  IF NEW.status<>'cancelled' AND (v_order.order_status IN ('cancelled','refunded','failed') OR
    (v_order.payment_method<>'cod' AND v_order.payment_status<>'paid')) THEN RAISE EXCEPTION 'Order is not ready for fulfillment'; END IF;
  IF NOT ((OLD.status='pending' AND NEW.status IN ('confirmed','cancelled')) OR
    (OLD.status IN ('confirmed','processing') AND NEW.status IN ('packed','cancelled')) OR
    (OLD.status='packed' AND NEW.status IN ('shipped','cancelled')) OR
    (OLD.status='shipped' AND NEW.status='delivered')) THEN RAISE EXCEPTION 'Invalid fulfillment transition'; END IF;
  NEW.updated_at:=now();
  IF NEW.status='confirmed' THEN NEW.confirmed_at:=now();
  ELSIF NEW.status='packed' THEN NEW.packed_at:=now();
  ELSIF NEW.status='shipped' THEN NEW.shipped_at:=now();
  ELSIF NEW.status='delivered' THEN NEW.delivered_at:=now(); END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_store_fulfillment_transition ON public.store_order_fulfillments;
CREATE TRIGGER guard_store_fulfillment_transition BEFORE UPDATE ON public.store_order_fulfillments
FOR EACH ROW EXECUTE FUNCTION public.guard_store_fulfillment_transition();
CREATE OR REPLACE FUNCTION public.create_order_atomic_v2(
  p_payment_method text,
  p_shipping_address jsonb,
  p_contact_info jsonb,
  p_items jsonb,
  p_notes text DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_existing public.orders%ROWTYPE;
  v_item jsonb;
  v_source text;
  v_product_id uuid;
  v_store_product_id uuid;
  v_catalog_product_id uuid;
  v_store_id uuid;
  v_name text;
  v_sku text;
  v_quantity integer;
  v_available integer;
  v_unit_price numeric(12,2);
  v_total numeric(12,2) := 0;
  v_status text;
  v_phone text := regexp_replace(coalesce(p_contact_info->>'phone', ''), '[\s-]', '', 'g');
  v_email text := lower(trim(coalesce(p_contact_info->>'email', '')));
  v_key text := nullif(trim(p_idempotency_key), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF p_payment_method IS NULL OR p_payment_method NOT IN ('cod', 'esewa', 'khalti') THEN
    RAISE EXCEPTION 'invalid_payment_method' USING ERRCODE = '22023';
  END IF;
  IF v_key IS NULL OR length(v_key) < 16 OR length(v_key) > 100 THEN
    RAISE EXCEPTION 'invalid_idempotency_key' USING ERRCODE = '22023';
  END IF;
  IF NOT public.is_valid_nepal_phone(v_phone) THEN
    RAISE EXCEPTION 'invalid_checkout_phone' USING ERRCODE = '22023';
  END IF;
  IF v_email <> '' AND NOT public.is_valid_email(v_email) THEN
    RAISE EXCEPTION 'invalid_checkout_email' USING ERRCODE = '22023';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'invalid_checkout_items' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_existing
  FROM public.orders
  WHERE user_id = v_user_id AND checkout_idempotency_key = v_key;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'id', v_existing.id,
      'total_amount', v_existing.total_amount,
      'payment_method', v_existing.payment_method,
      'status', v_existing.order_status,
      'created_at', v_existing.created_at,
      'idempotent_replay', true
    );
  END IF;

  IF NOT public.check_rate_limit('checkout', v_user_id::text, 10, 3600) THEN
    RAISE EXCEPTION 'checkout_rate_limit_exceeded' USING ERRCODE = 'P0001';
  END IF;

  CREATE TEMP TABLE checkout_lines (
    product_id uuid,
    store_product_id uuid,
    catalog_product_id uuid,
    store_id uuid,
    source_type text NOT NULL,
    product_name text NOT NULL,
    product_sku text,
    quantity integer NOT NULL,
    unit_price numeric(12,2) NOT NULL,
    total_price numeric(12,2) NOT NULL
  ) ON COMMIT DROP;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_source := coalesce(nullif(v_item->>'source_type', ''), 'product');
    IF coalesce(v_item->>'quantity','') !~ '^[0-9]{1,2}$' OR (v_item->>'quantity')::integer NOT BETWEEN 1 AND 10 THEN
      RAISE EXCEPTION 'quantity_must_be_between_1_and_10' USING ERRCODE='22023';
    END IF;
    v_quantity := (v_item->>'quantity')::integer;
    v_product_id := NULL;
    v_store_product_id := NULL;
    v_catalog_product_id := NULL;
    v_store_id := NULL;
    v_name := NULL;
    v_sku := NULL;
    v_unit_price := NULL;

    IF v_source = 'store_product' THEN
      v_store_product_id := coalesce(
        nullif(v_item->>'store_product_id', '')::uuid,
        nullif(v_item->>'product_id', '')::uuid
      );
      SELECT sp.store_id, sp.title, NULL::text,
             coalesce(sp.discount_price, sp.price_sale, sp.price),
             coalesce(sp.stock_quantity, sp.stock, 0)
      INTO v_store_id, v_name, v_sku, v_unit_price, v_available
      FROM public.store_products sp
      WHERE sp.id = v_store_product_id AND sp.status = 'active'
        AND EXISTS(SELECT 1 FROM public.stores s WHERE s.id=sp.store_id AND s.status='active' AND s.public_status='published')
      FOR UPDATE;
      IF NOT FOUND OR v_store_id IS NULL OR v_unit_price IS NULL OR v_unit_price <= 0 OR v_available < v_quantity THEN
        RAISE EXCEPTION 'store_product_unavailable' USING ERRCODE = 'P0001';
      END IF;
      UPDATE public.store_products
      SET stock_quantity = v_available - v_quantity,
          stock = v_available - v_quantity,
          updated_at = now()
      WHERE id = v_store_product_id;
    ELSIF v_source = 'catalog_product' THEN
      RAISE EXCEPTION 'catalog_reference_requires_store_inventory' USING ERRCODE='22023';
    ELSIF v_source = 'product' THEN
      v_product_id := nullif(v_item->>'product_id', '')::uuid;
      SELECT p.store_id, p.name,
             coalesce(p.price_value::numeric, nullif(regexp_replace(coalesce(p.price, ''), '[^0-9.]', '', 'g'), '')::numeric)
      INTO v_store_id, v_name, v_unit_price
      FROM public.products p
      WHERE p.id = v_product_id AND p.in_stock = true
        AND EXISTS(SELECT 1 FROM public.stores s WHERE s.id=p.store_id AND s.status='active' AND s.public_status='published');
      IF NOT FOUND OR v_store_id IS NULL OR v_unit_price IS NULL OR v_unit_price <= 0 THEN
        RAISE EXCEPTION 'product_unavailable' USING ERRCODE = 'P0001';
      END IF;
    ELSE
      RAISE EXCEPTION 'invalid_product_source' USING ERRCODE = '22023';
    END IF;

    INSERT INTO checkout_lines VALUES (
      v_product_id, v_store_product_id, v_catalog_product_id, v_store_id,
      v_source, v_name, v_sku, v_quantity, v_unit_price,
      round(v_unit_price * v_quantity, 2)
    );
    v_total := v_total + round(v_unit_price * v_quantity, 2);
  END LOOP;

  IF EXISTS(SELECT 1 FROM checkout_lines GROUP BY coalesce(store_product_id,product_id) HAVING sum(quantity)>10) THEN RAISE EXCEPTION 'Maximum 10 units per product'; END IF;
  v_status := CASE WHEN p_payment_method = 'cod' THEN 'confirmed' ELSE 'pending_payment' END;
  INSERT INTO public.orders (
    user_id, total_amount, payment_method, payment_status, order_status,
    shipping_address, contact_info, notes, checkout_idempotency_key
  ) VALUES (
    v_user_id, v_total, p_payment_method, 'pending', v_status,
    p_shipping_address,
    jsonb_build_object(
      'name', public.sanitize_plain_text(p_contact_info->>'name', 120),
      'phone', v_phone,
      'email', nullif(v_email, '')
    ),
    public.sanitize_plain_text(p_notes, 1000),
    v_key
  ) RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (
    order_id, product_id, store_product_id, catalog_product_id, store_id,
    source_type, product_name, product_sku, quantity, price, unit_price, total_price
  )
  SELECT v_order_id, product_id, store_product_id, catalog_product_id, store_id,
         source_type, product_name, product_sku, quantity, unit_price, unit_price, total_price
  FROM checkout_lines;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'total_amount', v_total,
    'payment_method', p_payment_method,
    'status', v_status,
    'created_at', now(),
    'idempotent_replay', false
  );
EXCEPTION
  WHEN unique_violation THEN
    SELECT * INTO v_existing
    FROM public.orders
    WHERE user_id = v_user_id AND checkout_idempotency_key = v_key;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'id', v_existing.id,
        'total_amount', v_existing.total_amount,
        'payment_method', v_existing.payment_method,
        'status', v_existing.order_status,
        'created_at', v_existing.created_at,
        'idempotent_replay', true
      );
    END IF;
    RAISE;
END;
$$;

REVOKE ALL ON FUNCTION public.create_order_atomic_v2(text, jsonb, jsonb, jsonb, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_order_atomic_v2(text, jsonb, jsonb, jsonb, text, text)
  TO authenticated;

COMMENT ON FUNCTION public.create_order_atomic_v2(text, jsonb, jsonb, jsonb, text, text) IS
  'Creates an authenticated order, line items, fulfillment rows, and store inventory reservations in one transaction using authoritative database prices.';

-- A row is reserved under the order lock before contacting a gateway. Retries
-- reuse a prepared session; they never cancel a potentially paid reference.
CREATE OR REPLACE FUNCTION public.claim_order_payment_session(p_order_id uuid,p_user_id uuid,p_provider text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_order public.orders%ROWTYPE; v_payment public.payments%ROWTYPE; v_claim uuid:=gen_random_uuid();
BEGIN
 SELECT * INTO v_order FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR v_order.user_id IS DISTINCT FROM p_user_id THEN RAISE EXCEPTION 'Order not found'; END IF;
 IF p_provider IS NULL OR p_provider NOT IN ('esewa','khalti') OR v_order.payment_method IS DISTINCT FROM p_provider
   OR v_order.payment_status IS DISTINCT FROM 'pending' OR v_order.order_status IN ('cancelled','refunded','failed')
   OR v_order.inventory_released_at IS NOT NULL THEN RAISE EXCEPTION 'Order cannot start a payment'; END IF;
 SELECT * INTO v_payment FROM public.payments WHERE order_id=p_order_id AND status IN ('pending','processing') ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
 IF FOUND THEN
   IF v_payment.provider IS DISTINCT FROM p_provider OR v_payment.amount IS DISTINCT FROM v_order.total_amount THEN RAISE EXCEPTION 'Existing payment requires review'; END IF;
   IF v_payment.session_payload IS NOT NULL THEN RETURN jsonb_build_object('payment_id',v_payment.id,'session',v_payment.session_payload); END IF;
   IF v_payment.session_claimed_at>now()-interval '2 minutes' THEN RAISE EXCEPTION 'Payment session is being prepared. Please retry shortly.'; END IF;
   -- eSewa signs a form locally; its original UUID can safely be regenerated.
   -- A Khalti network timeout needs reconciliation before creating another pidx.
   IF p_provider='khalti' THEN RAISE EXCEPTION 'Payment initialization needs review. Contact support with your order reference.'; END IF;
   UPDATE public.payments SET session_claim_token=v_claim,session_claimed_at=now() WHERE id=v_payment.id;
 ELSE
   INSERT INTO public.payments(order_id,provider,amount,status,provider_transaction_id,session_claim_token,session_claimed_at)
   VALUES(p_order_id,p_provider,v_order.total_amount,'pending',gen_random_uuid()::text,v_claim,now()) RETURNING * INTO v_payment;
 END IF;
 RETURN jsonb_build_object('payment_id',v_payment.id,'reference',v_payment.provider_transaction_id,'amount',v_payment.amount,'claim_token',v_claim);
END; $$;
CREATE OR REPLACE FUNCTION public.complete_order_payment_session(p_payment_id uuid,p_claim_token uuid,p_transaction_id text,p_session jsonb,p_provider_mode text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_payment public.payments%ROWTYPE;
BEGIN
 SELECT * INTO v_payment FROM public.payments WHERE id=p_payment_id FOR UPDATE;
 IF NOT FOUND OR v_payment.status<>'pending' OR v_payment.session_claim_token IS DISTINCT FROM p_claim_token OR p_claim_token IS NULL THEN RAISE EXCEPTION 'Payment session changed. Retry from your order.'; END IF;
 IF v_payment.session_payload IS NOT NULL THEN RETURN v_payment.session_payload; END IF;
 IF nullif(trim(p_transaction_id),'') IS NULL OR p_provider_mode IS NULL OR p_provider_mode NOT IN ('sandbox','production')
   OR jsonb_typeof(p_session) IS DISTINCT FROM 'object' OR p_session->>'success' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Invalid payment session'; END IF;
 IF v_payment.provider='esewa' AND v_payment.provider_transaction_id IS DISTINCT FROM p_transaction_id THEN RAISE EXCEPTION 'Payment reference changed'; END IF;
 UPDATE public.payments SET provider_transaction_id=p_transaction_id,session_payload=p_session,provider_mode=p_provider_mode WHERE id=p_payment_id;
 RETURN p_session;
END; $$;
REVOKE ALL ON FUNCTION public.claim_order_payment_session(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_order_payment_session(uuid,uuid,text,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_order_payment_session(uuid,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_order_payment_session(uuid,uuid,text,jsonb,text) TO service_role;

-- One explicit store fulfillment is changed per request; stale panels must reload.
CREATE OR REPLACE FUNCTION public.transition_store_order_fulfillment(p_fulfillment_id uuid,p_expected_status text,p_status text,p_tracking_reference text DEFAULT NULL)
RETURNS public.store_order_fulfillments LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.store_order_fulfillments%ROWTYPE;
BEGIN
 SELECT * INTO v_row FROM public.store_order_fulfillments WHERE id=p_fulfillment_id FOR UPDATE;
 IF NOT FOUND OR auth.uid() IS NULL OR NOT(public.has_platform_permission('orders','edit') OR public.is_repair_store_admin(v_row.store_id)) THEN RAISE EXCEPTION 'Fulfillment access denied' USING ERRCODE='42501'; END IF;
 IF v_row.status IS DISTINCT FROM p_expected_status THEN RAISE EXCEPTION 'Fulfillment changed. Refresh before updating.'; END IF;
 IF p_status='cancelled' THEN RAISE EXCEPTION 'Request order cancellation through platform support before dispatch'; END IF;
 UPDATE public.store_order_fulfillments SET status=p_status,tracking_reference=coalesce(nullif(left(trim(p_tracking_reference),120),''),tracking_reference)
 WHERE id=v_row.id RETURNING * INTO v_row;
 IF NOT EXISTS(SELECT 1 FROM public.store_order_fulfillments WHERE order_id=v_row.order_id AND status<>'delivered') THEN
   UPDATE public.orders SET order_status='delivered',updated_at=now() WHERE id=v_row.order_id;
 END IF;
 PERFORM public.log_privileged_action('FULFILLMENT_'||upper(p_status),'orders','store_order_fulfillments',v_row.id,v_row.store_id,NULL,to_jsonb(v_row));
 RETURN v_row;
END; $$;
CREATE OR REPLACE FUNCTION public.transition_order_status(p_order_id uuid,p_expected_status text,p_status text)
RETURNS public.orders LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_order public.orders%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_platform_permission('orders','edit') THEN RAISE EXCEPTION 'Order permission required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_order FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR v_order.order_status IS DISTINCT FROM p_expected_status THEN RAISE EXCEPTION 'Order changed. Refresh before updating.'; END IF;
 IF p_status='cancelled' THEN
   IF v_order.payment_status='paid' OR v_order.order_status IN ('shipped','delivered','completed','cancelled','refunded') OR EXISTS(
     SELECT 1 FROM public.store_order_fulfillments WHERE order_id=p_order_id AND status IN ('shipped','delivered')) OR EXISTS(
     SELECT 1 FROM public.payments WHERE order_id=p_order_id AND status IN ('pending','processing','completed')) THEN
     RAISE EXCEPTION 'Payment or dispatch reconciliation is required before cancellation'; END IF;
 ELSIF NOT ((v_order.order_status='paid' AND p_status='confirmed') OR (v_order.order_status='delivered' AND p_status='completed' AND v_order.payment_status='paid')) THEN
   RAISE EXCEPTION 'Update each store fulfillment to advance dispatch';
 END IF;
 UPDATE public.orders SET order_status=p_status,updated_at=now() WHERE id=p_order_id RETURNING * INTO v_order;
 PERFORM public.log_privileged_action('ORDER_'||upper(p_status),'orders','orders',p_order_id,NULL,NULL,to_jsonb(v_order));
 RETURN v_order;
END; $$;
REVOKE INSERT,UPDATE,DELETE ON public.orders,public.order_items,public.store_order_fulfillments,public.store_commissions FROM anon,authenticated;
REVOKE ALL ON FUNCTION public.transition_store_order_fulfillment(uuid,text,text,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.transition_order_status(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.transition_store_order_fulfillment(uuid,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_order_status(uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_cod_collection(p_order_id uuid,p_reference text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_order public.orders%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_platform_permission('payments','approve') THEN RAISE EXCEPTION 'Payment approval required' USING ERRCODE='42501'; END IF;
 IF nullif(trim(p_reference),'') IS NULL THEN RAISE EXCEPTION 'Cash collection receipt is required'; END IF;
 SELECT * INTO v_order FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR v_order.payment_method IS DISTINCT FROM 'cod' OR v_order.order_status IS DISTINCT FROM 'delivered'
 OR v_order.payment_status IS DISTINCT FROM 'pending' OR v_order.inventory_released_at IS NOT NULL THEN RAISE EXCEPTION 'Only delivered cash orders can record collection'; END IF;
 INSERT INTO public.payments(order_id,provider,amount,status,provider_transaction_id,verified_at)
 VALUES(p_order_id,'cod',v_order.total_amount,'completed',left(trim(p_reference),120),now());
 UPDATE public.orders SET payment_status='paid',updated_at=now() WHERE id=p_order_id;
 PERFORM public.create_order_commissions(p_order_id);
 PERFORM public.create_order_payouts(p_order_id);
 PERFORM public.log_privileged_action('COD_COLLECTED','payments','orders',p_order_id,NULL,NULL,jsonb_build_object('amount',v_order.total_amount,'reference',left(trim(p_reference),120)));
END; $$;
REVOKE ALL ON FUNCTION public.record_cod_collection(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_cod_collection(uuid,text) TO authenticated;
