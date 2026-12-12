BEGIN;
CREATE TABLE public.imei_check_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 enabled boolean NOT NULL DEFAULT false,
 service_id integer NOT NULL DEFAULT 1 CHECK(service_id>0),
 service_label text NOT NULL DEFAULT 'Device information' CHECK(length(service_label) BETWEEN 1 AND 80),
 daily_limit integer NOT NULL DEFAULT 25 CHECK(daily_limit BETWEEN 1 AND 500),
 terms_confirmed boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.imei_check_settings(id) VALUES(true);
ALTER TABLE public.imei_check_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.imei_check_settings FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.imei_check_settings TO authenticated;
GRANT ALL ON public.imei_check_settings TO service_role;
CREATE POLICY imei_settings_admin ON public.imei_check_settings FOR SELECT TO authenticated USING(public.has_platform_permission('unlocking_requests','view'));

CREATE TABLE public.imei_check_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 request_key uuid NOT NULL,
 fingerprint text NOT NULL CHECK(fingerprint ~ '^[a-f0-9]{64}$'),
 last_four text NOT NULL CHECK(last_four ~ '^[0-9]{4}$'),
 service_id integer NOT NULL,
 service_label text NOT NULL,
 status text NOT NULL DEFAULT 'processing' CHECK(status IN ('processing','completed','unconfirmed')),
 report jsonb,
 consent_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,request_key)
);
CREATE INDEX imei_reports_user_date ON public.imei_check_reports(user_id,created_at DESC);
CREATE INDEX imei_reports_created ON public.imei_check_reports(created_at);
ALTER TABLE public.imei_check_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.imei_check_reports FROM PUBLIC,anon,authenticated;
GRANT SELECT(id,user_id,request_key,last_four,service_id,service_label,status,report,consent_at,created_at,updated_at) ON public.imei_check_reports TO authenticated;
GRANT ALL ON public.imei_check_reports TO service_role;
CREATE POLICY imei_reports_owner ON public.imei_check_reports FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_platform_permission('unlocking_requests','view'));

CREATE FUNCTION public.configure_imei_checks(p_enabled boolean,p_service_id integer,p_service_label text,p_daily_limit integer,p_terms_confirmed boolean)
RETURNS public.imei_check_settings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.imei_check_settings%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='suadmin') THEN RAISE EXCEPTION 'Super admin access required' USING ERRCODE='42501'; END IF;
 IF p_enabled IS NULL OR p_service_id IS NULL OR p_service_id<1 OR p_daily_limit IS NULL OR p_daily_limit NOT BETWEEN 1 AND 500 OR coalesce(length(trim(p_service_label)),0) NOT BETWEEN 1 AND 80 OR p_terms_confirmed IS NULL OR (p_enabled AND NOT p_terms_confirmed) THEN RAISE EXCEPTION 'Confirm provider access, service and limits' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('imei-check-budget',0));
 UPDATE public.imei_check_settings SET enabled=p_enabled,service_id=p_service_id,service_label=trim(p_service_label),daily_limit=p_daily_limit,terms_confirmed=p_terms_confirmed,updated_at=now() WHERE id RETURNING * INTO v_row;
 PERFORM public.log_privileged_action('CONFIGURE_IMEI','unlocking_requests','imei_check_settings',NULL,NULL,NULL,to_jsonb(v_row));
 RETURN v_row;
END; $$;
REVOKE ALL ON FUNCTION public.configure_imei_checks(boolean,integer,text,integer,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.configure_imei_checks(boolean,integer,text,integer,boolean) TO authenticated;

-- Only the authenticated edge handler can reserve a provider call. Clients cannot forge reports.
CREATE FUNCTION public.reserve_imei_check(p_user_id uuid,p_request_key uuid,p_fingerprint text,p_last_four text,p_service_id integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.imei_check_reports%ROWTYPE; v_settings public.imei_check_settings%ROWTYPE;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Service access required' USING ERRCODE='42501'; END IF;
 IF p_user_id IS NULL OR p_request_key IS NULL OR p_fingerprint IS NULL OR p_fingerprint !~ '^[a-f0-9]{64}$' OR p_last_four IS NULL OR p_last_four !~ '^[0-9]{4}$' THEN RAISE EXCEPTION 'Invalid check request' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('imei-check-budget',0));
 SELECT * INTO v_row FROM public.imei_check_reports WHERE user_id=p_user_id AND request_key=p_request_key;
 IF FOUND THEN
  IF v_row.fingerprint<>p_fingerprint THEN RAISE EXCEPTION 'Request key belongs to different details' USING ERRCODE='22023'; END IF;
  RETURN jsonb_build_object('run',false,'record',to_jsonb(v_row)-'fingerprint');
 END IF;
 SELECT * INTO v_settings FROM public.imei_check_settings WHERE id;
 IF NOT v_settings.enabled OR NOT v_settings.terms_confirmed OR v_settings.service_id IS DISTINCT FROM p_service_id THEN RAISE EXCEPTION 'Device reports are unavailable' USING ERRCODE='55000'; END IF;
 -- Prevent a new browser key charging the same account/device twice in 24 hours.
 SELECT * INTO v_row FROM public.imei_check_reports WHERE user_id=p_user_id AND fingerprint=p_fingerprint AND service_id=p_service_id AND created_at>=now()-interval '24 hours' ORDER BY created_at DESC LIMIT 1;
 IF FOUND THEN RETURN jsonb_build_object('run',false,'record',to_jsonb(v_row)-'fingerprint'); END IF;
 IF (SELECT count(*) FROM public.imei_check_reports WHERE created_at >= now()-interval '24 hours')>=v_settings.daily_limit OR (SELECT count(*) FROM public.imei_check_reports WHERE user_id=p_user_id AND created_at>=now()-interval '24 hours')>=5 THEN RAISE EXCEPTION 'Check limit reached. Try later' USING ERRCODE='P0001'; END IF;
 INSERT INTO public.imei_check_reports(user_id,request_key,fingerprint,last_four,service_id,service_label) VALUES(p_user_id,p_request_key,p_fingerprint,p_last_four,p_service_id,v_settings.service_label) RETURNING * INTO v_row;
 RETURN jsonb_build_object('run',true,'record',to_jsonb(v_row)-'fingerprint');
END; $$;
REVOKE ALL ON FUNCTION public.reserve_imei_check(uuid,uuid,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_imei_check(uuid,uuid,text,text,integer) TO service_role;
COMMIT;
