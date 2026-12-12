
-- ============================================
-- COMPLETE MIGRATION SCRIPT FOR TAMRAKAR COMPLEX
-- ============================================

-- 1. First, add missing roles to app_role enum
DO $$
BEGIN
    -- Add staffadmin if not exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t 
        JOIN pg_enum e ON t.oid = e.enumtypid 
        WHERE t.typname = 'app_role' AND e.enumlabel = 'staffadmin'
    ) THEN
        ALTER TYPE public.app_role ADD VALUE 'staffadmin';
    END IF;

    -- Add storeadmin if not exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t 
        JOIN pg_enum e ON t.oid = e.enumtypid 
        WHERE t.typname = 'app_role' AND e.enumlabel = 'storeadmin'
    ) THEN
        ALTER TYPE public.app_role ADD VALUE 'storeadmin';
    END IF;
END
$$;

-- ============================================
-- 2. Add Article SEO & Product Linking
-- ============================================
DO $$
BEGIN
    -- Add meta_title if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'articles' AND column_name = 'meta_title'
    ) THEN
        ALTER TABLE articles ADD COLUMN meta_title TEXT;
    END IF;

    -- Add meta_description if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'articles' AND column_name = 'meta_description'
    ) THEN
        ALTER TABLE articles ADD COLUMN meta_description TEXT;
    END IF;

    -- Add og_image if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'articles' AND column_name = 'og_image'
    ) THEN
        ALTER TABLE articles ADD COLUMN og_image TEXT;
    END IF;
END
$$;

-- Create article_products junction table if not exists
CREATE TABLE IF NOT EXISTS article_products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(article_id, product_id)
);

-- Enable RLS on article_products
ALTER TABLE article_products ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if any and recreate
DROP POLICY IF EXISTS "Allow admins full access to article_products" ON public.article_products;

CREATE POLICY "Allow admins full access to article_products"
    ON article_products
    FOR ALL
    USING (
        public.is_super_admin() OR 
        public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR 
        public.has_role(auth.uid(), 'admin'::public.app_role)
    )
    WITH CHECK (
        public.is_super_admin() OR 
        public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR 
        public.has_role(auth.uid(), 'admin'::public.app_role)
    );

-- ============================================
-- 3. Add Content Pages SEO & Extra Fields
-- ============================================
DO $$
BEGIN
    -- Add meta_title if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'content_pages' AND column_name = 'meta_title'
    ) THEN
        ALTER TABLE content_pages ADD COLUMN meta_title TEXT;
    END IF;

    -- Add meta_description if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'content_pages' AND column_name = 'meta_description'
    ) THEN
        ALTER TABLE content_pages ADD COLUMN meta_description TEXT;
    END IF;

    -- Add og_image if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'content_pages' AND column_name = 'og_image'
    ) THEN
        ALTER TABLE content_pages ADD COLUMN og_image TEXT;
    END IF;

    -- Add category if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'content_pages' AND column_name = 'category'
    ) THEN
        ALTER TABLE content_pages ADD COLUMN category TEXT DEFAULT 'other';
    END IF;

    -- Add order_index if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'content_pages' AND column_name = 'order_index'
    ) THEN
        ALTER TABLE content_pages ADD COLUMN order_index INTEGER DEFAULT 0;
    END IF;
END
$$;

-- Create index for ordering
CREATE INDEX IF NOT EXISTS idx_content_pages_order_index ON content_pages(order_index);

-- ============================================
-- 4. Fix RLS Policies for Content & Messaging
-- ============================================
-- Content Pages
DROP POLICY IF EXISTS "Public can view published content pages." ON public.content_pages;
DROP POLICY IF EXISTS "Admins can manage content pages." ON public.content_pages;

CREATE POLICY "Public can view published content pages."
  ON public.content_pages for select
  using ( is_published = true );

CREATE POLICY "Admins can manage content pages."
  ON public.content_pages for all
  using ( public.is_super_admin() OR public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role) )
  WITH CHECK ( public.is_super_admin() OR public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role) );

-- Contact Messages
DROP POLICY IF EXISTS "Public can send messages." ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can view messages." ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can update messages." ON public.contact_messages;

CREATE POLICY "Public can send messages."
  ON public.contact_messages for insert
  with check ( true );

CREATE POLICY "Admins can view messages."
  ON public.contact_messages for select
  using ( public.is_super_admin() OR public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role) );

CREATE POLICY "Admins can update messages."
  ON public.contact_messages for update
  using ( public.is_super_admin() OR public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role) );

-- Chatbot Config
DROP POLICY IF EXISTS "Public can view chatbot config." ON public.chatbot_config;
DROP POLICY IF EXISTS "Admins can manage chatbot config." ON public.chatbot_config;

CREATE POLICY "Public can view chatbot config."
  ON public.chatbot_config for select
  using ( true );

CREATE POLICY "Admins can manage chatbot config."
  ON public.chatbot_config for all
  using ( public.is_super_admin() OR public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role) )
  WITH CHECK ( public.is_super_admin() OR public.has_role(auth.uid(), 'staffadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role) );

-- ============================================
-- MIGRATION COMPLETE!
-- ============================================
