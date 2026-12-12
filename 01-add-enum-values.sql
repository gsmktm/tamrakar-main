
-- ============================================
-- STEP 1: ADD MISSING ENUM VALUES FIRST
-- ============================================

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
