-- Reviewed promotions only; click analytics never award money or loyalty credit.
BEGIN;
UPDATE public.festival_offers SET is_active=false, token_reward=0
WHERE utm_campaign IN ('dashain_2026','tihar_2026','new_year_2027','holi_2026','back_to_school_2026');
UPDATE public.festival_offers SET token_reward=0;
ALTER TABLE public.festival_offers ALTER COLUMN is_active SET DEFAULT false;
ALTER TABLE public.festival_offers ADD CONSTRAINT festival_schedule_valid CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at) NOT VALID;
ALTER TABLE public.festival_offers ADD CONSTRAINT festival_rewards_disabled CHECK (coalesce(token_reward,0)=0);
ALTER TABLE public.festival_offers ADD CONSTRAINT festival_title_valid CHECK (length(trim(title)) BETWEEN 1 AND 200) NOT VALID;
ALTER TABLE public.festival_offers ADD CONSTRAINT festival_destination_valid CHECK (link_url IS NULL OR link_url ~ '^/[^/\\]' OR link_url ~ '^https://[^[:space:]]+$') NOT VALID;
DROP POLICY IF EXISTS "Admins manage all festival offers" ON public.festival_offers;
DROP POLICY IF EXISTS "Public read active festival offers" ON public.festival_offers;
CREATE POLICY festival_public_read ON public.festival_offers FOR SELECT TO anon,authenticated USING (
 is_active AND deleted_at IS NULL AND target_audience='all'
 AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>now())
 AND (max_impressions IS NULL OR coalesce(current_impressions,0)<max_impressions)
 AND (max_clicks IS NULL OR coalesce(current_clicks,0)<max_clicks));
CREATE POLICY festival_admin_read ON public.festival_offers FOR SELECT TO authenticated USING (public.has_platform_permission('content_pages','view'));
CREATE POLICY festival_admin_insert ON public.festival_offers FOR INSERT TO authenticated WITH CHECK (public.has_platform_permission('content_pages','create'));
CREATE POLICY festival_admin_update ON public.festival_offers FOR UPDATE TO authenticated USING (public.has_platform_permission('content_pages','edit')) WITH CHECK (public.has_platform_permission('content_pages','edit'));
CREATE POLICY festival_admin_delete ON public.festival_offers FOR DELETE TO authenticated USING (public.has_platform_permission('content_pages','delete'));
-- Soft deletion has the same authorization as hard deletion.
CREATE OR REPLACE FUNCTION public.guard_festival_offer_delete() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at AND auth.role()='authenticated' AND NOT public.has_platform_permission('content_pages','delete') THEN RAISE EXCEPTION 'festival_delete_forbidden' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_festival_delete BEFORE UPDATE ON public.festival_offers FOR EACH ROW EXECUTE FUNCTION public.guard_festival_offer_delete();
REVOKE ALL ON public.festival_offer_impressions,public.festival_offer_clicks FROM anon,authenticated;
GRANT SELECT ON public.festival_offer_impressions,public.festival_offer_clicks TO authenticated;
DROP POLICY IF EXISTS "System insert impressions" ON public.festival_offer_impressions;
DROP POLICY IF EXISTS "System insert clicks" ON public.festival_offer_clicks;
DROP POLICY IF EXISTS "Admins read impressions" ON public.festival_offer_impressions;
DROP POLICY IF EXISTS "Admins read clicks" ON public.festival_offer_clicks;
CREATE POLICY festival_impressions_read ON public.festival_offer_impressions FOR SELECT TO authenticated USING(public.has_platform_permission('content_pages','view'));
CREATE POLICY festival_clicks_read ON public.festival_offer_clicks FOR SELECT TO authenticated USING(public.has_platform_permission('content_pages','view'));
CREATE OR REPLACE FUNCTION public.record_festival_event(p_offer_id uuid,p_session_id text,p_page_url text,p_placement text,p_click boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_offer public.festival_offers; v_session text;
BEGIN
 IF p_session_id IS NULL OR length(p_session_id) NOT BETWEEN 8 AND 128 THEN RETURN; END IF;
 v_session:=left(p_session_id,128);
 SELECT * INTO v_offer FROM public.festival_offers WHERE id=p_offer_id FOR UPDATE;
 IF NOT FOUND OR NOT v_offer.is_active OR v_offer.deleted_at IS NOT NULL OR v_offer.target_audience<>'all'
 OR v_offer.placement IS DISTINCT FROM p_placement OR v_offer.starts_at>now() OR v_offer.ends_at<=now()
 OR (v_offer.max_impressions IS NOT NULL AND coalesce(v_offer.current_impressions,0)>=v_offer.max_impressions)
 OR (v_offer.max_clicks IS NOT NULL AND coalesce(v_offer.current_clicks,0)>=v_offer.max_clicks) THEN RETURN; END IF;
 IF p_click THEN
   IF NOT coalesce(v_offer.track_clicks,false) OR EXISTS(SELECT 1 FROM public.festival_offer_clicks WHERE offer_id=p_offer_id AND session_id=v_session) THEN RETURN; END IF;
   INSERT INTO public.festival_offer_clicks(offer_id,user_id,session_id,page_url,placement,link_url,token_awarded,token_amount)
   VALUES(p_offer_id,auth.uid(),v_session,left(split_part(p_page_url,'?',1),300),v_offer.placement,v_offer.link_url,false,0);
   UPDATE public.festival_offers SET current_clicks=coalesce(current_clicks,0)+1 WHERE id=p_offer_id;
 ELSE
   IF NOT coalesce(v_offer.track_impressions,false) OR EXISTS(SELECT 1 FROM public.festival_offer_impressions WHERE offer_id=p_offer_id AND session_id=v_session) THEN RETURN; END IF;
   INSERT INTO public.festival_offer_impressions(offer_id,user_id,session_id,page_url,placement)
   VALUES(p_offer_id,auth.uid(),v_session,left(split_part(p_page_url,'?',1),300),v_offer.placement);
   UPDATE public.festival_offers SET current_impressions=coalesce(current_impressions,0)+1 WHERE id=p_offer_id;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.record_festival_event(uuid,text,text,text,boolean) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.track_festival_offer_impression(p_offer_id uuid,p_user_id uuid DEFAULT NULL,p_session_id text DEFAULT NULL,p_page_url text DEFAULT NULL,p_placement text DEFAULT NULL)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public,pg_temp AS $$ SELECT public.record_festival_event(p_offer_id,p_session_id,p_page_url,p_placement,false); $$;
CREATE OR REPLACE FUNCTION public.track_festival_offer_click(p_offer_id uuid,p_user_id uuid DEFAULT NULL,p_session_id text DEFAULT NULL,p_page_url text DEFAULT NULL,p_placement text DEFAULT NULL,p_link_url text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 PERFORM public.record_festival_event(p_offer_id,p_session_id,p_page_url,p_placement,true);
 RETURN jsonb_build_object('success',true,'token_awarded',false,'token_amount',0,'token_type','loyalty');
END $$;
CREATE OR REPLACE FUNCTION public.get_active_festival_offers(p_placement text DEFAULT 'homepage_hero',p_limit int DEFAULT 10,p_user_id uuid DEFAULT NULL)
RETURNS SETOF public.festival_offers LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public,pg_temp AS $$
 SELECT * FROM public.festival_offers WHERE is_active AND deleted_at IS NULL AND target_audience='all' AND placement=p_placement
 AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>now())
 AND (max_impressions IS NULL OR coalesce(current_impressions,0)<max_impressions)
 AND (max_clicks IS NULL OR coalesce(current_clicks,0)<max_clicks)
 ORDER BY priority DESC,sort_order ASC LIMIT greatest(0,least(coalesce(p_limit,10),20));
$$;
REVOKE ALL ON FUNCTION public.track_festival_offer_impression(uuid,uuid,text,text,text),public.track_festival_offer_click(uuid,uuid,text,text,text,text),public.get_active_festival_offers(text,int,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_festival_offer_impression(uuid,uuid,text,text,text),public.track_festival_offer_click(uuid,uuid,text,text,text,text),public.get_active_festival_offers(text,int,uuid) TO anon,authenticated;
GRANT SELECT ON public.festival_offers TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.festival_offers TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
