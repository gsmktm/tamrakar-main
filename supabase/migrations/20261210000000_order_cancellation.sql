-- Migration: Order Cancellation Support
-- Adds RPC function for atomic order cancellation with inventory restoration

CREATE OR REPLACE FUNCTION public.cancel_order(
  p_order_id uuid,
  p_reason text DEFAULT 'Customer requested cancellation'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_user_id uuid := auth.uid();
  v_reason text := p_reason;
BEGIN
  -- Verify authentication
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;

  -- Lock and fetch the order
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0001';
  END IF;

  -- Verify ownership
  IF v_order.user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Order access denied' USING ERRCODE = '42501';
  END IF;

  -- Check if order can be cancelled
  IF v_order.order_status IN ('shipped', 'delivered', 'completed', 'cancelled', 'refunded', 'failed') THEN
    RAISE EXCEPTION 'Order cannot be cancelled in current status: %' USING ERRCODE = 'P0001', v_order.order_status;
  END IF;

  -- For paid non-COD orders, require admin intervention
  IF v_order.payment_status = 'paid' AND v_order.payment_method <> 'cod' THEN
    RAISE EXCEPTION 'Paid orders require support assistance for cancellation and refund. Please contact support.' USING ERRCODE = 'P0001';
  END IF;

  -- Restore inventory for store_products
  UPDATE public.store_products sp
  SET stock_quantity = sp.stock_quantity + oi.quantity,
      stock = sp.stock + oi.quantity,
      updated_at = now()
  FROM public.order_items oi
  WHERE oi.order_id = p_order_id
    AND oi.store_product_id = sp.id
    AND oi.source_type = 'store_product';

  -- For regular products, we don't auto-restore as they're platform inventory
  -- (but could be extended if needed)

  -- Update order status to cancelled
  UPDATE public.orders
  SET order_status = 'cancelled',
      payment_status = CASE
        WHEN payment_method = 'cod' THEN 'pending'
        ELSE 'refunded'
      END,
      notes = COALESCE(notes, '') || CASE
        WHEN COALESCE(notes, '') = '' THEN ''
        ELSE ' | '
      END || 'Cancelled: ' || v_reason || ' at ' || now()::text,
      updated_at = now()
  WHERE id = p_order_id;

  -- Update store_order_fulfillments if they exist
  UPDATE public.store_order_fulfillments
  SET status = 'cancelled',
      updated_at = now()
  WHERE order_id = p_order_id
    AND status NOT IN ('delivered', 'cancelled');

  -- If there was a payment record for COD, mark it as cancelled
  IF v_order.payment_method = 'cod' THEN
    UPDATE public.payments
    SET status = 'cancelled'
    WHERE order_id = p_order_id
      AND provider = 'cod'
      AND status IN ('pending', 'processing');
  END IF;

  -- Log the cancellation
  PERFORM public.log_privileged_action(
    'ORDER_CANCELLED',
    'orders',
    'orders',
    p_order_id,
    NULL,
    NULL,
    jsonb_build_object('reason', v_reason, 'previous_status', v_order.order_status)
  );

  RETURN jsonb_build_object('success', true, 'order_id', p_order_id, 'status', 'cancelled');

EXCEPTION
  WHEN unique_violation THEN
    RAISE;
  WHEN sqlstate '42501' THEN
    RAISE;
  WHEN sqlstate 'P0001' THEN
    RAISE;
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Cancellation failed: %' USING ERRCODE = 'P0001', SQLERRM;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid, text) TO authenticated;
REVOKE ALL ON FUNCTION public.cancel_order(uuid, text) FROM anon;

COMMENT ON FUNCTION public.cancel_order(uuid, text) IS
'Atomically cancels an order, restores store inventory, updates fulfilments, and logs the action. Only the order owner can call this.';