-- Migration: Return Requests System
-- Adds tables and functions for customer return/refund requests

-- Return requests table
CREATE TABLE IF NOT EXISTS public.return_requests (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  refund_method text NOT NULL DEFAULT 'original' CHECK (refund_method IN ('original', 'store_credit', 'bank_transfer')),
  notes text,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected', 'received', 'refunded', 'cancelled')),
  admin_notes text,
  processed_by uuid REFERENCES auth.users(id),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Return request items table
CREATE TABLE IF NOT EXISTS public.return_request_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  return_request_id uuid NOT NULL REFERENCES public.return_requests(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  received_quantity integer DEFAULT 0 CHECK (received_quantity >= 0),
  condition text CHECK (condition IN ('new', 'like_new', 'used', 'damaged')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_return_requests_order_id ON public.return_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_user_id ON public.return_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_status ON public.return_requests(status);
CREATE INDEX IF NOT EXISTS idx_return_request_items_return_request_id ON public.return_request_items(return_request_id);
CREATE INDEX IF NOT EXISTS idx_return_request_items_order_item_id ON public.return_request_items(order_item_id);

-- RLS Policies
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_request_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_own_return_requests ON public.return_requests;
CREATE POLICY user_own_return_requests ON public.return_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS user_create_return_requests ON public.return_requests;
CREATE POLICY user_create_return_requests ON public.return_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS user_own_return_items ON public.return_request_items;
CREATE POLICY user_own_return_items ON public.return_request_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.return_requests rr
      WHERE rr.id = return_request_id AND rr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS admin_return_requests ON public.return_requests;
CREATE POLICY admin_return_requests ON public.return_requests
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role IN ('suadmin', 'staffadmin')
    )
  );

DROP POLICY IF EXISTS admin_return_items ON public.return_request_items;
CREATE POLICY admin_return_items ON public.return_request_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role IN ('suadmin', 'staffadmin')
    )
  );

DROP TRIGGER IF EXISTS update_return_requests_updated_at ON public.return_requests;
CREATE TRIGGER update_return_requests_updated_at
  BEFORE UPDATE ON public.return_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

GRANT SELECT, INSERT ON public.return_requests TO authenticated;
GRANT SELECT, INSERT ON public.return_request_items TO authenticated;
GRANT ALL ON public.return_requests, public.return_request_items TO service_role;

-- Function to process return request (admin only)
CREATE OR REPLACE FUNCTION public.process_return_request(
  p_return_request_id uuid,
  p_action text,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_return public.return_requests%ROWTYPE;
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = v_user_id AND role IN ('suadmin', 'staffadmin')
  ) THEN
    RAISE EXCEPTION 'admin_required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_return
  FROM public.return_requests
  WHERE id = p_return_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Return request not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_return.status <> 'requested' THEN
    RAISE EXCEPTION 'Return request already processed' USING ERRCODE = 'P0001';
  END IF;

  IF p_action = 'approve' THEN
    UPDATE public.return_requests
    SET status = 'approved',
        admin_notes = p_admin_notes,
        processed_by = v_user_id,
        processed_at = now(),
        updated_at = now()
    WHERE id = p_return_request_id;

    UPDATE public.orders
    SET order_status = 'return_approved'
    WHERE id = v_return.order_id;

  ELSIF p_action = 'reject' THEN
    UPDATE public.return_requests
    SET status = 'rejected',
        admin_notes = p_admin_notes,
        processed_by = v_user_id,
        processed_at = now(),
        updated_at = now()
    WHERE id = p_return_request_id;

    UPDATE public.orders
    SET order_status = 'delivered'
    WHERE id = v_return.order_id;

  ELSE
    RAISE EXCEPTION 'Invalid action' USING ERRCODE = '22023';
  END IF;

  PERFORM public.log_privileged_action(
    'RETURN_' || upper(p_action),
    'orders',
    'return_requests',
    p_return_request_id,
    NULL,
    v_return.user_id,
    jsonb_build_object('action', p_action, 'notes', p_admin_notes)
  );

  RETURN jsonb_build_object('success', true, 'status', p_action);
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_return_request(uuid, text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.process_return_request(uuid, text, text) FROM anon;

-- Function to receive return items
CREATE OR REPLACE FUNCTION public.receive_return_items(
  p_return_request_id uuid,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_return public.return_requests%ROWTYPE;
  v_user_id uuid := auth.uid();
  v_item jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;

  SELECT rr.* INTO v_return
  FROM public.return_requests rr
  JOIN public.orders o ON o.id = rr.order_id
  JOIN public.order_items oi ON oi.order_id = o.id
  JOIN public.store_products sp ON sp.id = oi.store_product_id
  WHERE rr.id = p_return_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Return request not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_return.status <> 'approved' THEN
    RAISE EXCEPTION 'Return must be approved first' USING ERRCODE = 'P0001';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.store_admins sa
    WHERE sa.user_id = v_user_id
      AND sa.status = 'active'
      AND sa.store_id = (
        SELECT sp.store_id FROM public.store_products sp
        JOIN public.order_items oi ON oi.store_product_id = sp.id
        WHERE oi.id = (
          SELECT order_item_id FROM public.return_request_items
          WHERE return_request_id = p_return_request_id
          LIMIT 1
        )
      )
  ) THEN
    RAISE EXCEPTION 'Store admin access required' USING ERRCODE = '42501';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    UPDATE public.return_request_items
    SET received_quantity = (v_item ->> 'received_quantity')::int,
        condition = v_item ->> 'condition',
        updated_at = now()
    WHERE id = (v_item ->> 'return_item_id')::uuid
      AND return_request_id = p_return_request_id;

    IF (v_item ->> 'condition') IN ('new', 'like_new') THEN
      UPDATE public.store_products sp
      SET stock_quantity = sp.stock_quantity + (v_item ->> 'received_quantity')::int,
          stock = sp.stock + (v_item ->> 'received_quantity')::int,
          updated_at = now()
      FROM public.return_request_items rri
      JOIN public.order_items oi ON oi.store_product_id = sp.id
      WHERE rri.id = (v_item ->> 'return_item_id')::uuid
        AND oi.store_product_id = sp.id;
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM public.return_request_items
    WHERE return_request_id = p_return_request_id
      AND received_quantity < quantity
  ) THEN
    UPDATE public.return_requests
    SET status = 'received',
        updated_at = now()
    WHERE id = p_return_request_id;

    UPDATE public.orders
    SET order_status = 'returned'
    WHERE id = v_return.order_id;
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.receive_return_items(uuid, jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.receive_return_items(uuid, jsonb) FROM anon;

-- Function to process refund
CREATE OR REPLACE FUNCTION public.process_return_refund(
  p_return_request_id uuid,
  p_refund_amount numeric,
  p_refund_method text DEFAULT 'original',
  p_reference text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_return public.return_requests%ROWTYPE;
  v_user_id uuid := auth.uid();
  v_order public.orders%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = v_user_id AND role IN ('suadmin', 'staffadmin')
  ) THEN
    RAISE EXCEPTION 'admin_required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_return
  FROM public.return_requests
  WHERE id = p_return_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Return request not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_return.status <> 'received' THEN
    RAISE EXCEPTION 'Return must be received first' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = v_return.order_id;

  INSERT INTO public.payments (
    order_id, provider, amount, status,
    provider_transaction_id, provider_mode, verified_at
  ) VALUES (
    v_order.id, 'refund', p_refund_amount, 'completed',
    p_reference || '-' || gen_random_uuid()::text, 'production', now()
  );

  UPDATE public.return_requests
  SET status = 'refunded', updated_at = now()
  WHERE id = p_return_request_id;

  UPDATE public.orders
  SET order_status = 'refunded', payment_status = 'refunded', updated_at = now()
  WHERE id = v_return.order_id;

  PERFORM public.log_privileged_action(
    'REFUND_PROCESSED', 'orders', 'return_requests',
    p_return_request_id, NULL, v_return.user_id,
    jsonb_build_object('amount', p_refund_amount, 'method', p_refund_method, 'reference', p_reference)
  );

  RETURN jsonb_build_object('success', true, 'refund_amount', p_refund_amount);
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_return_refund(uuid, numeric, text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.process_return_refund(uuid, numeric, text, text) FROM anon;
