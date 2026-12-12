-- ============================================================
-- FESTIVAL OFFERS SYSTEM
-- Comprehensive festival/seasonal offers with advanced features
-- ============================================================

-- ─── festival_offers ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.festival_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  description text,
  image_url text NOT NULL,
  link_url text,
  button_text text DEFAULT 'Explore Offer',
  
  -- Festival/Seasonal specific
  festival_type text NOT NULL CHECK (festival_type IN (
    'dashain', 'tihar', 'holi', 'new_year', 'christmas', 'valentine', 
    'mother_day', 'father_day', 'back_to_school', 'summer_sale', 'winter_sale',
    'monsoon_sale', 'festive_season', 'custom'
  )),
  festival_name text,
  theme_color text DEFAULT '#dc2626',
  secondary_color text DEFAULT '#fef2f2',
  accent_color text DEFAULT '#fecaca',
  
  -- Visual customization
  gradient_from text DEFAULT '#dc2626',
  gradient_to text DEFAULT '#991b1b',
  background_pattern text CHECK (background_pattern IN ('none', 'dots', 'lines', 'sparkles', 'lanterns', 'diyas', 'snowflakes', 'hearts', 'flowers')),
  animation_type text CHECK (animation_type IN ('none', 'pulse', 'shimmer', 'float', 'sparkle', 'slide', 'bounce')) DEFAULT 'shimmer',
  
  -- Placement & targeting
  placement text DEFAULT 'homepage_hero' CHECK (placement IN (
    'homepage_hero', 'homepage_mid', 'marketplace_top', 'marketplace_mid', 
    'category_top', 'product_detail', 'cart_page', 'checkout_page',
    'store_page', 'sidebar_ad', 'mobile_banner', 'popup_modal'
  )),
  target_audience text DEFAULT 'all' CHECK (target_audience IN (
    'all', 'new_users', 'returning_users', 'premium_users', 'store_owners', 'specific_stores'
  )),
  target_store_ids uuid[],
  
  -- Scheduling
  is_active boolean DEFAULT true,
  starts_at timestamptz DEFAULT now(),
  ends_at timestamptz,
  timezone text DEFAULT 'Asia/Kathmandu',
  auto_activate boolean DEFAULT true,
  auto_deactivate boolean DEFAULT true,
  
  -- Display options
  sort_order integer DEFAULT 0,
  priority integer DEFAULT 0,
  max_impressions integer,
  current_impressions integer DEFAULT 0,
  max_clicks integer,
  current_clicks integer DEFAULT 0,
  
  -- Badge/Label
  badge_text text,
  badge_color text DEFAULT '#dc2626',
  badge_bg_color text DEFAULT '#fef2f2',
  show_countdown boolean DEFAULT true,
  countdown_format text DEFAULT 'days_hours' CHECK (countdown_format IN ('days', 'days_hours', 'hours_minutes', 'full')),
  
  -- CTA & Tracking
  utm_source text DEFAULT 'festival_banner',
  utm_medium text DEFAULT 'banner',
  utm_campaign text,
  utm_content text,
  track_impressions boolean DEFAULT true,
  track_clicks boolean DEFAULT true,
  
  -- Gamification/Token system
  token_reward integer DEFAULT 0,
  token_type text DEFAULT 'loyalty' CHECK (token_type IN ('loyalty', 'discount', 'cashback', 'referral')),
  min_purchase_for_token numeric,
  
  -- Admin
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);

-- Enable RLS
ALTER TABLE public.festival_offers ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public read active festival offers" ON public.festival_offers 
  FOR SELECT USING (
    is_active = true 
    AND (starts_at IS NULL OR starts_at <= now()) 
    AND (ends_at IS NULL OR ends_at > now())
    AND deleted_at IS NULL
  );

CREATE POLICY "Admins manage all festival offers" ON public.festival_offers 
  FOR ALL USING (public.is_admin());

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_festival_offers_active ON public.festival_offers (is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_festival_offers_festival_type ON public.festival_offers (festival_type);
CREATE INDEX IF NOT EXISTS idx_festival_offers_placement ON public.festival_offers (placement);
CREATE INDEX IF NOT EXISTS idx_festival_offers_priority ON public.festival_offers (priority DESC, sort_order ASC);
-- ─── festival_offer_impressions ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.festival_offer_impressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.festival_offers(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  session_id text,
  ip_hash text,
  user_agent text,
  referrer text,
  page_url text,
  placement text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.festival_offer_impressions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read impressions" ON public.festival_offer_impressions FOR SELECT USING (public.is_admin());
CREATE POLICY "System insert impressions" ON public.festival_offer_impressions FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_festival_impressions_offer ON public.festival_offer_impressions (offer_id);
CREATE INDEX IF NOT EXISTS idx_festival_impressions_user ON public.festival_offer_impressions (user_id);
CREATE INDEX IF NOT EXISTS idx_festival_impressions_created ON public.festival_offer_impressions (created_at);

-- ─── festival_offer_clicks ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.festival_offer_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.festival_offers(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  session_id text,
  ip_hash text,
  user_agent text,
  referrer text,
  page_url text,
  placement text,
  link_url text,
  token_awarded boolean DEFAULT false,
  token_amount integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.festival_offer_clicks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read clicks" ON public.festival_offer_clicks FOR SELECT USING (public.is_admin());
CREATE POLICY "System insert clicks" ON public.festival_offer_clicks FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_festival_clicks_offer ON public.festival_offer_clicks (offer_id);
CREATE INDEX IF NOT EXISTS idx_festival_clicks_user ON public.festival_offer_clicks (user_id);
CREATE INDEX IF NOT EXISTS idx_festival_clicks_created ON public.festival_offer_clicks (created_at);
-- ─── RPC: Track festival offer impression ────────────────────
CREATE OR REPLACE FUNCTION public.track_festival_offer_impression(
  p_offer_id uuid,
  p_user_id uuid DEFAULT NULL,
  p_session_id text DEFAULT NULL,
  p_page_url text DEFAULT NULL,
  p_placement text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ip_hash text;
BEGIN
  v_ip_hash := encode(digest(COALESCE(current_setting('request.client_ip', true), 'unknown'), 'sha256'), 'hex');
  
  INSERT INTO public.festival_offer_impressions (
    offer_id, user_id, session_id, ip_hash, page_url, placement
  ) VALUES (
    p_offer_id, p_user_id, p_session_id, v_ip_hash, p_page_url, p_placement
  );
  
  UPDATE public.festival_offers 
  SET current_impressions = current_impressions + 1
  WHERE id = p_offer_id;
END;
$$;

-- ─── RPC: Track festival offer click ─────────────────────────
CREATE OR REPLACE FUNCTION public.track_festival_offer_click(
  p_offer_id uuid,
  p_user_id uuid DEFAULT NULL,
  p_session_id text DEFAULT NULL,
  p_page_url text DEFAULT NULL,
  p_placement text DEFAULT NULL,
  p_link_url text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ip_hash text;
  v_offer public.festival_offers%ROWTYPE;
  v_token_awarded boolean := false;
  v_token_amount integer := 0;
  v_result jsonb;
BEGIN
  v_ip_hash := encode(digest(COALESCE(current_setting('request.client_ip', true), 'unknown'), 'sha256'), 'hex');
  
  SELECT * INTO v_offer FROM public.festival_offers WHERE id = p_offer_id;
  
  IF v_offer.token_reward > 0 AND p_user_id IS NOT NULL THEN
    IF v_offer.min_purchase_for_token IS NULL OR v_offer.min_purchase_for_token <= 0 THEN
      v_token_awarded := true;
      v_token_amount := v_offer.token_reward;
      
      INSERT INTO public.user_points (user_id, points, source, description)
      VALUES (p_user_id, v_offer.token_reward, 'festival_offer_click', 
              format('Festival offer click: %s', v_offer.title))
      ON CONFLICT (user_id, earned_at, source) DO NOTHING;
    END IF;
  END IF;
  
  INSERT INTO public.festival_offer_clicks (
    offer_id, user_id, session_id, ip_hash, page_url, placement, link_url,
    token_awarded, token_amount
  ) VALUES (
    p_offer_id, p_user_id, p_session_id, v_ip_hash, p_page_url, p_placement, p_link_url,
    v_token_awarded, v_token_amount
  );
  
  UPDATE public.festival_offers 
  SET current_clicks = current_clicks + 1
  WHERE id = p_offer_id;
  
  v_result := jsonb_build_object(
    'success', true,
    'token_awarded', v_token_awarded,
    'token_amount', v_token_amount,
    'token_type', v_offer.token_type
  );
  
  RETURN v_result;
END;
$$;
-- ─── RPC: Get active festival offers for placement ───────────
CREATE OR REPLACE FUNCTION public.get_active_festival_offers(
  p_placement text DEFAULT 'homepage_hero',
  p_limit int DEFAULT 10,
  p_user_id uuid DEFAULT NULL
) RETURNS SETOF public.festival_offers LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_now timestamptz := now();
BEGIN
  RETURN QUERY
  SELECT * FROM public.festival_offers
  WHERE is_active = true
    AND deleted_at IS NULL
    AND (starts_at IS NULL OR starts_at <= v_now)
    AND (ends_at IS NULL OR ends_at > v_now)
    AND placement = p_placement
    AND (target_audience = 'all' 
         OR target_audience = 'new_users' AND p_user_id IS NULL
         OR target_audience = 'returning_users' AND p_user_id IS NOT NULL
         OR target_audience = 'specific_stores' AND p_user_id IS NOT NULL)
  ORDER BY priority DESC, sort_order ASC
  LIMIT p_limit;
END;
$$;

-- ─── Trigger for updated_at ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_festival_offer_updated_at()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_festival_offer_updated_at ON public.festival_offers;
CREATE TRIGGER trigger_update_festival_offer_updated_at
  BEFORE UPDATE ON public.festival_offers
  FOR EACH ROW EXECUTE FUNCTION public.update_festival_offer_updated_at();

-- ─── Seed Data: Festival Offers ──────────────────────────────
INSERT INTO public.festival_offers (
  title, subtitle, description, image_url, link_url, button_text,
  festival_type, theme_color, secondary_color, accent_color,
  gradient_from, gradient_to, background_pattern, animation_type,
  placement, badge_text, badge_color, badge_bg_color,
  show_countdown, countdown_format,
  utm_campaign, token_reward, token_type,
  priority, sort_order
) VALUES 
(
  'Dashain Maha Utsav', 
  'Up to 50% OFF on Smartphones & Accessories',
  'Celebrate Dashain with incredible deals on latest smartphones, laptops, and accessories from top brands at Tamrakar Complex.',
  'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?q=80&w=1920&auto=format&fit=crop',
  '/products?festival=dashain',
  'Shop Dashain Deals',
  'dashain',
  '#dc2626', '#fef2f2', '#fecaca',
  '#dc2626', '#7f1d1d',
  'lanterns', 'shimmer',
  'homepage_hero',
  'DASHAIN SPECIAL', '#dc2626', '#fef2f2',
  true, 'days_hours',
  'dashain_2026', 50, 'loyalty',
  100, 1
),
(
  'Tihar Lights Festival',
  'Festival of Lights - Illuminate Your Tech',
  'Brighten up your Tihar with amazing offers on smart devices, lighting, and home electronics. Limited time only!',
  'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?q=80&w=1920&auto=format&fit=crop',
  '/products?festival=tihar',
  'Light Up Deals',
  'tihar',
  '#f59e0b', '#fffbeb', '#fde68a',
  '#f59e0b', '#b45309',
  'diyas', 'sparkle',
  'homepage_mid',
  'TIHAR OFFERS', '#f59e0b', '#fffbeb',
  true, 'days_hours',
  'tihar_2026', 30, 'discount',
  90, 2
),
(
  'New Year Tech Bonanza',
  'Ring in 2027 with Latest Gadgets',
  'Start the new year with cutting-edge technology. Exclusive launch prices on flagship phones, laptops, and wearables.',
  'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?q=80&w=1920&auto=format&fit=crop',
  '/products?festival=new_year',
  'New Year Deals',
  'new_year',
  '#2563eb', '#eff6ff', '#bfdbfe',
  '#2563eb', '#1e3a8a',
  'sparkles', 'float',
  'marketplace_top',
  'NEW YEAR 2027', '#2563eb', '#eff6ff',
  true, 'days_hours',
  'new_year_2027', 100, 'loyalty',
  80, 3
),
(
  'Holi Color Splash',
  'Splash Colors on Your Tech Life',
  'Vibrant discounts on colorful accessories, cases, and audio gear. Make your devices as colorful as Holi!',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=1920&auto=format&fit=crop',
  '/accessories?festival=holi',
  'Colorful Deals',
  'holi',
  '#ec4899', '#fdf2f8', '#fbcfe8',
  '#ec4899', '#be185d',
  'flowers', 'bounce',
  'category_top',
  'HOLI SPECIAL', '#ec4899', '#fdf2f8',
  true, 'days',
  'holi_2026', 25, 'cashback',
  70, 4
),
(
  'Back to School Tech',
  'Gear Up for Academic Excellence',
  'Student discounts on laptops, tablets, and study essentials. Verify student status for extra 10% off.',
  'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?q=80&w=1920&auto=format&fit=crop',
  '/laptops?festival=back_to_school',
  'Student Deals',
  'back_to_school',
  '#059669', '#ecfdf5', '#a7f3d0',
  '#059669', '#064e3b',
  'none', 'slide',
  'marketplace_mid',
  'BACK TO SCHOOL', '#059669', '#ecfdf5',
  false, 'days',
  'back_to_school_2026', 75, 'loyalty',
  60, 5
);

NOTIFY pgrst, 'reload schema';