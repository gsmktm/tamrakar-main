-- Fix Schema Drift Issues
-- DB-01: catalog_products.official_price column missing
-- DB-02: catalog_products.market_price column missing
-- DB-03: stores.reference_only column missing
-- DB-04: products.video_url column missing
-- DB-05: repair_* tables missing SEO fields

-- 1. Add missing columns to catalog_products
ALTER TABLE public.catalog_products
ADD COLUMN IF NOT EXISTS official_price numeric,
ADD COLUMN IF NOT EXISTS market_price numeric;

-- Add comments
COMMENT ON COLUMN public.catalog_products.official_price IS 'Official manufacturer price in NPR';
COMMENT ON COLUMN public.catalog_products.market_price IS 'Current market price in NPR';

-- 2. Add missing column to stores
ALTER TABLE public.stores
ADD COLUMN IF NOT EXISTS reference_only boolean DEFAULT false;

COMMENT ON COLUMN public.stores.reference_only IS 'Store is for reference only (not active retailer)';

-- 3. Add missing column to products
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS video_url text;

COMMENT ON COLUMN public.products.video_url IS 'Product video URL (YouTube, etc.)';

-- 4. Add SEO fields to repair tables
ALTER TABLE public.repair_categories
ADD COLUMN IF NOT EXISTS seo_title text,
ADD COLUMN IF NOT EXISTS seo_description text,
ADD COLUMN IF NOT EXISTS seo_keywords text;

ALTER TABLE public.repair_devices
ADD COLUMN IF NOT EXISTS seo_title text,
ADD COLUMN IF NOT EXISTS seo_description text,
ADD COLUMN IF NOT EXISTS seo_keywords text;

ALTER TABLE public.repair_guides
ADD COLUMN IF NOT EXISTS seo_title text,
ADD COLUMN IF NOT EXISTS seo_description text,
ADD COLUMN IF NOT EXISTS seo_keywords text;

ALTER TABLE public.repair_tools
ADD COLUMN IF NOT EXISTS seo_title text,
ADD COLUMN IF NOT EXISTS seo_description text,
ADD COLUMN IF NOT EXISTS seo_keywords text;

ALTER TABLE public.repair_parts
ADD COLUMN IF NOT EXISTS seo_title text,
ADD COLUMN IF NOT EXISTS seo_description text,
ADD COLUMN IF NOT EXISTS seo_keywords text;

-- Add comments for SEO fields
COMMENT ON COLUMN public.repair_categories.seo_title IS 'SEO title for category pages';
COMMENT ON COLUMN public.repair_categories.seo_description IS 'SEO meta description for category pages';
COMMENT ON COLUMN public.repair_categories.seo_keywords IS 'SEO keywords for category pages';

COMMENT ON COLUMN public.repair_devices.seo_title IS 'SEO title for device pages';
COMMENT ON COLUMN public.repair_devices.seo_description IS 'SEO meta description for device pages';
COMMENT ON COLUMN public.repair_devices.seo_keywords IS 'SEO keywords for device pages';

COMMENT ON COLUMN public.repair_guides.seo_title IS 'SEO title for guide pages';
COMMENT ON COLUMN public.repair_guides.seo_description IS 'SEO meta description for guide pages';
COMMENT ON COLUMN public.repair_guides.seo_keywords IS 'SEO keywords for guide pages';

COMMENT ON COLUMN public.repair_tools.seo_title IS 'SEO title for tool pages';
COMMENT ON COLUMN public.repair_tools.seo_description IS 'SEO meta description for tool pages';
COMMENT ON COLUMN public.repair_tools.seo_keywords IS 'SEO keywords for tool pages';

COMMENT ON COLUMN public.repair_parts.seo_title IS 'SEO title for parts pages';
COMMENT ON COLUMN public.repair_parts.seo_description IS 'SEO meta description for parts pages';
COMMENT ON COLUMN public.repair_parts.seo_keywords IS 'SEO keywords for parts pages';

-- 5. Create indexes for new columns
CREATE INDEX IF NOT EXISTS idx_catalog_products_official_price ON public.catalog_products(official_price);
CREATE INDEX IF NOT EXISTS idx_catalog_products_market_price ON public.catalog_products(market_price);
CREATE INDEX IF NOT EXISTS idx_stores_reference_only ON public.stores(reference_only);
CREATE INDEX IF NOT EXISTS idx_products_video_url ON public.products(video_url) WHERE video_url IS NOT NULL;

-- 6. Update RLS policies to include new columns (they inherit table-level policies)

-- Verify the changes
DO $$
BEGIN
    -- Check catalog_products
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'catalog_products' AND column_name = 'official_price'
    ) THEN
        RAISE EXCEPTION 'official_price column not added to catalog_products';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'catalog_products' AND column_name = 'market_price'
    ) THEN
        RAISE EXCEPTION 'market_price column not added to catalog_products';
    END IF;
    
    -- Check stores
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'stores' AND column_name = 'reference_only'
    ) THEN
        RAISE EXCEPTION 'reference_only column not added to stores';
    END IF;
    
    -- Check products
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'video_url'
    ) THEN
        RAISE EXCEPTION 'video_url column not added to products';
    END IF;
    
    RAISE NOTICE 'All schema drift fixes applied successfully';
END $$;