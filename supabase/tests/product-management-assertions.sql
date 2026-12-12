\o /dev/null
SELECT set_config('request.jwt.claim.role','authenticated',false);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
INSERT INTO public.products(id,name,slug,category,price,in_stock,store_id) VALUES
 ('00000000-0000-0000-0000-000000009101','Platform fixture','platform-fixture','Smartphones','Rs. 1,000',false,NULL),
 ('00000000-0000-0000-0000-000000009102','Store fixture','store-fixture','Smartphones','Rs. 2,000',false,'00000000-0000-0000-0000-000000000101');
SELECT public.test_assert('product price is normalized on creation',(SELECT price_value=1000 FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
SELECT public.test_assert('product creation is audited',EXISTS(SELECT 1 FROM public.audit_logs WHERE action='PRODUCT_INSERT' AND target_id='00000000-0000-0000-0000-000000009101'));
SELECT public.test_reject('product negative price rejected',$q$UPDATE public.products SET price='Rs. -500' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SELECT public.test_reject('product array specs rejected',$q$UPDATE public.products SET specs='[]' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SELECT public.test_reject('product missing content cannot enable stock',$q$UPDATE public.products SET in_stock=true WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SELECT public.test_reject('product unsafe video rejected',$q$UPDATE public.products SET video_url='javascript:alert(1)' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
CREATE TEMP TABLE previous_product_version AS SELECT updated_at FROM public.products WHERE id='00000000-0000-0000-0000-000000009101';
UPDATE public.products SET price='Rs. 1,500',price_value=1 WHERE id='00000000-0000-0000-0000-000000009101';
SELECT public.test_assert('product server owns numeric price',(SELECT price_value=1500 FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
SELECT public.test_assert('product version changes after update',(SELECT p.updated_at>v.updated_at FROM public.products p CROSS JOIN previous_product_version v WHERE p.id='00000000-0000-0000-0000-000000009101'));
WITH attempted AS (UPDATE public.products SET name='Stale update' WHERE id='00000000-0000-0000-0000-000000009101' AND updated_at=(SELECT updated_at FROM previous_product_version) RETURNING id)
SELECT public.test_assert('product stale version does not overwrite',(SELECT count(*)=0 FROM attempted));
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_reject('customer cannot rewrite platform product',$q$UPDATE public.products SET name='Forged' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SET ROLE authenticated;
INSERT INTO public.product_reviews(id,product_id,user_id,rating) VALUES
 ('00000000-0000-0000-0000-000000009201','00000000-0000-0000-0000-000000009101',auth.uid(),4),
 ('00000000-0000-0000-0000-000000009202','00000000-0000-0000-0000-000000009101',auth.uid(),5);
SELECT public.test_assert('customer reviews update derived totals',(SELECT rating=4.5 AND reviews_count=2 FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
INSERT INTO public.product_reviews(id,product_id,user_id,rating) VALUES
 ('00000000-0000-0000-0000-000000009203','00000000-0000-0000-0000-000000009101',auth.uid(),4);
SELECT public.test_assert('derived rating respects column precision',(SELECT rating=4.3 AND reviews_count=3 FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
DELETE FROM public.product_reviews WHERE id='00000000-0000-0000-0000-000000009203';
UPDATE public.product_reviews SET rating=3 WHERE id='00000000-0000-0000-0000-000000009202';
SELECT public.test_assert('customer review edits refresh totals',(SELECT rating=3.5 AND reviews_count=2 FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
DELETE FROM public.product_reviews WHERE product_id='00000000-0000-0000-0000-000000009101';
SELECT public.test_assert('removing reviews clears derived totals',(SELECT rating=0 AND reviews_count=0 FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
SELECT public.test_reject('customer cannot directly forge review totals',$q$UPDATE public.products SET rating=5,reviews_count=100 WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SELECT public.test_reject('customer cannot directly write even correct review totals',$q$UPDATE public.products SET rating=0,reviews_count=0 WHERE id='00000000-0000-0000-0000-000000009101'$q$);
RESET ROLE;
SELECT public.test_assert('obsolete review-count stock trigger removed',NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.order_items'::regclass AND tgname='trg_deduct_stock_on_order'));
CREATE FUNCTION public.test_nested_product_forgery() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN
 UPDATE public.products SET name='Forged inside trigger',rating=0,reviews_count=0 WHERE id=NEW.product_id;
 RETURN NEW;
END; $$;
CREATE TRIGGER zz_test_nested_product_forgery AFTER INSERT ON public.product_reviews FOR EACH ROW EXECUTE FUNCTION public.test_nested_product_forgery();
SET ROLE authenticated;
SELECT public.test_reject('nested trigger cannot bypass product permissions',$q$INSERT INTO public.product_reviews(product_id,user_id,rating) VALUES('00000000-0000-0000-0000-000000009101',auth.uid(),5)$q$);
RESET ROLE;
DROP TRIGGER zz_test_nested_product_forgery ON public.product_reviews;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
UPDATE public.products SET name='Owner edited' WHERE id='00000000-0000-0000-0000-000000009102';
SELECT public.test_assert('owner can edit own store product',(SELECT name='Owner edited' FROM public.products WHERE id='00000000-0000-0000-0000-000000009102'));
SELECT public.test_reject('store owner cannot edit platform product',$q$UPDATE public.products SET name='Forged' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SELECT public.test_reject('store owner cannot transfer product',$q$UPDATE public.products SET store_id=NULL WHERE id='00000000-0000-0000-0000-000000009102'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SELECT public.test_reject('store team without product permission denied',$q$UPDATE public.products SET name='Forged' WHERE id='00000000-0000-0000-0000-000000009102'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',false);
SELECT public.test_reject('staff without product action denied',$q$UPDATE public.products SET name='Forged' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
RESET ROLE;
DELETE FROM public.staff_permissions WHERE staff_user_id='00000000-0000-0000-0000-000000000005' AND module_key='products';
INSERT INTO public.staff_permissions(staff_user_id,module_key,can_view,can_edit,can_create,can_delete) VALUES('00000000-0000-0000-0000-000000000005','products',true,true,false,false);
SET ROLE authenticated;
UPDATE public.products SET name='Staff edited' WHERE id='00000000-0000-0000-0000-000000009101';
SELECT public.test_assert('authorized staff edit succeeds',(SELECT name='Staff edited' FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'));
SELECT public.test_reject('edit permission does not grant deletion',$q$DELETE FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'$q$);
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
-- A legacy cascading FK must not remove related history.
CREATE TABLE public.test_product_references(product_id uuid REFERENCES public.products(id) ON DELETE CASCADE);
INSERT INTO public.test_product_references VALUES('00000000-0000-0000-0000-000000009101');
SELECT public.test_reject('product references survive attempted cascading delete',$q$DELETE FROM public.products WHERE id='00000000-0000-0000-0000-000000009101'$q$);
SELECT public.test_assert('product reference retained',(SELECT count(*)=1 FROM public.test_product_references));
DELETE FROM public.products WHERE id='00000000-0000-0000-0000-000000009102';
SELECT public.test_assert('unreferenced product deletion audited',EXISTS(SELECT 1 FROM public.audit_logs WHERE action='PRODUCT_DELETE' AND target_id='00000000-0000-0000-0000-000000009102'));
INSERT INTO public.products(id,name,slug,category,price,in_stock,store_id,brand,description,image,reviews_count) VALUES
 ('00000000-0000-0000-0000-000000009103','Checkout fixture','checkout-fixture','Smartphones','Rs. 2,000',true,'00000000-0000-0000-0000-000000000101','Test','Test device','/device.png',0);
INSERT INTO public.store_products(id,store_id,title,price,stock,stock_quantity,status) VALUES
 ('00000000-0000-0000-0000-000000009601','00000000-0000-0000-0000-000000000101','Stock fixture',1000,3,3,'active');
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SET ROLE authenticated;
SELECT public.create_order_atomic_v2('cod','{}','{"name":"Customer","phone":"9800000001"}','[{"source_type":"product","product_id":"00000000-0000-0000-0000-000000009103","quantity":1},{"source_type":"store_product","store_product_id":"00000000-0000-0000-0000-000000009601","quantity":1}]',NULL,'product-guard-checkout-1');
SELECT public.test_assert('customer checkout works with product guard',(SELECT total_amount=3000 FROM public.orders WHERE checkout_idempotency_key='product-guard-checkout-1'));
SELECT public.test_assert('checkout does not treat review totals as inventory',(SELECT in_stock AND reviews_count=0 FROM public.products WHERE id='00000000-0000-0000-0000-000000009103'));
SELECT public.test_assert('checkout reserves stock once with legacy trigger removed',(SELECT stock_quantity=2 AND stock=2 FROM public.store_products WHERE id='00000000-0000-0000-0000-000000009601'));
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','',false);
SELECT set_config('request.jwt.claim.role','anon',false);
SELECT public.test_reject('anonymous product write denied',$q$UPDATE public.products SET name='Anon' WHERE id='00000000-0000-0000-0000-000000009101'$q$);
\o
SELECT count(*) AS passed_including_product_management FROM public.test_results;
