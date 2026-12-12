-- Customer quote approval for repairs.
ALTER TABLE public.repair_requests ADD COLUMN IF NOT EXISTS internal_notes text, ADD COLUMN IF NOT EXISTS urgency text DEFAULT 'normal';
CREATE OR REPLACE FUNCTION public.assign_repair_to_store(p_repair_id uuid,p_store_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_repair public.repair_requests%ROWTYPE;
BEGIN
 IF NOT public.has_platform_permission('repair_requests','assign') THEN RAISE EXCEPTION 'Assignment permission required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_repair FROM public.repair_requests WHERE id=p_repair_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Repair not found'; END IF;
 IF v_repair.status IN ('completed','cancelled') THEN RAISE EXCEPTION 'Closed repairs cannot be reassigned'; END IF;
 IF p_store_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.stores s
   CROSS JOIN LATERAL public.store_os_package_for_store(s.id) p
   WHERE s.id=p_store_id AND s.status='active' AND s.public_status='published' AND p.repair_enabled) THEN
   RAISE EXCEPTION 'Store is not eligible for repairs'; END IF;
 UPDATE public.repair_requests SET assigned_store_id=p_store_id,
   status=CASE WHEN p_store_id IS NOT NULL AND status='new' THEN 'assigned'
               WHEN p_store_id IS NULL AND status='assigned' THEN 'new' ELSE status END,updated_at=now() WHERE id=p_repair_id;
 PERFORM public.log_privileged_action('ASSIGN_REPAIR','repair_requests','repair_requests',p_repair_id,p_store_id,
   jsonb_build_object('assigned_store_id',v_repair.assigned_store_id),jsonb_build_object('assigned_store_id',p_store_id));
END; $$;
REVOKE ALL ON FUNCTION public.assign_repair_to_store(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.assign_repair_to_store(uuid,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.is_valid_repair_transition(p_from text,p_to text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT p_from=p_to OR CASE p_from
 WHEN 'new' THEN p_to IN ('assigned','inspection','cancelled')
 WHEN 'assigned' THEN p_to IN ('new','inspection','cancelled')
 WHEN 'inspection' THEN p_to IN ('quote_pending','cancelled')
 WHEN 'quote_pending' THEN p_to IN ('quote_approved','inspection','cancelled')
 WHEN 'quote_approved' THEN p_to IN ('inspection','repairing','cancelled')
 WHEN 'repairing' THEN p_to IN ('quality_check','ready','cancelled')
 WHEN 'quality_check' THEN p_to IN ('repairing','ready')
 WHEN 'ready' THEN p_to IN ('completed','repairing') ELSE false END;
$$;

CREATE OR REPLACE FUNCTION public.guard_repair_quote_consent() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF NEW.status='quote_approved' AND OLD.status IS DISTINCT FROM NEW.status AND
    auth.uid() IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Only the customer can approve this repair quote' USING ERRCODE='42501';
  END IF;
  IF NEW.status='quote_pending' AND (NEW.final_cost IS NULL OR NEW.final_cost<0) THEN
    RAISE EXCEPTION 'Set a final quote before requesting customer approval';
  END IF;
  IF OLD.status IN ('quote_approved','repairing','quality_check','ready','completed') AND
    NEW.final_cost IS DISTINCT FROM OLD.final_cost AND NEW.status<>'inspection' THEN
    RAISE EXCEPTION 'Return the repair to inspection before changing an approved quote';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_repair_quote_consent ON public.repair_requests;
CREATE TRIGGER guard_repair_quote_consent BEFORE UPDATE ON public.repair_requests
FOR EACH ROW EXECUTE FUNCTION public.guard_repair_quote_consent();

-- Operators save the quote, assignment and state together; a failed transition rolls everything back.
CREATE OR REPLACE FUNCTION public.update_repair_case(p_repair_id uuid,p_changes jsonb)
RETURNS public.repair_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_repair public.repair_requests%ROWTYPE;
BEGIN
 SELECT * INTO v_repair FROM public.repair_requests WHERE id=p_repair_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'repair_not_found'; END IF;
 IF auth.uid() IS NULL OR NOT (public.has_platform_permission('repair_requests','edit') OR
   (v_repair.assigned_store_id IS NOT NULL AND public.is_repair_store_admin(v_repair.assigned_store_id))) THEN
   RAISE EXCEPTION 'repair_update_forbidden' USING ERRCODE='42501'; END IF;
 IF p_changes ? 'status' AND p_changes->>'status'='quote_approved' THEN
   RAISE EXCEPTION 'Customer approval is required' USING ERRCODE='42501'; END IF;
 IF p_changes ? 'assigned_store_id' AND nullif(p_changes->>'assigned_store_id','')::uuid IS DISTINCT FROM v_repair.assigned_store_id THEN
   PERFORM public.assign_repair_to_store(p_repair_id,nullif(p_changes->>'assigned_store_id','')::uuid);
 END IF;
 IF (p_changes ? 'final_cost' AND (p_changes->>'final_cost')::numeric<0) OR
   (p_changes ? 'estimated_cost' AND (p_changes->>'estimated_cost')::numeric<0) THEN RAISE EXCEPTION 'Repair costs must be nonnegative'; END IF;
 -- Return to inspection first when revising a quote, in this same transaction.
 IF p_changes->>'status'='inspection' AND v_repair.status<>'inspection' THEN
   PERFORM public.transition_repair_status(p_repair_id,'inspection',p_changes->>'internal_notes');
 END IF;
 PERFORM public.update_repair_admin_fields(p_repair_id,
   CASE WHEN p_changes ? 'estimated_cost' THEN (p_changes->>'estimated_cost')::numeric ELSE v_repair.estimated_cost END,
   CASE WHEN p_changes ? 'final_cost' THEN (p_changes->>'final_cost')::numeric ELSE v_repair.final_cost END,
   p_changes->>'internal_notes',p_changes->>'urgency');
 IF p_changes ? 'status' AND p_changes->>'status'<>'inspection' THEN
   PERFORM public.transition_repair_status(p_repair_id,p_changes->>'status',p_changes->>'internal_notes');
 END IF;
 SELECT * INTO v_repair FROM public.repair_requests WHERE id=p_repair_id;
 RETURN v_repair;
END; $$;
REVOKE ALL ON FUNCTION public.update_repair_case(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.update_repair_case(uuid,jsonb) TO authenticated;
-- quote_pending -> quote_approved (or -> cancelled) has so far only been
-- settable by store/platform admins (transition_repair_status). Customers
-- saw "Your repair quote is awaiting approval" with no way to consent.
-- This RPC lets the repair OWNER respond to their own quote:
--   * authenticated customers: must own the row (user_id = auth.uid())
--   * anonymous bookings: must present the exact tracking_id
-- Enforces the same state machine as every other transition and logs a
-- status-history note with the customer's decision.

DROP FUNCTION IF EXISTS public.respond_to_repair_quote(uuid,text,boolean,text);
CREATE OR REPLACE FUNCTION public.respond_to_repair_quote(
  p_repair_id   uuid DEFAULT NULL,
  p_tracking_id text  DEFAULT NULL,
  p_approve     boolean DEFAULT NULL,
  p_note        text  DEFAULT NULL,
  p_expected_amount numeric DEFAULT NULL
)
RETURNS public.repair_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_repair public.repair_requests%ROWTYPE;
  v_to     text;
BEGIN
  IF p_approve IS NULL THEN
    RAISE EXCEPTION 'decision_required' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_repair FROM public.repair_requests WHERE id = p_repair_id FOR UPDATE;

  -- Anonymous bookings can be addressed by tracking id instead.
  IF NOT FOUND AND p_tracking_id IS NOT NULL THEN
    SELECT * INTO v_repair FROM public.repair_requests
    WHERE public_tracking_token = upper(trim(p_tracking_id))
       OR (auth.uid() IS NOT NULL AND user_id=auth.uid() AND upper(tracking_id)=upper(trim(p_tracking_id))) FOR UPDATE;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'repair_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF v_repair.status <> 'quote_pending' THEN
    RAISE EXCEPTION 'quote_not_pending' USING ERRCODE = '22023';
  END IF;

  -- Authorization: authenticated callers must own the repair row.
  IF auth.uid() IS NOT NULL THEN
    IF v_repair.user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'quote_response_forbidden' USING ERRCODE = '42501';
    END IF;
  ELSE
    -- Guest consent requires the high-entropy secret returned at booking.
    IF nullif(trim(p_tracking_id),'') IS NULL OR v_repair.user_id IS NOT NULL
      OR upper(trim(p_tracking_id)) IS DISTINCT FROM v_repair.public_tracking_token THEN
      RAISE EXCEPTION 'quote_response_forbidden' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF p_approve AND (v_repair.final_cost IS NULL OR v_repair.final_cost < 0) THEN
    RAISE EXCEPTION 'confirmed_quote_required' USING ERRCODE='22023';
  END IF;
  IF p_approve AND (p_expected_amount IS NULL OR p_expected_amount IS DISTINCT FROM v_repair.final_cost) THEN
    RAISE EXCEPTION 'quote_changed_refresh_required' USING ERRCODE='22023';
  END IF;

  v_to := CASE WHEN p_approve THEN 'quote_approved' ELSE 'cancelled' END;

  IF NOT public.is_valid_repair_transition(v_repair.status, v_to) THEN
    RAISE EXCEPTION 'invalid_repair_status_transition:%->%', v_repair.status, v_to
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.repair_requests
  SET status = v_to, updated_at = now()
  WHERE id = v_repair.id
  RETURNING * INTO v_repair;

  -- Attach the customer's decision to the status history entry (same pattern
  -- as transition_repair_status).
  UPDATE public.repair_status_history
  SET note = left(
    coalesce(nullif(trim(p_note), '') || ' — ', '') ||
    CASE WHEN p_approve THEN 'Quote approved by customer' ELSE 'Quote declined by customer' END,
    1000)
  WHERE id = (
    SELECT id FROM public.repair_status_history
    WHERE repair_request_id = v_repair.id
    ORDER BY changed_at DESC LIMIT 1
  );

  PERFORM public.log_privileged_action(
    CASE WHEN p_approve THEN 'CUSTOMER_APPROVED_QUOTE' ELSE 'CUSTOMER_DECLINED_QUOTE' END,
    'repair_management', 'repair_requests',
    v_repair.id, v_repair.assigned_store_id, NULL,
    jsonb_build_object('decision', CASE WHEN p_approve THEN 'approved' ELSE 'declined' END,'quoted_amount',v_repair.final_cost)
  );

  RETURN v_repair;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_repair_quote(uuid, text, boolean, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_repair_quote(uuid, text, boolean, text, numeric) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_repair_store_admin(p_store_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT auth.uid() IS NOT NULL AND (EXISTS(SELECT 1 FROM public.stores s WHERE s.id=p_store_id AND (s.owner_id=auth.uid() OR s.owner_user_id=auth.uid()))
 OR EXISTS(SELECT 1 FROM public.store_admins sa WHERE sa.store_id=p_store_id AND sa.user_id=auth.uid() AND sa.status='active' AND 'orders'=ANY(sa.permissions)));
$$;
CREATE OR REPLACE FUNCTION public.transition_repair_status(
  p_repair_id uuid,
  p_to_status text,
  p_note text DEFAULT NULL
)
RETURNS public.repair_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_repair public.repair_requests%ROWTYPE;
BEGIN
  SELECT * INTO v_repair FROM public.repair_requests WHERE id = p_repair_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'repair_not_found' USING ERRCODE = 'P0002'; END IF;
  IF NOT (
    public.has_platform_permission('repair_requests','edit')
    OR (v_repair.assigned_store_id IS NOT NULL AND public.is_repair_store_admin(v_repair.assigned_store_id))
  ) THEN
    RAISE EXCEPTION 'repair_transition_forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_to_status='quote_approved' THEN RAISE EXCEPTION 'Customer consent required' USING ERRCODE='42501'; END IF;
  IF NOT public.is_valid_repair_transition(v_repair.status, p_to_status) THEN
    RAISE EXCEPTION 'invalid_repair_status_transition' USING ERRCODE = '22023';
  END IF;
  UPDATE public.repair_requests SET status = p_to_status, updated_at = now()
  WHERE id = p_repair_id RETURNING * INTO v_repair;
  IF nullif(trim(p_note), '') IS NOT NULL THEN
    UPDATE public.repair_status_history
    SET note = left(trim(p_note), 1000)
    WHERE id = (
      SELECT id FROM public.repair_status_history
      WHERE repair_request_id = p_repair_id
      ORDER BY changed_at DESC LIMIT 1
    );
  END IF;
  RETURN v_repair;
END;
$$;
CREATE OR REPLACE FUNCTION public.update_repair_admin_fields(
  p_repair_id       uuid,
  p_estimated_cost  numeric DEFAULT NULL,
  p_final_cost      numeric DEFAULT NULL,
  p_internal_notes  text    DEFAULT NULL,
  p_urgency         text    DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_repair  public.repair_requests%ROWTYPE;
  v_old     jsonb;
BEGIN
  -- Fetch the repair row
  SELECT * INTO v_repair FROM public.repair_requests WHERE id = p_repair_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'repair_not_found' USING ERRCODE = '02000';
  END IF;

  -- Authorization: suadmin, staffadmin, or store admin for the assigned store
  IF NOT (
    public.has_platform_permission('repair_requests','edit')
    OR (v_repair.assigned_store_id IS NOT NULL AND public.is_repair_store_admin(v_repair.assigned_store_id))
  ) THEN
    RAISE EXCEPTION 'insufficient_role' USING ERRCODE = '42501';
  END IF;

  IF p_estimated_cost<0 OR p_final_cost<0 THEN RAISE EXCEPTION 'Repair costs must be nonnegative'; END IF;
  v_old := row_to_json(v_repair);

  UPDATE public.repair_requests
  SET
    estimated_cost = COALESCE(p_estimated_cost, estimated_cost),
    final_cost     = COALESCE(p_final_cost,     final_cost),
    internal_notes = COALESCE(p_internal_notes, internal_notes),
    urgency        = COALESCE(p_urgency,       urgency),
    updated_at     = now()
  WHERE id = p_repair_id;

  PERFORM public.log_privileged_action(
    'UPDATE_REPAIR_FIELDS', 'repair_management', 'repair_requests',
    p_repair_id, v_repair.assigned_store_id, v_old, to_jsonb(v_repair)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_repair_request(
  p_name text,
  p_phone text,
  p_email text,
  p_device_brand text,
  p_device_model text,
  p_issue_type text,
  p_description text DEFAULT NULL,
  p_assigned_store_id uuid DEFAULT NULL,
  p_images jsonb DEFAULT '[]'::jsonb,
  p_preferred_date date DEFAULT NULL,
  p_guide_id uuid DEFAULT NULL,
  p_device_id uuid DEFAULT NULL,
  p_repair_pricing_id uuid DEFAULT NULL,
  p_part_quality text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_request public.repair_requests%ROWTYPE;
BEGIN
  IF length(trim(COALESCE(p_name, ''))) < 2 OR length(p_name) > 120 THEN
    RAISE EXCEPTION 'A valid customer name is required';
  END IF;
  IF regexp_replace(COALESCE(p_phone, ''), '[^0-9]', '', 'g') !~ '^(977)?9[678][0-9]{8}$' THEN
    RAISE EXCEPTION 'A valid Nepal mobile number is required';
  END IF;
  IF NULLIF(trim(COALESCE(p_email, '')), '') IS NOT NULL
     AND p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'A valid email address is required';
  END IF;

  IF nullif(trim(p_device_model),'') IS NULL OR nullif(trim(p_issue_type),'') IS NULL THEN RAISE EXCEPTION 'Device and issue are required'; END IF;
  IF NOT public.check_rate_limit('repair_booking',coalesce(auth.uid()::text,p_phone),5,3600) THEN RAISE EXCEPTION 'Too many bookings. Please try later.'; END IF;
  IF p_assigned_store_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.stores s CROSS JOIN LATERAL public.store_os_package_for_store(s.id) p
    WHERE s.id=p_assigned_store_id AND s.status='active' AND s.public_status='published' AND p.repair_enabled) THEN RAISE EXCEPTION 'Store is not accepting repairs'; END IF;
  INSERT INTO public.repair_requests (
    user_id, assigned_store_id, name, phone, email, device_brand,
    device_model, issue_type, description, images, preferred_date,
    guide_id, device_id, repair_pricing_id, part_quality, status
  ) VALUES (
    auth.uid(), p_assigned_store_id, left(trim(p_name), 120), trim(p_phone),
    NULLIF(lower(trim(COALESCE(p_email, ''))), ''), left(trim(p_device_brand), 80),
    left(trim(p_device_model), 120), left(trim(p_issue_type), 80),
    NULLIF(left(trim(COALESCE(p_description, '')), 3000), ''), COALESCE(p_images, '[]'::jsonb),
    p_preferred_date, p_guide_id, p_device_id, p_repair_pricing_id, p_part_quality, 'new'
  ) RETURNING * INTO v_request;

  RETURN jsonb_build_object(
    'id', v_request.id,
    'tracking_id', v_request.tracking_id,
    'public_tracking_token',v_request.public_tracking_token,
    'status', v_request.status,
    'created_at', v_request.created_at,
    'updated_at', v_request.updated_at
  );
END;
$$;

REVOKE INSERT,UPDATE,DELETE ON public.repair_requests FROM anon,authenticated;
CREATE OR REPLACE FUNCTION public.get_eligible_repair_stores()
RETURNS TABLE(id uuid,name text,package_slug text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT s.id,s.name,p.slug FROM public.stores s CROSS JOIN LATERAL public.store_os_package_for_store(s.id) p
 WHERE s.status='active' AND s.public_status='published' AND p.repair_enabled AND p.is_active ORDER BY s.name;
$$;
REVOKE ALL ON FUNCTION public.get_eligible_repair_stores() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_eligible_repair_stores() TO anon,authenticated;
