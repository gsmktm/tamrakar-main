-- Disposable database only. Fixed identifiers make failed cases reproducible.
\set ON_ERROR_STOP on
\o /dev/null
INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
 ('00000000-0000-0000-0000-000000000001','customer@example.test',now()),
 ('00000000-0000-0000-0000-000000000002','admin@example.test',now()),
 ('00000000-0000-0000-0000-000000000003','owner@example.test',now()),
 ('00000000-0000-0000-0000-000000000004','other@example.test',now()),
 ('00000000-0000-0000-0000-000000000005','staff@example.test',now());
INSERT INTO public.user_roles(user_id,role) VALUES
 ('00000000-0000-0000-0000-000000000002','suadmin'),
 ('00000000-0000-0000-0000-000000000005','staffadmin');
INSERT INTO public.store_packages(id,slug,name,price,yearly_price,is_active,repair_enabled,exchange_enabled) VALUES
 ('00000000-0000-0000-0000-000000000011','free','Free',0,0,true,false,false),
 ('00000000-0000-0000-0000-000000000012','silver','Silver',1000,10000,true,true,true),
 ('00000000-0000-0000-0000-000000000013','gold','Gold',2000,20000,true,true,true);
INSERT INTO public.stores(id,name,slug,owner_id,status,public_status,package_id,package_slug,subscription_status,subscription_start_date,subscription_end_date) VALUES
 ('00000000-0000-0000-0000-000000000101','Primary store','primary','00000000-0000-0000-0000-000000000003','active','published','00000000-0000-0000-0000-000000000012','silver','active',now()-interval '10 days',now()+interval '20 days'),
 ('00000000-0000-0000-0000-000000000102','Other store','other','00000000-0000-0000-0000-000000000004','active','published','00000000-0000-0000-0000-000000000011','free','active',NULL,NULL);
INSERT INTO public.store_subscriptions(id,store_id,package_id,status,is_enabled,billing_cycle,start_date,end_date) VALUES
 ('00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000012','active',true,'monthly',now()-interval '10 days',now()+interval '20 days');
CREATE TEMP TABLE subscription_before AS SELECT * FROM public.store_subscriptions;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.test_reject('store owner cannot self-upgrade', $q$UPDATE public.stores SET package_slug='gold',package_id='00000000-0000-0000-0000-000000000013' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.test_reject('store owner cannot extend expiry', $q$UPDATE public.stores SET subscription_end_date=now()+interval '2 years' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.test_reject('store owner cannot verify their own store', $q$UPDATE public.stores SET is_verified=true WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.request_store_subscription_payment('00000000-0000-0000-0000-000000000101','silver','yearly','bank_transfer','TEST-RENEWAL');
SELECT public.test_assert('renewal invoice uses annual catalog price', (SELECT amount=10000 AND status='pending' FROM public.subscription_payments WHERE provider_transaction_id='TEST-RENEWAL'));
SELECT public.test_assert('pending renewal preserves paid period', (SELECT s.end_date=b.end_date AND s.start_date=b.start_date AND s.status='active' AND s.is_enabled AND s.package_id=b.package_id FROM public.store_subscriptions s JOIN subscription_before b USING(id)));
SELECT public.request_store_subscription_payment('00000000-0000-0000-0000-000000000101','silver','yearly','bank_transfer','TEST-RENEWAL');
SELECT public.test_assert('duplicate payment reference reuses invoice', (SELECT count(*)=1 FROM public.subscription_payments WHERE provider_transaction_id='TEST-RENEWAL'));
SELECT public.test_reject('reference cannot purchase a different tier', $q$SELECT public.request_store_subscription_payment('00000000-0000-0000-0000-000000000101','gold','yearly','bank_transfer','TEST-RENEWAL')$q$);
SELECT public.test_reject('another store subscription cannot be requested', $q$SELECT public.request_store_subscription_payment('00000000-0000-0000-0000-000000000102','silver','monthly','cash',NULL)$q$);
SELECT public.test_reject('owner cannot verify payment', $q$SELECT public.verify_store_subscription_payment(id) FROM public.subscription_payments WHERE provider_transaction_id='TEST-RENEWAL'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',false);
SELECT public.test_reject('staff without approval cannot verify payment', $q$SELECT public.verify_store_subscription_payment(id) FROM public.subscription_payments WHERE provider_transaction_id='TEST-RENEWAL'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
SELECT public.verify_store_subscription_payment(id) FROM public.subscription_payments WHERE provider_transaction_id='TEST-RENEWAL';
SELECT public.test_assert('renewal extends remaining time once', (SELECT s.end_date=b.end_date+interval '365 days' AND s.start_date=b.start_date FROM public.store_subscriptions s JOIN subscription_before b USING(id)));
SELECT public.verify_store_subscription_payment(id) FROM public.subscription_payments WHERE provider_transaction_id='TEST-RENEWAL';
SELECT public.test_assert('repeated approval does not extend twice', (SELECT s.end_date=b.end_date+interval '365 days' FROM public.store_subscriptions s JOIN subscription_before b USING(id)));
SELECT public.test_assert('browser cannot forge invoices', NOT has_table_privilege('authenticated','public.subscription_payments','INSERT') AND NOT has_table_privilege('authenticated','public.subscription_payments','UPDATE'));
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.request_store_subscription_payment('00000000-0000-0000-0000-000000000101','gold','monthly','bank_transfer','TEST-REJECT');
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
SELECT public.reject_store_subscription_payment(id,'Payment not received') FROM public.subscription_payments WHERE provider_transaction_id='TEST-REJECT';
SELECT public.test_reject('rejected invoice cannot activate a package', $q$SELECT public.verify_store_subscription_payment(id) FROM public.subscription_payments WHERE provider_transaction_id='TEST-REJECT'$q$);
SELECT public.test_assert('rejection leaves effective plan intact', (SELECT slug='silver' FROM public.store_os_package_for_store('00000000-0000-0000-0000-000000000101')));
UPDATE public.stores SET subscription_end_date=now()-interval '1 day' WHERE id='00000000-0000-0000-0000-000000000101';
SELECT public.test_assert('expired store receives free entitlements', (SELECT slug='free' FROM public.store_os_package_for_store('00000000-0000-0000-0000-000000000101')));
UPDATE public.stores SET subscription_end_date=now()+interval '1 year' WHERE id='00000000-0000-0000-0000-000000000101';

-- Restrictive policies must still protect a table with legacy permissive policies.
GRANT SELECT,INSERT ON public.test_results TO authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SET ROLE authenticated;
SELECT public.test_reject('customer cannot grant themself administrator', $q$INSERT INTO public.user_roles(user_id,role) VALUES('00000000-0000-0000-0000-000000000001','suadmin')$q$);
RESET ROLE;

-- Repairs: no operator approval, no repairing before consent, atomic quote changes.
INSERT INTO public.repair_requests(id,user_id,assigned_store_id,name,status,tracking_id,public_tracking_token,final_cost) VALUES
 ('00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000101','Customer','inspection','REP-TEST-1','11111111111111111111111111111111',NULL),
 ('00000000-0000-0000-0000-000000000302',NULL,'00000000-0000-0000-0000-000000000101','Guest','quote_pending','REP-TEST-2','22222222222222222222222222222222',500);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.test_reject('repair cannot skip quote approval', $q$SELECT public.update_repair_case('00000000-0000-0000-0000-000000000301','{"status":"repairing","final_cost":999}')$q$);
SELECT public.test_assert('invalid repair transition rolls back quote', (SELECT status='inspection' AND final_cost IS NULL FROM public.repair_requests WHERE id='00000000-0000-0000-0000-000000000301'));
SELECT public.update_repair_case('00000000-0000-0000-0000-000000000301','{"status":"quote_pending","final_cost":1200}');
SELECT public.test_reject('operator cannot approve customer quote', $q$SELECT public.update_repair_case('00000000-0000-0000-0000-000000000301','{"status":"quote_approved"}')$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SELECT public.test_reject('unrelated customer cannot approve repair', $q$SELECT public.respond_to_repair_quote('00000000-0000-0000-0000-000000000301',NULL,true,NULL)$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_reject('repair approval must include the displayed quote amount', $q$SELECT public.respond_to_repair_quote('00000000-0000-0000-0000-000000000301',NULL,true,NULL)$q$);
SELECT public.test_reject('stale repair quote cannot be approved', $q$SELECT public.respond_to_repair_quote('00000000-0000-0000-0000-000000000301',NULL,true,NULL,1000)$q$);
SELECT public.respond_to_repair_quote('00000000-0000-0000-0000-000000000301',NULL,true,'Approved agreed price',1200);
SELECT public.test_assert('customer consent records quoted amount', (SELECT status='quote_approved' AND final_cost=1200 FROM public.repair_requests WHERE id='00000000-0000-0000-0000-000000000301'));
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.test_reject('approved price cannot silently increase', $q$SELECT public.update_repair_case('00000000-0000-0000-0000-000000000301','{"status":"repairing","final_cost":1800}')$q$);
SELECT public.update_repair_case('00000000-0000-0000-0000-000000000301','{"status":"repairing"}');
SELECT public.test_assert('approved repair can proceed', (SELECT status='repairing' AND final_cost=1200 FROM public.repair_requests WHERE id='00000000-0000-0000-0000-000000000301'));
SELECT set_config('request.jwt.claim.sub','',false);
SELECT public.test_reject('repair UUID plus wrong token grants no consent', $q$SELECT public.respond_to_repair_quote('00000000-0000-0000-0000-000000000302','WRONG-TOKEN',true,NULL)$q$);
SELECT public.respond_to_repair_quote(NULL,'22222222222222222222222222222222',true,NULL,500);
SELECT public.test_assert('guest approves with their exact secure token', (SELECT status='quote_approved' FROM public.repair_requests WHERE id='00000000-0000-0000-0000-000000000302'));

-- Exchanges: estimates are not offers; only the customer accepts an exact revision.
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.submit_exchange_request('00000000-0000-0000-0000-000000000101','Customer','9800000001','customer@example.test','{"model":"Test phone","brand":"Test"}','{}',600);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SELECT public.test_reject('unrelated store cannot inspect exchange', $q$SELECT public.update_exchange_workflow(id,'contacted',NULL,NULL) FROM public.exchange_requests$q$);
SET ROLE authenticated;
SELECT public.test_assert('unrelated store cannot read exchange', (SELECT count(*)=0 FROM public.exchange_requests));
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.update_exchange_workflow(id,'contacted',NULL,NULL) FROM public.exchange_requests;
SELECT public.update_exchange_workflow(id,'inspected',NULL,NULL) FROM public.exchange_requests;
SELECT public.update_exchange_workflow(id,'offered',800,'Inspected offer') FROM public.exchange_requests;
SELECT public.test_reject('store cannot accept their own offer for customer', $q$SELECT public.update_exchange_workflow(id,'accepted',NULL,NULL) FROM public.exchange_requests$q$);
SELECT public.update_exchange_workflow(id,'offered',900,'Revised inspected offer') FROM public.exchange_requests;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_reject('stale exchange offer cannot be accepted', $q$SELECT public.respond_to_exchange_offer(id,true,1) FROM public.exchange_requests$q$);
SELECT public.respond_to_exchange_offer(id,true,2) FROM public.exchange_requests;
SELECT public.test_assert('latest offer accepted by customer', (SELECT status='accepted' AND offered_value=900 AND offer_revision=2 FROM public.exchange_requests));
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.update_exchange_workflow(id,'completed',NULL,NULL) FROM public.exchange_requests;
SELECT public.test_assert('accepted exchange completes with audit', (SELECT status='completed' FROM public.exchange_requests) AND EXISTS(SELECT 1 FROM public.audit_logs WHERE action='EXCHANGE_COMPLETED'));

-- A gateway receipt must match the persisted attempt, amount and provider.
SELECT set_config('request.jwt.claim.sub','',false);
INSERT INTO public.orders(id,user_id,total_amount,payment_method,payment_status,order_status) VALUES
 ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000001',3000,'esewa','pending','pending_payment'),
 ('00000000-0000-0000-0000-000000000402','00000000-0000-0000-0000-000000000001',4000,'esewa','pending','pending_payment');
INSERT INTO public.order_items(order_id,store_id,quantity,unit_price,total_price) VALUES
 ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000101',1,1000,1000),
 ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000101',1,2000,2000),
 ('00000000-0000-0000-0000-000000000402','00000000-0000-0000-0000-000000000101',1,4000,4000);
INSERT INTO public.payments(order_id,provider,amount,status,provider_transaction_id) VALUES
 ('00000000-0000-0000-0000-000000000401','esewa',3000,'pending','RECEIPT-1'),
 ('00000000-0000-0000-0000-000000000402','esewa',4000,'pending','RECEIPT-2');
SELECT public.test_assert('browser cannot settle orders', NOT has_function_privilege('authenticated','public.settle_verified_order_payment(uuid,text,text,numeric,jsonb)','EXECUTE'));
SELECT public.test_reject('receipt reference must belong to order', $q$SELECT public.settle_verified_order_payment('00000000-0000-0000-0000-000000000401','esewa','RECEIPT-2',3000,'{}')$q$);
SELECT public.test_reject('receipt amount cannot be reduced', $q$SELECT public.settle_verified_order_payment('00000000-0000-0000-0000-000000000401','esewa','RECEIPT-1',30,'{}')$q$);
SELECT public.test_reject('receipt provider cannot be substituted', $q$SELECT public.settle_verified_order_payment('00000000-0000-0000-0000-000000000401','khalti','RECEIPT-1',3000,'{}')$q$);
SELECT public.settle_verified_order_payment('00000000-0000-0000-0000-000000000401','esewa','RECEIPT-1',3000,'{"status":"COMPLETE"}');
SELECT public.test_assert('valid receipt atomically settles order and payment', (SELECT payment_status='paid' FROM public.orders WHERE id='00000000-0000-0000-0000-000000000401') AND (SELECT status='completed' FROM public.payments WHERE provider_transaction_id='RECEIPT-1'));
SELECT public.test_assert('multiple items create one complete store commission', (SELECT count(*)=1 AND sum(gross_amount)=3000 AND sum(commission_amount)=300 AND sum(store_earning)=2700 FROM public.store_commissions WHERE order_id='00000000-0000-0000-0000-000000000401'));
SELECT public.settle_verified_order_payment('00000000-0000-0000-0000-000000000401','esewa','RECEIPT-1',3000,'{}');
SELECT public.test_assert('receipt replay does not duplicate payout', (SELECT count(*)=1 AND sum(amount)=2700 FROM public.test_payouts WHERE order_id='00000000-0000-0000-0000-000000000401'));
CREATE OR REPLACE FUNCTION public.create_order_payouts(p_order_id uuid) RETURNS void LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Test payout storage failure'; END $$;
SELECT public.test_reject('settlement fails if accounting cannot complete', $q$SELECT public.settle_verified_order_payment('00000000-0000-0000-0000-000000000402','esewa','RECEIPT-2',4000,'{}')$q$);
SELECT public.test_assert('failed accounting rolls back payment and order', (SELECT payment_status='pending' FROM public.orders WHERE id='00000000-0000-0000-0000-000000000402') AND (SELECT status='pending' FROM public.payments WHERE provider_transaction_id='RECEIPT-2') AND NOT EXISTS(SELECT 1 FROM public.store_commissions WHERE order_id='00000000-0000-0000-0000-000000000402'));

UPDATE public.store_order_fulfillments SET id=CASE order_id WHEN '00000000-0000-0000-0000-000000000401' THEN '00000000-0000-0000-0000-000000000501'::uuid ELSE '00000000-0000-0000-0000-000000000502'::uuid END;
INSERT INTO public.store_order_fulfillments(id,order_id,store_id,status) VALUES
 ('00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000101','pending'),
 ('00000000-0000-0000-0000-000000000502','00000000-0000-0000-0000-000000000402','00000000-0000-0000-0000-000000000101','pending') ON CONFLICT DO NOTHING;
SELECT public.test_reject('unpaid online order cannot ship', $q$UPDATE public.store_order_fulfillments SET status='confirmed' WHERE id='00000000-0000-0000-0000-000000000502'$q$);
SELECT public.test_reject('fulfillment cannot skip packing and shipping', $q$UPDATE public.store_order_fulfillments SET status='delivered' WHERE id='00000000-0000-0000-0000-000000000501'$q$);
SELECT public.test_reject('fulfillment cannot move to another store', $q$UPDATE public.store_order_fulfillments SET store_id='00000000-0000-0000-0000-000000000102' WHERE id='00000000-0000-0000-0000-000000000501'$q$);
UPDATE public.store_order_fulfillments SET status='confirmed' WHERE id='00000000-0000-0000-0000-000000000501';
UPDATE public.store_order_fulfillments SET status='packed' WHERE id='00000000-0000-0000-0000-000000000501';
UPDATE public.store_order_fulfillments SET status='shipped' WHERE id='00000000-0000-0000-0000-000000000501';
UPDATE public.store_order_fulfillments SET status='delivered' WHERE id='00000000-0000-0000-0000-000000000501';
SELECT public.test_assert('valid fulfillment records each milestone', (SELECT confirmed_at IS NOT NULL AND packed_at IS NOT NULL AND shipped_at IS NOT NULL AND delivered_at IS NOT NULL FROM public.store_order_fulfillments WHERE id='00000000-0000-0000-0000-000000000501'));

-- Onboarding binds ownership only to a confirmed matching account and preserves renewals.
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
INSERT INTO public.store_applications(id,store_name,email,phone,status,requested_package_slug,billing_cycle,user_id)
VALUES('00000000-0000-0000-0000-000000000701','Primary store','owner@example.test','9800000003','pending','gold','yearly','00000000-0000-0000-0000-000000000003');
UPDATE public.stores SET email='owner@example.test' WHERE id='00000000-0000-0000-0000-000000000101';
CREATE TEMP TABLE paid_before_review AS SELECT * FROM public.store_subscriptions WHERE store_id='00000000-0000-0000-0000-000000000101';
SELECT public.review_store_application('00000000-0000-0000-0000-000000000701','approved','Verified store identity','gold','yearly');
SELECT public.review_store_application('00000000-0000-0000-0000-000000000701','approved','Repeated click','gold','yearly');
SELECT public.test_assert('onboarding replay preserves current paid plan', (SELECT s.package_id=b.package_id AND s.end_date=b.end_date AND s.is_enabled FROM public.store_subscriptions s JOIN paid_before_review b USING(id)));
SELECT public.test_assert('owner membership has explicit management grants', EXISTS(SELECT 1 FROM public.store_admins WHERE store_id='00000000-0000-0000-0000-000000000101' AND 'orders'=ANY(permissions)));
INSERT INTO auth.users(id,email) VALUES('00000000-0000-0000-0000-000000000006','unconfirmed@example.test');
INSERT INTO public.store_applications(id,store_name,email,phone,status,requested_package_slug,billing_cycle,user_id)
VALUES('00000000-0000-0000-0000-000000000702','Unconfirmed shop','unconfirmed@example.test','9800000006','pending','free','monthly','00000000-0000-0000-0000-000000000006');
SELECT public.test_reject('unverified email cannot acquire store ownership', $q$SELECT public.approve_store_application('00000000-0000-0000-0000-000000000702')$q$);
SELECT public.test_assert('browser cannot overwrite subscription periods', NOT has_table_privilege('authenticated','public.store_subscriptions','UPDATE'));

-- Guest exchange claims are bound to a verified server-side account email.
SELECT set_config('request.jwt.claim.sub','',false);
SELECT public.submit_exchange_request(NULL,'Guest','9800000001','customer@example.test','{"model":"Guest phone"}','{}',600);
SELECT public.submit_exchange_request(NULL,'Unconfirmed','9800000006','unconfirmed@example.test','{"model":"Other phone"}','{}',600);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000006',false);
SELECT public.test_assert('unverified email cannot claim guest exchange', public.claim_my_exchange_requests()=0);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_assert('verified customer claims their guest exchange', public.claim_my_exchange_requests()=1);
SELECT public.test_assert('claiming guest exchange is idempotent', public.claim_my_exchange_requests()=0);

-- Session retries reuse the same persisted reference; a concurrent claim is denied.
SELECT set_config('request.jwt.claim.sub','',false);
INSERT INTO public.orders(id,user_id,total_amount,payment_method,payment_status,order_status)
VALUES('00000000-0000-0000-0000-000000000403','00000000-0000-0000-0000-000000000001',5000,'esewa','pending','pending_payment');
CREATE TEMP TABLE session_claim AS SELECT public.claim_order_payment_session('00000000-0000-0000-0000-000000000403','00000000-0000-0000-0000-000000000001','esewa') AS claim;
SELECT public.test_reject('concurrent session initialization does not create a second attempt', $q$SELECT public.claim_order_payment_session('00000000-0000-0000-0000-000000000403','00000000-0000-0000-0000-000000000001','esewa')$q$);
SELECT public.test_reject('different customer cannot start payment session', $q$SELECT public.claim_order_payment_session('00000000-0000-0000-0000-000000000403','00000000-0000-0000-0000-000000000004','esewa')$q$);
SELECT public.complete_order_payment_session((claim->>'payment_id')::uuid,(claim->>'claim_token')::uuid,claim->>'reference','{"success":true,"payment_url":"https://gateway.example.test"}','production') FROM session_claim;
SELECT public.test_assert('payment retry reuses saved session', (public.claim_order_payment_session('00000000-0000-0000-0000-000000000403','00000000-0000-0000-0000-000000000001','esewa')->'session'->>'success')='true');
SELECT public.test_assert('retry preserves one pending payment attempt', (SELECT count(*)=1 AND bool_and(status='pending') FROM public.payments WHERE order_id='00000000-0000-0000-0000-000000000403'));
SELECT public.test_assert('browser cannot create sessions directly', NOT has_function_privilege('authenticated','public.claim_order_payment_session(uuid,uuid,text)','EXECUTE'));

-- Authoritative prices and inventory: tampered client totals have no effect.
INSERT INTO public.store_products(id,store_id,title,price,stock,stock_quantity,status)
VALUES('00000000-0000-0000-0000-000000000601','00000000-0000-0000-0000-000000000101','Stocked phone',2000,3,3,'active');
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_reject('fractional checkout quantity is rejected', $q$SELECT public.create_order_atomic_v2('cod','{}','{"name":"Customer","phone":"9800000001"}','[{"source_type":"store_product","store_product_id":"00000000-0000-0000-0000-000000000601","quantity":1.5}]',NULL,'fractional-test-key-1')$q$);
SELECT public.test_reject('overselling does not reserve inventory', $q$SELECT public.create_order_atomic_v2('cod','{}','{"name":"Customer","phone":"9800000001"}','[{"source_type":"store_product","store_product_id":"00000000-0000-0000-0000-000000000601","quantity":4}]',NULL,'overselling-test-key1')$q$);
SELECT public.test_assert('rejected checkout preserves stock', (SELECT stock_quantity=3 FROM public.store_products WHERE id='00000000-0000-0000-0000-000000000601'));
SELECT public.create_order_atomic_v2('cod','{}','{"name":"Customer","phone":"9800000001"}','[{"source_type":"store_product","store_product_id":"00000000-0000-0000-0000-000000000601","quantity":2,"unit_price":1}]',NULL,'valid-checkout-test-1');
SELECT public.test_assert('server prices replace tampered client price', (SELECT total_amount=4000 AND order_status='confirmed' FROM public.orders WHERE checkout_idempotency_key='valid-checkout-test-1'));
SELECT public.test_assert('checkout reserves exact quantity and creates fulfillment', (SELECT stock_quantity=1 FROM public.store_products WHERE id='00000000-0000-0000-0000-000000000601') AND EXISTS(SELECT 1 FROM public.store_order_fulfillments f JOIN public.orders o ON o.id=f.order_id WHERE checkout_idempotency_key='valid-checkout-test-1'));
SELECT public.create_order_atomic_v2('cod','{}','{"name":"Customer","phone":"9800000001"}','[{"source_type":"store_product","store_product_id":"00000000-0000-0000-0000-000000000601","quantity":2}]',NULL,'valid-checkout-test-1');
SELECT public.test_assert('checkout retry does not reserve inventory twice', (SELECT stock_quantity=1 FROM public.store_products WHERE id='00000000-0000-0000-0000-000000000601') AND (SELECT count(*)=1 FROM public.orders WHERE checkout_idempotency_key='valid-checkout-test-1'));
SELECT public.test_assert('customer cannot forge paid order using table update', NOT has_table_privilege('authenticated','public.orders','UPDATE'));
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SELECT public.test_reject('other store cannot dispatch fulfillment', $q$SELECT public.transition_store_order_fulfillment(f.id,'pending','confirmed',NULL) FROM public.store_order_fulfillments f JOIN public.orders o ON o.id=f.order_id WHERE o.checkout_idempotency_key='valid-checkout-test-1'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
SELECT public.transition_order_status(id,'confirmed','cancelled') FROM public.orders WHERE checkout_idempotency_key='valid-checkout-test-1';
SELECT public.test_assert('cancelling unshipped cash order returns reserved stock', (SELECT stock_quantity=3 FROM public.store_products WHERE id='00000000-0000-0000-0000-000000000601'));
SELECT public.test_reject('cancellation replay cannot restock twice', $q$SELECT public.transition_order_status(id,'confirmed','cancelled') FROM public.orders WHERE checkout_idempotency_key='valid-checkout-test-1'$q$);
SELECT public.test_assert('failed cancellation replay leaves stock unchanged', (SELECT stock_quantity=3 FROM public.store_products WHERE id='00000000-0000-0000-0000-000000000601'));
-- Team permissions are canonical, owner-controlled, and bounded by the effective plan.
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
UPDATE public.store_packages SET staff_limit=1 WHERE slug='silver';
UPDATE public.store_packages SET staff_limit=0 WHERE slug='free';
INSERT INTO auth.users(id,email,email_confirmed_at) VALUES ('00000000-0000-0000-0000-000000000099','unverified@example.test',NULL);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.test_reject('owner cannot change store publication', $q$UPDATE public.stores SET public_status='draft' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.test_reject('owner cannot transfer store ownership', $q$UPDATE public.stores SET owner_id='00000000-0000-0000-0000-000000000004' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.test_reject('team account must have a verified email', $q$SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','unverified@example.test',ARRAY['orders'])$q$);
SELECT public.test_reject('unknown permission cannot grant platform access', $q$SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','customer@example.test',ARRAY['suadmin'])$q$);
SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','CUSTOMER@example.test',ARRAY['orders']);
SELECT public.test_assert('team member receives exact store permission', (SELECT permissions=ARRAY['orders'] AND status='active' FROM public.store_admins WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000001'));
SELECT public.test_assert('team onboarding grants store panel role only', (SELECT count(*)=1 AND bool_and(role='storeadmin') FROM public.user_roles WHERE user_id='00000000-0000-0000-0000-000000000001'));
SELECT public.test_assert('owner can read effective team plan', (public.get_store_team('00000000-0000-0000-0000-000000000101')->>'staff_limit')::integer=1);
SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','customer@example.test',ARRAY['leads','products']);
SELECT public.test_assert('editing access does not consume another seat', (SELECT count(*)=1 AND bool_and(permissions @> ARRAY['leads','products']) FROM public.store_admins WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000001'));
SELECT public.test_reject('adding above plan capacity fails', $q$SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','other@example.test',ARRAY['orders'])$q$);
SELECT public.test_assert('rejected team add creates no membership or role', NOT EXISTS(SELECT 1 FROM public.store_admins WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000004') AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id='00000000-0000-0000-0000-000000000004' AND role='storeadmin'));
INSERT INTO public.store_admins(store_id,user_id,role,status,permissions) VALUES('00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000004','staff','inactive',ARRAY['orders']);
SELECT public.test_reject('reactivation cannot bypass plan capacity', $q$UPDATE public.store_admins SET status='active' WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000004'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_reject('team member cannot increase their own permissions', $q$SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','customer@example.test',ARRAY['settings','payouts'])$q$);
SELECT public.test_reject('team member cannot read private owner roster', $q$SELECT public.get_store_team('00000000-0000-0000-0000-000000000101')$q$);
SELECT public.test_reject('team member cannot remove another membership', $q$SELECT public.remove_store_team_member('00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000001')$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.remove_store_team_member('00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000001');
SELECT public.test_assert('removal revokes membership and is audited', NOT EXISTS(SELECT 1 FROM public.store_admins WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000001') AND EXISTS(SELECT 1 FROM public.audit_logs WHERE action='STORE_TEAM_ACCESS_REMOVED'));
SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','other@example.test',ARRAY['orders']);
SELECT public.test_assert('removed seat can be reused by another verified account', EXISTS(SELECT 1 FROM public.store_admins WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000004'));
SELECT public.test_reject('owner membership cannot be changed in team flow', $q$SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','owner@example.test',ARRAY['orders'])$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SELECT public.test_reject('free plan cannot add paid team access', $q$SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000102','customer@example.test',ARRAY['orders'])$q$);
SELECT set_config('request.jwt.claim.sub','',false);
SELECT public.test_reject('anonymous visitor cannot read team roster', $q$SELECT public.get_store_team('00000000-0000-0000-0000-000000000101')$q$);
-- Editing profile fields is scoped to the selected store and its module grants.
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SELECT public.test_reject('order-only member cannot change store contacts', $q$UPDATE public.stores SET phone='9800000011' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.test_reject('order-only member cannot change store branding', $q$UPDATE public.stores SET logo_url='https://example.test/logo.png' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.set_store_team_member('00000000-0000-0000-0000-000000000101','other@example.test',ARRAY['settings']);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
UPDATE public.stores SET phone='9800000012',opening_hours_text='10:00–18:00' WHERE id='00000000-0000-0000-0000-000000000101';
SELECT public.test_assert('settings member updates permitted store fields', (SELECT phone='9800000012' AND opening_hours_text='10:00–18:00' FROM public.stores WHERE id='00000000-0000-0000-0000-000000000101'));
SELECT public.test_reject('settings does not grant branding access', $q$UPDATE public.stores SET logo_url='https://example.test/logo.png' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SELECT public.test_reject('owning one store does not grant another store settings', $q$UPDATE public.stores SET phone='9800000013' WHERE id='00000000-0000-0000-0000-000000000102'$q$);
UPDATE public.stores SET logo_url='https://example.test/owner-logo.png' WHERE id='00000000-0000-0000-0000-000000000101';
SELECT public.test_assert('owner retains branding control', (SELECT logo_url='https://example.test/owner-logo.png' FROM public.stores WHERE id='00000000-0000-0000-0000-000000000101'));
-- Public knowledge articles must never share a table with private repair-case diagnoses.
INSERT INTO public.repair_diagnostic_guides(id,symptom_id,title,severity,symptom_description,solution_description,is_active) VALUES
 ('00000000-0000-0000-0000-000000000901','battery','Published advice','low','Battery drains','Arrange an inspection',true),
 ('00000000-0000-0000-0000-000000000902','power','Draft advice','medium','Will not start','Unpublished instructions',false);
GRANT SELECT,INSERT ON public.test_results TO anon;
SELECT set_config('request.jwt.claim.sub','',false);
SET ROLE anon;
SELECT public.test_assert('public diagnostics expose only published advice', (SELECT count(*)=1 AND bool_and(is_active) FROM public.repair_diagnostic_guides));
SELECT public.test_reject('visitors cannot publish diagnostic advice', $q$INSERT INTO public.repair_diagnostic_guides(symptom_id,title,severity,symptom_description,solution_description,is_active) VALUES('power','Injected','low','Test','Test',true)$q$);
RESET ROLE;
SELECT public.test_reject('unsupported symptom categories are rejected', $q$INSERT INTO public.repair_diagnostic_guides(symptom_id,title,severity,symptom_description,solution_description) VALUES('invented','Bad category','low','Test','Test')$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',false);
SET ROLE authenticated;
SELECT public.test_assert('unassigned staff cannot read draft advice', (SELECT count(*)=1 FROM public.repair_diagnostic_guides));
SELECT public.test_reject('unassigned staff cannot create repair advice', $q$INSERT INTO public.repair_diagnostic_guides(symptom_id,title,severity,symptom_description,solution_description) VALUES('power','Unauthorized','low','Test','Test')$q$);
RESET ROLE;
INSERT INTO public.staff_permissions(staff_user_id,module_key,can_view,can_create,can_edit,can_delete)
VALUES('00000000-0000-0000-0000-000000000005','repair_requests',true,true,true,false);
SET ROLE authenticated;
SELECT public.test_assert('authorized repair staff can inspect draft advice', (SELECT count(*)=2 FROM public.repair_diagnostic_guides));
UPDATE public.repair_diagnostic_guides SET title='Reviewed advice' WHERE id='00000000-0000-0000-0000-000000000902';
SELECT public.test_assert('repair editor can save advice', (SELECT title='Reviewed advice' FROM public.repair_diagnostic_guides WHERE id='00000000-0000-0000-0000-000000000902'));
DELETE FROM public.repair_diagnostic_guides WHERE id='00000000-0000-0000-0000-000000000902';
SELECT public.test_assert('edit permission does not grant advice deletion', EXISTS(SELECT 1 FROM public.repair_diagnostic_guides WHERE id='00000000-0000-0000-0000-000000000902'));
INSERT INTO public.repair_tools(id,name,seo_title,seo_description) VALUES('00000000-0000-0000-0000-000000000903','Driver','Precision driver','Catalog SEO');
SELECT public.test_assert('repair tool editor persists actual SEO columns', EXISTS(SELECT 1 FROM public.repair_tools WHERE seo_title='Precision driver' AND seo_description='Catalog SEO'));
RESET ROLE;
-- Deliberately broad legacy policies demonstrate that restrictive publication checks still apply.
CREATE POLICY legacy_read_guides ON public.repair_guides FOR SELECT USING(true);
CREATE POLICY legacy_read_steps ON public.repair_steps FOR SELECT USING(true);
CREATE POLICY legacy_read_tools ON public.repair_guide_tools FOR SELECT USING(true);
GRANT SELECT ON public.repair_guides,public.repair_steps,public.repair_guide_tools TO anon;
INSERT INTO public.repair_guides(id,device_id,title,slug,published) VALUES
 ('00000000-0000-0000-0000-000000000904','00000000-0000-0000-0000-000000000910','Draft guide','draft',false),
 ('00000000-0000-0000-0000-000000000905','00000000-0000-0000-0000-000000000910','Public guide','public',true);
INSERT INTO public.repair_steps(guide_id,step_number,content) VALUES
 ('00000000-0000-0000-0000-000000000904',1,'Private draft instructions'),
 ('00000000-0000-0000-0000-000000000905',1,'Published instructions');
INSERT INTO public.repair_guide_tools(guide_id,tool_id) VALUES
 ('00000000-0000-0000-0000-000000000904','00000000-0000-0000-0000-000000000903'),
 ('00000000-0000-0000-0000-000000000905','00000000-0000-0000-0000-000000000903');
SELECT set_config('request.jwt.claim.sub','',false);
SET ROLE anon;
SELECT public.test_assert('unpublished guide remains private despite legacy policy', (SELECT count(*)=1 AND bool_and(published) FROM public.repair_guides));
SELECT public.test_assert('unpublished guide steps are private', (SELECT count(*)=1 AND bool_and(content='Published instructions') FROM public.repair_steps));
SELECT public.test_assert('unpublished guide tool links are private', (SELECT count(*)=1 AND bool_and(guide_id='00000000-0000-0000-0000-000000000905') FROM public.repair_guide_tools));
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',false);
SET ROLE authenticated;
SELECT public.test_assert('repair staff can edit unpublished guide contents', (SELECT count(*)=2 FROM public.repair_steps));
RESET ROLE;
-- Sell intake is atomic and a retry can acknowledge only the exact original request.
SELECT set_config('request.jwt.claim.sub','',false);
CREATE TEMP TABLE sell_input(details jsonb);
INSERT INTO sell_input VALUES('{"brand":"Test","model":"Test phone","condition":"used","storage":"128GB","defects":[],"age_months":12,"quoted_value":15000,"customer_name":"Test seller","customer_phone":"9800000001","customer_email":"seller@example.test","inspection_details":{"battery_health":90}}');
GRANT SELECT ON sell_input TO anon,authenticated;
SET ROLE anon;
SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000951',details) FROM sell_input;
SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000951',details) FROM sell_input;
SELECT public.test_reject('sell retry cannot change recipient or quote', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000951',details||'{"quoted_value":99999}') FROM sell_input$q$);
SELECT public.test_reject('guest cannot read private sell receipts', $q$SELECT * FROM public.sell_lead_receipts$q$);
RESET ROLE;
SELECT public.test_assert('sell replay creates one intake and one history record', (SELECT count(*)=1 FROM public.sell_phone_leads) AND (SELECT count(*)=1 FROM public.leads_quotes));
SELECT public.test_assert('guest identity and provisional estimate are preserved', (SELECT user_id IS NULL AND quoted_value=15000 AND status='new' FROM public.sell_phone_leads));
SELECT public.test_assert('direct intake inserts cannot bypass atomic validation', NOT has_table_privilege('anon','public.sell_phone_leads','INSERT') AND NOT has_table_privilege('authenticated','public.sell_phone_leads','INSERT'));
SELECT public.test_reject('sell intake rejects invalid customer details', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000952',details||'{"customer_phone":"bad"}') FROM sell_input$q$);
SELECT public.test_reject('sell intake rejects negative estimates', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000952',details||'{"quoted_value":-1}') FROM sell_input$q$);
SELECT public.test_reject('sell intake rejects invalid defect shape', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000952',details||'{"defects":[{"bad":true}]}') FROM sell_input$q$);
SELECT public.test_reject('sell intake rejects free or unavailable target stores', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000952',details||'{"assigned_store_id":"00000000-0000-0000-0000-000000000102"}') FROM sell_input$q$);
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_reject('sell receipt cannot be reused by another identity', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000951',details) FROM sell_input$q$);
SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000953',details||'{"user_id":"00000000-0000-0000-0000-000000000002"}') FROM sell_input;
SELECT public.test_assert('sell request owner comes from authenticated session', (SELECT user_id='00000000-0000-0000-0000-000000000001' FROM public.sell_phone_leads WHERE submission_key='00000000-0000-4000-8000-000000000953'));
CREATE FUNCTION public.fail_sell_history() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Simulated history persistence failure'; END; $$;
CREATE TRIGGER fail_sell_history BEFORE INSERT ON public.leads_quotes FOR EACH ROW EXECUTE FUNCTION public.fail_sell_history();
SELECT public.test_reject('sell intake fails if history cannot persist', $q$SELECT public.submit_sell_phone_lead('00000000-0000-4000-8000-000000000954',details) FROM sell_input$q$);
SELECT public.test_assert('failed history rolls back intake and retry receipt', NOT EXISTS(SELECT 1 FROM public.sell_phone_leads WHERE submission_key='00000000-0000-4000-8000-000000000954') AND NOT EXISTS(SELECT 1 FROM public.sell_lead_receipts WHERE submission_key='00000000-0000-4000-8000-000000000954'));
DROP TRIGGER fail_sell_history ON public.leads_quotes;
-- Null identity must not be mistaken for a trusted server write.
SELECT set_config('request.jwt.claim.sub','',false);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.stores,public.store_admins TO anon;
SET ROLE anon;
SELECT public.test_reject('anonymous store insert cannot impersonate a backend job', $q$INSERT INTO public.stores(name,slug,status,public_status) VALUES('Anonymous forgery','forged-store','active','published')$q$);
SELECT public.test_reject('anonymous profile update cannot impersonate a backend job', $q$UPDATE public.stores SET phone='9800000099' WHERE id='00000000-0000-0000-0000-000000000101'$q$);
SELECT public.test_reject('anonymous membership changes cannot impersonate a backend job', $q$UPDATE public.store_admins SET permissions=ARRAY['payouts'] WHERE store_id='00000000-0000-0000-0000-000000000101' AND user_id='00000000-0000-0000-0000-000000000004'$q$);
RESET ROLE;
REVOKE INSERT,UPDATE,DELETE ON public.stores,public.store_admins FROM anon;
-- The former public troubleshooting table now contains private case records.
CREATE POLICY old_public_diagnostics ON public.repair_diagnostics FOR SELECT USING(true);
INSERT INTO public.repair_diagnostics(repair_request_id,symptom,diagnosis) VALUES('00000000-0000-0000-0000-000000000301','Private case symptom','Internal technician diagnosis');
SET ROLE anon;
SELECT public.test_reject('anonymous visitors cannot read private case diagnoses', $q$SELECT * FROM public.repair_diagnostics$q$);
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SET ROLE authenticated;
SELECT public.test_assert('public customers cannot read internal case diagnoses', (SELECT count(*)=0 FROM public.repair_diagnostics));
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SET ROLE authenticated;
SELECT public.test_assert('store settings access does not expose case diagnoses', (SELECT count(*)=0 FROM public.repair_diagnostics));
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
SET ROLE authenticated;
SELECT public.test_assert('assigned repair store can read case diagnoses', (SELECT count(*)=1 FROM public.repair_diagnostics));
RESET ROLE;
-- New homepage promotion and financing contracts.
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
INSERT INTO public.festival_offers(id,title,image_url,link_url,festival_type,placement,is_active,starts_at,ends_at,token_reward)
VALUES ('00000000-0000-0000-0000-000000000801','Reviewed festival offer','/marketplace/hero.webp','/deals','tihar','homepage_mid',true,now()-interval '1 hour',now()+interval '1 day',0);
SELECT public.test_assert('sample festival discounts are not published', (SELECT count(*)=0 FROM public.festival_offers WHERE is_active AND utm_campaign IS NOT NULL));
SELECT public.test_reject('click loyalty rewards cannot be enabled', $q$UPDATE public.festival_offers SET token_reward=100 WHERE id='00000000-0000-0000-0000-000000000801'$q$);
SELECT public.test_reject('campaign end must follow start', $q$UPDATE public.festival_offers SET ends_at=starts_at-interval '1 minute' WHERE id='00000000-0000-0000-0000-000000000801'$q$);
SELECT set_config('request.jwt.claim.sub','',false);
SET ROLE anon;
SELECT public.test_assert('public sees only reviewed active campaign', (SELECT count(*)=1 FROM public.festival_offers));
SELECT public.track_festival_offer_impression('00000000-0000-0000-0000-000000000801','00000000-0000-0000-0000-000000000002','session-test-123','/','homepage_mid');
SELECT public.track_festival_offer_impression('00000000-0000-0000-0000-000000000801',NULL,'session-test-123','/','homepage_mid');
SELECT public.track_festival_offer_click('00000000-0000-0000-0000-000000000801','00000000-0000-0000-0000-000000000002','session-test-123','/','homepage_mid','https://attacker.test');
SELECT public.track_festival_offer_click('00000000-0000-0000-0000-000000000801',NULL,'session-test-123','/','homepage_mid',NULL);
SELECT public.test_reject('visitors cannot forge campaign analytics rows', $q$INSERT INTO public.festival_offer_clicks(offer_id) VALUES('00000000-0000-0000-0000-000000000801')$q$);
RESET ROLE;
SELECT public.test_assert('impressions are deduplicated per campaign session', (SELECT current_impressions=1 FROM public.festival_offers WHERE id='00000000-0000-0000-0000-000000000801'));
SELECT public.test_assert('clicks ignore caller identity destination and rewards', (SELECT count(*)=1 AND bool_and(user_id IS NULL AND link_url='/deals' AND token_amount=0 AND NOT token_awarded) FROM public.festival_offer_clicks));
UPDATE public.festival_offers SET ends_at=now()-interval '1 minute' WHERE id='00000000-0000-0000-0000-000000000801';
SET ROLE anon;
SELECT public.test_assert('expired campaign disappears from public query', (SELECT count(*)=0 FROM public.festival_offers));
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
INSERT INTO public.emi_plans(id,bank_name,duration_months,interest_rate,processing_fee,status,min_price,max_price,down_payment_pct,terms_verified)
VALUES ('00000000-0000-0000-0000-000000000811','Test plan',12,0,500,'active',20000,200000,20,true),('00000000-0000-0000-0000-000000000812','Unreviewed plan',12,0,0,'active',0,200000,0,false);
SELECT set_config('request.jwt.claim.sub','',false);
SET ROLE anon;
SELECT public.test_assert('unverified bank terms stay private', (SELECT count(*)=1 FROM public.emi_plans));
SELECT public.test_reject('anonymous EMI inquiry requires sign in', $q$SELECT public.submit_emi_application('00000000-0000-0000-0000-000000000821','00000000-0000-0000-0000-000000000811','Test Customer','9800000000','Device',120000,24000,true)$q$);
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
SET ROLE authenticated;
SELECT public.submit_emi_application('00000000-0000-0000-0000-000000000821','00000000-0000-0000-0000-000000000811','Test Customer','9800000000','Device',120000,24000,true);
SELECT public.submit_emi_application('00000000-0000-0000-0000-000000000821','00000000-0000-0000-0000-000000000811','Test Customer','9800000000','Device',120000,24000,true);
SELECT public.test_assert('EMI retry saves one inquiry and calculates fees server side',(SELECT count(*)=1 AND bool_and(monthly_estimate=8000 AND total_estimate=120500) FROM public.emi_applications));
SELECT public.test_reject('EMI inquiry requires consent', $q$SELECT public.submit_emi_application(gen_random_uuid(),'00000000-0000-0000-0000-000000000811','Test Customer','9800000000','Device',120000,24000,false)$q$);
SELECT public.test_reject('EMI enforces minimum deposit', $q$SELECT public.submit_emi_application(gen_random_uuid(),'00000000-0000-0000-0000-000000000811','Test Customer','9800000000','Device',120000,100,true)$q$);
SELECT public.test_reject('EMI rejects unverified plans', $q$SELECT public.submit_emi_application(gen_random_uuid(),'00000000-0000-0000-0000-000000000812','Test Customer','9800000000','Device',120000,24000,true)$q$);
SELECT public.test_assert('financial snapshots remain immutable even for inquiry operators', NOT has_column_privilege('authenticated','public.emi_applications','total_estimate','UPDATE'));
SELECT public.test_reject('customers cannot rewrite saved financial estimate', $q$UPDATE public.emi_applications SET total_estimate=1$q$);
RESET ROLE;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
SET ROLE authenticated;
SELECT public.test_assert('other customers cannot read financing contact data',(SELECT count(*)=0 FROM public.emi_applications));
WITH changed AS(UPDATE public.emi_applications SET status='closed' RETURNING id) SELECT public.test_assert('other customers cannot change financing workflow',count(*)=0) FROM changed;
RESET ROLE;

\o
SELECT count(*) AS passed FROM public.test_results;
SELECT name FROM public.test_results ORDER BY name;
