-- Public troubleshooting articles are distinct from private repair-case diagnoses.
CREATE TABLE public.repair_diagnostic_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symptom_id text NOT NULL CHECK (symptom_id IN ('power','battery','screen','audio','connectivity','camera','heat','security')),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  severity text NOT NULL CHECK (severity IN ('low','medium','high')),
  cost_range text,
  symptom_description text NOT NULL CHECK (length(btrim(symptom_description)) > 0),
  solution_description text NOT NULL CHECK (length(btrim(solution_description)) > 0),
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX repair_diagnostic_guides_symptom ON public.repair_diagnostic_guides(symptom_id) WHERE is_active;
COMMENT ON TABLE public.repair_diagnostic_guides IS 'Published general troubleshooting advice. Never contains customer repair-case diagnoses or contact details.';

-- Close any legacy public advice policy left on the private case table.
ALTER TABLE public.repair_diagnostics ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.repair_diagnostics FROM anon;
GRANT SELECT ON public.repair_diagnostics TO authenticated;
CREATE POLICY private_case_diagnosis_reader ON public.repair_diagnostics FOR SELECT TO authenticated USING (
  public.has_platform_permission('repair_requests','view') OR EXISTS (
    SELECT 1 FROM public.repair_requests r WHERE r.id=repair_request_id AND public.is_repair_store_admin(r.assigned_store_id)
  )
);
CREATE POLICY private_case_diagnosis_boundary ON public.repair_diagnostics AS RESTRICTIVE FOR SELECT TO authenticated USING (
  public.has_platform_permission('repair_requests','view') OR EXISTS (
    SELECT 1 FROM public.repair_requests r WHERE r.id=repair_request_id AND public.is_repair_store_admin(r.assigned_store_id)
  )
);

CREATE OR REPLACE FUNCTION public.touch_repair_diagnostic_guide() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN NEW.updated_at=now(); RETURN NEW; END; $$;
CREATE TRIGGER touch_repair_diagnostic_guide BEFORE UPDATE ON public.repair_diagnostic_guides
FOR EACH ROW EXECUTE FUNCTION public.touch_repair_diagnostic_guide();

-- The editor already exposes SEO controls; persist those values in real columns.
DO $$ DECLARE v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY['repair_categories','repair_devices','repair_guides','repair_tools','repair_parts'] LOOP
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS seo_title text, ADD COLUMN IF NOT EXISTS seo_description text, ADD COLUMN IF NOT EXISTS seo_keywords text',v_table);
  END LOOP;
END; $$;

ALTER TABLE public.repair_diagnostic_guides ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.repair_diagnostic_guides TO anon,authenticated;
CREATE POLICY diagnostic_guides_public ON public.repair_diagnostic_guides FOR SELECT TO anon USING(is_active);
CREATE POLICY diagnostic_guides_reader ON public.repair_diagnostic_guides FOR SELECT TO authenticated
USING(is_active OR public.has_platform_permission('repair_requests','view'));

-- Exact action grants apply even when a legacy permissive admin policy exists.
DO $$ DECLARE v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY['repair_categories','repair_devices','repair_guides','repair_tools','repair_parts','repair_steps','repair_guide_tools','repair_guide_parts','repair_diagnostic_guides'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',v_table);
    EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO authenticated',v_table);
    EXECUTE format('CREATE POLICY catalog_reader ON public.%I FOR SELECT TO authenticated USING(public.has_platform_permission(''repair_requests'',''view''))',v_table);
    EXECUTE format('CREATE POLICY catalog_insert ON public.%I FOR INSERT TO authenticated WITH CHECK(public.has_platform_permission(''repair_requests'',''create''))',v_table);
    EXECUTE format('CREATE POLICY catalog_update ON public.%I FOR UPDATE TO authenticated USING(public.has_platform_permission(''repair_requests'',''edit'')) WITH CHECK(public.has_platform_permission(''repair_requests'',''edit''))',v_table);
    EXECUTE format('CREATE POLICY catalog_delete ON public.%I FOR DELETE TO authenticated USING(public.has_platform_permission(''repair_requests'',''delete''))',v_table);
    EXECUTE format('CREATE POLICY catalog_insert_guard ON public.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK(public.has_platform_permission(''repair_requests'',''create''))',v_table);
    EXECUTE format('CREATE POLICY catalog_update_guard ON public.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING(public.has_platform_permission(''repair_requests'',''edit'')) WITH CHECK(public.has_platform_permission(''repair_requests'',''edit''))',v_table);
    EXECUTE format('CREATE POLICY catalog_delete_guard ON public.%I AS RESTRICTIVE FOR DELETE TO authenticated USING(public.has_platform_permission(''repair_requests'',''delete''))',v_table);
  END LOOP;
END; $$;

-- Legacy public step policies exposed instructions from unpublished guides.
CREATE OR REPLACE FUNCTION public.can_read_repair_guide(p_guide_id uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF EXISTS(SELECT 1 FROM public.repair_guides WHERE id=p_guide_id AND published=true) THEN RETURN true; END IF;
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  RETURN public.has_platform_permission('repair_requests','view');
END; $$;
REVOKE ALL ON FUNCTION public.can_read_repair_guide(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_repair_guide(uuid) TO anon,authenticated;
CREATE POLICY guide_publication_guard ON public.repair_guides AS RESTRICTIVE FOR SELECT TO anon,authenticated USING(public.can_read_repair_guide(id));
CREATE POLICY step_publication_guard ON public.repair_steps AS RESTRICTIVE FOR SELECT TO anon,authenticated USING(public.can_read_repair_guide(guide_id));
CREATE POLICY guide_tool_publication_guard ON public.repair_guide_tools AS RESTRICTIVE FOR SELECT TO anon,authenticated USING(public.can_read_repair_guide(guide_id));
CREATE POLICY guide_part_publication_guard ON public.repair_guide_parts AS RESTRICTIVE FOR SELECT TO anon,authenticated USING(public.can_read_repair_guide(guide_id));
