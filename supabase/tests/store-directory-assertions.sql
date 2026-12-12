\o /dev/null
SELECT public.test_assert('demo store archived without deleting its history',(SELECT public_status='draft' AND is_active=false AND is_verified=false AND is_featured=false FROM public.stores WHERE id='00000000-0000-0000-0000-000000008101'));
SELECT public.test_assert('registered store publication preserved',(SELECT public_status='published' AND is_active FROM public.stores WHERE id='00000000-0000-0000-0000-000000008102'));
SELECT public.test_assert('demo stock excluded from public marketplace',NOT EXISTS(SELECT 1 FROM public.public_marketplace_items WHERE id='00000000-0000-0000-0000-000000008201'));
SELECT public.test_assert('published seller stock remains browsable',EXISTS(SELECT 1 FROM public.public_marketplace_items WHERE id='00000000-0000-0000-0000-000000008202'));
SELECT public.test_assert('independent seller listing remains browsable',EXISTS(SELECT 1 FROM public.public_marketplace_items WHERE id='00000000-0000-0000-0000-000000008301'));
SELECT public.test_assert('private listing uses device category rather than sale intent',(SELECT category='mobile' FROM public.public_marketplace_items WHERE id='00000000-0000-0000-0000-000000008301'));
SELECT public.test_assert('watch posts match marketplace smartwatch category',(SELECT category='smartwatch' FROM public.public_marketplace_items WHERE id='00000000-0000-0000-0000-000000008302'));
\o
SELECT count(*) AS passed_including_store_directory FROM public.test_results;
