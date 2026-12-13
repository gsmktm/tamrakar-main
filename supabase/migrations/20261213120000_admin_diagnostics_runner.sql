-- ==============================================================================
-- Admin diagnostics: safe read-only SQL runner for the suadmin Admin Console.
-- Replaces the missing admin_run_diagnostic_query RPC that AdminConsole.tsx
-- expected. Hard-gated to suadmin, read-only SELECT statements only.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.admin_run_diagnostic_query(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET statement_timeout = '10s'
AS $$
DECLARE
  v_clean text;
  v_forbidden text;
  v_result jsonb;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Not authorized: super admin only';
  END IF;

  v_clean := btrim(coalesce(p_query, ''));
  IF v_clean = '' THEN
    RAISE EXCEPTION 'Query is empty';
  END IF;

  -- Single statement only
  IF right(v_clean, 1) = ';' THEN
    v_clean := btrim(left(v_clean, length(v_clean) - 1));
  END IF;
  IF position(';' in v_clean) > 0 THEN
    RAISE EXCEPTION 'Only a single statement is allowed';
  END IF;

  -- Must be a SELECT or WITH (read-only CTE query)
  IF lower(v_clean) !~ '^(select|with)\b' THEN
    RAISE EXCEPTION 'Only SELECT queries are allowed';
  END IF;

  -- Reject any data-modifying / DDL keywords as standalone words
  FOR v_forbidden IN
    SELECT word FROM unnest(ARRAY[
      'insert','update','delete','drop','alter','truncate','create',
      'grant','revoke','copy','vacuum','analyze','reindex','comment',
      'do','set','reset','call','listen','notify','refresh'
    ]) AS word
  LOOP
    IF lower(v_clean) ~ ('\m' || v_forbidden || '\M') THEN
      RAISE EXCEPTION 'Keyword "%" is not allowed in diagnostic queries', v_forbidden;
    END IF;
  END LOOP;

  EXECUTE format(
    'SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM (%s) AS t',
    v_clean
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_run_diagnostic_query(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_run_diagnostic_query(text) TO authenticated;
