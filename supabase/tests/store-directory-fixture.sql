-- Extra legacy view columns absent from the generated fixture snapshot.
ALTER TABLE public.store_products ADD COLUMN IF NOT EXISTS price_sale numeric;
INSERT INTO public.stores(id,name,slug,seo_slug,status,public_status,is_active,is_verified,is_featured) VALUES
 ('00000000-0000-0000-0000-000000008101','Demo Store 0082 - New Road','demo-store-0082','demo-store-0082','active','published',true,true,true),
 ('00000000-0000-0000-0000-000000008102','Registered fixture shop','registered-fixture-shop','registered-fixture-shop','active','published',true,false,false);
INSERT INTO public.store_products(id,store_id,title,status,stock_quantity,price) VALUES
 ('00000000-0000-0000-0000-000000008201','00000000-0000-0000-0000-000000008101','Demo stock','active',3,1000),
 ('00000000-0000-0000-0000-000000008202','00000000-0000-0000-0000-000000008102','Real stock fixture','active',3,1000);
INSERT INTO public.sell_listings(id,title,status,store_id,category,listing_type) VALUES
 ('00000000-0000-0000-0000-000000008301','Private seller fixture','active',NULL,'mobile','sell'),
 ('00000000-0000-0000-0000-000000008302','Watch seller fixture','active',NULL,'watch','sell');
