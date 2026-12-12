-- ============================================================
-- Home page Top Deals seed data — Apple & Samsung offers
-- Idempotent: only insert if table is empty
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.home_offers) THEN
    INSERT INTO public.home_offers
      (title, subtitle, badge, link_url, image_url, sort_order, is_active)
    VALUES
      (
        'Apple iPhone 17 Pro Max — Launch Offer',
        'Trade-in bonus up to Rs. 45,000 + free screen protector. Limited stock at Kathmandu stores.',
        'Apple Deal',
        '/products?brand=Apple',
        'https://images.unsplash.com/photo-1678770722399-838a08d8979f?w=400&q=80',
        1,
        true
      ),
      (
        'Apple iPhone 17 Pro — Pre-Order Now',
        'Free MagSafe case with pre-orders. Available at verified Tamrakar stores.',
        'Apple Deal',
        '/products?brand=Apple',
        'https://images.unsplash.com/photo-1695104226321-3a3249ef88bb?w=400&q=80',
        2,
        true
      ),
      (
        'Samsung Galaxy S26 Ultra — Exchange Bonus',
        'Extra Rs. 20,000 off on old phone exchange. 12-month warranty included.',
        'Samsung Deal',
        '/products?brand=Samsung',
        'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400&q=80',
        3,
        true
      ),
      (
        'Samsung Galaxy Z Fold 7 — Launch Week',
        'Free S Pen + case bundle. Pre-book at any Tamrakar Complex store.',
        'Samsung Deal',
        '/products?brand=Samsung',
        'https://images.unsplash.com/photo-1655386364549-a0f6c7f0a82e?w=400&q=80',
        4,
        true
      );
  END IF;
END $$;
