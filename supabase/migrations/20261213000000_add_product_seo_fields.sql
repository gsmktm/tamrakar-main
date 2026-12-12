-- Add SEO fields to products table for better search visibility
-- These fields allow custom meta title, description, and keywords per product
-- beyond what's auto-generated from name/description/brand

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS seo_keywords text;

-- Add SEO fields to catalog_products table for better price list SEO
ALTER TABLE public.catalog_products
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS seo_keywords text;

-- Add SEO fields to stores table (some may exist but ensure they do)
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS seo_keywords text,
  ADD COLUMN IF NOT EXISTS canonical_url text;

-- Create index for faster SEO page lookups
CREATE INDEX IF NOT EXISTS idx_products_seo_title ON public.products (seo_title) WHERE seo_title IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_catalog_products_seo_title ON public.catalog_products (seo_title) WHERE seo_title IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stores_seo_title ON public.stores (seo_title) WHERE seo_title IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN public.products.seo_title IS 'Custom SEO title for product page (overrides auto-generated)';
COMMENT ON COLUMN public.products.seo_description IS 'Custom SEO description for product page (overrides auto-generated)';
COMMENT ON COLUMN public.products.seo_keywords IS 'Comma-separated SEO keywords for product page';
COMMENT ON COLUMN public.catalog_products.seo_title IS 'Custom SEO title for catalog product page';
COMMENT ON COLUMN public.catalog_products.seo_description IS 'Custom SEO description for catalog product page';
COMMENT ON COLUMN public.catalog_products.seo_keywords IS 'Comma-separated SEO keywords for catalog product page';
COMMENT ON COLUMN public.stores.seo_title IS 'Custom SEO title for store profile page';
COMMENT ON COLUMN public.stores.seo_description IS 'Custom SEO description for store profile page';
COMMENT ON COLUMN public.stores.seo_keywords IS 'Comma-separated SEO keywords for store profile page';
COMMENT ON COLUMN public.stores.canonical_url IS 'Canonical URL for store profile to prevent duplicate content';