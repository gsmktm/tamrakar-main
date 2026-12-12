# Tamrakar Complex — Complete Website Flow, Route, Data, Admin & Redesign Blueprint
Based on uploaded deploy build: `dist-deploy-20260610.zip`. This is a compiled React/Vite `dist` build, not the original source repo. Route/data flow can be audited from it; clean redesign must be done in the GitHub source code.
## 1) Current technical picture
- Frontend: React/Vite SPA, lazy-loaded route chunks.
- Router: client-side React Router; `_redirects` sends all routes to `/index.html`.
- Backend/data: Supabase client, Supabase tables, RPCs, and Edge Functions.
- Payment visible in checkout: COD and eSewa.
- Main issue: there are two product worlds — `products` for general `/buy` and `/product/:slug`, and `store_products` for store inventory. For true store-owner payout, every sellable product must have a trusted `store_id`.
## 2) Customer money route — from customer pocket to store owner pocket
1. Customer lands on `/`, `/buy`, `/stores`, `/mobile-price`, search, or `/product/:slug`.
2. Product card/detail comes mainly from `products` table; store pages use `store_products`.
3. Customer clicks `Add to Cart` or `Buy Now`; cart is held in frontend state/browser storage.
4. Customer goes to `/checkout`; login is required.
5. Checkout validates name, Nepal phone, email, city/address.
6. Frontend calls Supabase Edge Function `create-order-secure` with `payment_method`, `shipping_address`, `contact_info`, and `items[{product_id, quantity, store_id}]`.
7. Edge Function must re-check product price, stock, store ownership, commission, and totals from DB — never trust frontend price.
8. Function creates `orders` and `order_items`; stock should be reserved or reduced only after payment/confirmation.
9. For COD: frontend calls `create-payment-session` with `cod`, then redirects to `/order-success?oid=...`. Cash is collected on delivery/pickup; platform commission is reconciled later.
10. For eSewa: frontend calls `create-payment-session` with `esewa`, posts to payment gateway, then returns to `/order-success`.
11. `/order-success` reads `orders`; if eSewa is not marked paid, it calls `verify-payment`.
12. Store owner sees order in `/storeadmin/orders`; staff/suadmin can monitor in `/staffadmin/orders` or `/suadmin/orders`.
13. Store accepts → packs → ships/pickup → delivered.
14. Platform commission is calculated in `store_commissions`; store settlement is tracked through `store_payouts` and payout settings.
15. Final money route: Customer payment → platform/order ledger → commission deduction → store payout / COD reconciliation → store owner pocket.
## 3) Full commerce page route flow
```text
Home/Search
  → /buy or /stores or /mobile-price
  → /product/:slug or /stores/:slug
  → Add to Cart / Buy Now
  → /checkout
  → create-order-secure
  → create-payment-session
  → eSewa gateway or COD confirmation
  → /order-success or /order-failed
  → /user/orders
  → /storeadmin/orders
  → /storeadmin/payouts
  → /suadmin/payouts + audit logs
```
## 4) Store owner route flow
```text
/stores/apply
  → store_applications pending
  → /suadmin/store-applications approval
  → stores + store_admins + user_roles + notification
  → /storeadmin/profile + media + theme
  → /storeadmin/products + accessories + repair services
  → products shown publicly on /stores/:slug and/or /buy
  → customer order
  → /storeadmin/orders
  → delivery/status update
  → /storeadmin/payouts
```
## 5) Key Edge Functions found
- `create-order-secure` — used in Checkout-UeJtCcjz.js
- `create-payment-session` — used in Checkout-UeJtCcjz.js
- `import-gadgetbyte-articles` — used in ArticleManager-BQWMh6Pa.js
- `valuation-estimator` — used in ExchangeYourPhone-Bt-Ni_Pe.js, SellWizard-CmdTr-r8.js, ValuationEstimator-7n8jKW0F.js
- `verify-payment` — used in OrderSuccess-Dh8rBFc8.js

## 6) Key RPC functions found
- `admin_global_search`
- `admin_run_diagnostic_query`
- `assign_lead_to_store`
- `assign_repair_to_store`
- `assign_store_admin_by_email`
- `auto_merge_catalog_duplicates`
- `calculate_device_valuation`
- `chatbot_answer`
- `convert_points_to_wallet`
- `create_user_admin`
- `enforcePackageLimit`
- `find_duplicate_catalog_products`
- `generate_seo_sitemap`
- `get_admin_users_list_secure`
- `get_catalog_verification_stats`
- `get_chatbot_admin_overview`
- `get_eligible_repair_stores`
- `get_my_history`
- `get_my_roles`
- `get_poll_results`
- `get_repair_tracking`
- `get_super_admin_stats`
- `get_top_visitor_countries`
- `get_user_points_stats`
- `get_visitor_stats`
- `grant_role_by_email`
- `log_search_and_build_auto_page`
- `log_visitor`
- `merge_catalog_products`
- `track_auto_search_page_event`
- `update_device_popularity`

## 7) Main database tables found
- `accessory_compatibility`
- `admin_tasks`
- `app_settings`
- `articles`
- `audit_logs`
- `auto_search_pages`
- `avatars`
- `brands`
- `catalog_products`
- `chatbot_config`
- `chatbot_training_items`
- `comments`
- `contact_messages`
- `content_pages`
- `device_catalog`
- `device_search_events`
- `emi_inquiries`
- `emi_plans`
- `exchange_requests`
- `exchange_values`
- `expert_scores`
- `guides`
- `home_offers`
- `homepage_settings`
- `inventory_items`
- `leads_quotes`
- `logos`
- `marketing_banners`
- `marketplace`
- `marketplace_listings`
- `model_emi`
- `model_images`
- `newsletter_subscribers`
- `notifications`
- `order_items`
- `orders`
- `packages`
- `phone_models`
- `phone_series`
- `phone_specs`
- `phone_variant_prices`
- `phone_variants`
- `poll_votes`
- `polls`
- `pre_bookings`
- `price_history`
- `product_reviews`
- `products`
- `profiles`
- `public_marketplace_items`
- `referral_history`
- `referral_invites`
- `repair_categories`
- `repair_devices`
- `repair_diagnostics`
- `repair_guide_parts`
- `repair_guide_tools`
- `repair_guides`
- `repair_parts`
- `repair_requests`
- `repair_services`
- `repair_steps`
- `repair_tools`
- `retailers`
- `search_logs`
- `sell_listings`
- `sell_phone_leads`
- `seo_pages`
- `staffadmin_permissions`
- `store_accessories`
- `store_admins`
- `store_applications`
- `store_commissions`
- `store_leads`
- `store_media`
- `store_packages`
- `store_pages`
- `store_payouts`
- `store_products`
- `store_repair_requests`
- `store_repair_services`
- `store_reviews`
- `store_staff`
- `store_subscriptions`
- `stores`
- `unlock_catalog`
- `unlock_requests`
- `unlocking_services`
- `uploads`
- `used_phone_listings`
- `user_addresses`
- `user_points`
- `user_risk_flags`
- `user_roles`
- `user_wallets`
- `valuation_rules`
- `visitor_logs`
- `wallet_transactions`

## 8) Route inventory found in deployed build
### Public/Other
- `/`
- `/auth`
- `/unauthorized`
- `/valuation-estimator`
- `/services`
- `/search/:slug`
- `/privacy-policy`
- `/terms-of-service`
- `/about-us`
- `/contact-us`
- `/contact`
- `/about`
- `/privacy`
- `/terms`
- `/listing/:id`
- `/:slug`
- `(child) products`
- `(child) orders`
- `(child) stores`
- `(child) stores/:id`
- `(child) packages`
- `(child) store-requests`
- `(child) store-leads`
- `(child) users`
- `(child) analytics`
- `(child) repairs`
- `(child) listings`
- `(child) messages`
- `(child) subscriptions`
- `(child) settings`
- `(child) articles`
- `(child) price-list`
- `(child) price-list-simple`
- `(child) brands`
- `(child) mobile-master`
- `(child) accessories`
- `(child) device-verification`
- `(child) payouts`
- `(child) leads`
- `(child) guides`
- `(child) comments`
- `(child) stores/:id/theme`
- `(child) unlocking`
- `(child) content`
- `(child) store-applications`
- `(child) chatbot`
- `(child) polls`
- `(child) seo`
- `(child) me`
- `(child) me/*`
- `(child) themes`
- `(child) valuation`
- `(child) console`
- `(child) console/*`
- `(child) tasks`
- `(child) performance`
- `(child) profile`
- `(child) media`
- `(child) theme`
- `(child) exchange`
- `(child) reviews`
- `(child) repair-services`
- `(child) payout-settings`
- `(child) my-subscription`
- `(child) subscription`
- `(child) staff`
- `(child) team`
- `(child) notifications`
- `(child) security`
- `(child) manage/:id`
- `(child) *`

### Commerce
- `/checkout`
- `/order-success`
- `/order-failed`
- `/marketplace`
- `/sell-your-phone`
- `/exchange-your-phone`
- `/marketplace/sell`
- `/marketplace/edit/:id`
- `/marketplace/listing/:id`
- `/buy`
- `/products`
- `/product/:slug`
- `/sell`
- `/exchange`
- `/shop`
- `/explore`

### User Account
- `/wishlist`
- `/my-subscription`
- `/user`
- `/user/me`
- `/user/settings`
- `/user/history`
- `/user/notifications`
- `/user/orders`
- `/user/repairs`
- `/user/unlocking`
- `/user/exchanges`
- `/user/listings`
- `/profile`
- `/profile/*`
- `/account`
- `/dashboard`

### Stores
- `/stores`
- `/stores/apply`
- `/map`
- `/stores/:id/manage`
- `/stores/inside/:shop_no`
- `/stores/outside/:slug`
- `/stores/:slug`
- `/apply-store`
- `/store/:id`

### Store Admin
- `/store-admin/*`
- `/storeadmin`

### Staff Admin
- `/staff/*`
- `/staffadmin`
- `/staff`

### Service/Repair
- `/repair`
- `/unlocking`
- `/repair/device/:slug`
- `/repair/guide/:slug`
- `/repair/track`
- `/repair-tracking`
- `/repair/custom`
- `/repairs`

### Content/SEO
- `/news`
- `/reviews`
- `/article/:slug`
- `/guide/:slug`
- `/newsroom`
- `/guides`

### Price/Catalog
- `/brands`
- `/cat/mobiles/`
- `/cat/mobiles/:brand`
- `/mobile-price`
- `/mobile-price/brand/:brand`
- `/mobile-price/:slug`
- `/laptop-price`
- `/mobile/:slug`
- `/brand/:brand`
- `/mobile-guides`
- `/laptop-guides`
- `/compare`
- `/prices`

### Legacy Admin
- `/admin`

### Super Admin
- `/suadmin`
- `/suadmin/me`
- `/suadmin/staff-admins`
- `/suadmin/staff-permissions`
- `/suadmin/staff-tasks`
- `/suadmin/staff-performance`
- `/suadmin/store-admins`
- `/suadmin/store-admin-permissions`
- `/suadmin/store-admin-tasks`
- `/suadmin/store-staff`
- `/suadmin/users`
- `/suadmin/user-rewards`
- `/suadmin/user-risk`
- `/suadmin/stores`
- `/suadmin/store-applications`
- `/suadmin/products`
- `/suadmin/master-data`
- `/suadmin/price-list`
- `/suadmin/price-list-simple`
- `/suadmin/emi-plans`
- `/suadmin/brands`
- `/suadmin/device-verification`
- `/suadmin/orders`
- `/suadmin/leads`
- `/suadmin/payouts`
- `/suadmin/subscriptions`
- `/suadmin/campaigns`
- `/suadmin/articles`
- `/suadmin/guides`
- `/suadmin/content`
- `/suadmin/listings`
- `/suadmin/repairs`
- `/suadmin/unlocking`
- `/suadmin/analytics`
- `/suadmin/seo`
- `/suadmin/valuation`
- `/suadmin/audit`
- `/suadmin/maintenance`
- `/suadmin/health`
- `/suadmin/settings`
- `/suadmin/messages`
- `/suadmin/chatbot`
- `/suadmin/polls`
- `/suadmin/console`

## 9) Redesign direction — front page must sell faster
### New homepage sections
1. Hero: “Nepal’s Trusted Tech Market — Buy, Sell, Repair, Exchange” with one big search bar.
2. Four action cards: Buy Phone, Sell Phone, Repair, Find Store.
3. Trending price strip: Apple, Samsung, Xiaomi, Vivo, Oppo with live price cards.
4. Verified store cards: logo, floor/shop number, rating, WhatsApp, open status.
5. Product cards: stock, warranty, store badge, EMI, exchange value, Buy Now.
6. Deal banner: rotating offers from `home_offers`.
7. Store map/floor guide: route to shop.
8. Trust row: verified store, genuine warranty, repair tracking, secure payment.
9. SEO content: mobile price Nepal, repair Nepal, Tamrakar store directory.
10. Sticky mobile bottom bar: Search, Compare, Stores, Cart, Chat.
### Visual style
- Premium dark/white tech look with gold/amber Tamrakar accent.
- Glass cards, soft shadows, clear price hierarchy.
- One-click CTA everywhere: “Buy Now”, “Call Store”, “WhatsApp”, “Compare”, “Value My Phone”.
- Mobile-first layout; fast load; no crowded homepage.
## 10) Skills/tools to use in Claude/Codex
- Deep plan / Deep project: architecture and route/data audit.
- Frontend design + Elements of style: homepage, product card, store card, checkout UI.
- Feature dev / Deep implement: real code changes.
- Code review: catch route, state, role and payment issues.
- 42Crunch/API security testing: Edge Functions and payment callbacks.
- Prisma/Data engineering/Supabase migrations: database schema, RLS, orders/payout tables.
- Chrome DevTools MCP/Superpowers Chrome: visual QA, mobile responsive check, speed.
- GitHub: create branch, open PR, keep clean commit history.
- QA/sec skills: RLS tests, payment tamper tests, role tests.
## 11) GitHub/source data required before real edit
- `package.json`, lockfile, Vite/React config.
- `src/` folder: pages, components, hooks, stores, router.
- Supabase client file and environment variable names.
- `supabase/functions/create-order-secure`, `create-payment-session`, `verify-payment`, `valuation-estimator`.
- `supabase/migrations` or SQL schema for orders, order_items, stores, products, store_products, payouts, commissions, roles, RLS policies.
- Any seed/import scripts for product and mobile price data.
- Existing design system: Tailwind config, shadcn/ui components, theme tokens.
- Deployment workflow: Netlify/Vercel/cPanel/GitHub Actions.
## 12) Claude/Codex master prompt
```text
You are working on TamrakarComplex.com, a Nepal tech marketplace for buy, sell, repair, exchange, mobile price and verified store directory.

Goal: redesign the frontend to be premium, fast, mobile-first and conversion-focused; also fix the commerce flow so customer payment reaches the correct store owner through secure order, payment, commission and payout logic.

First inspect the repo structure: src routes, components, Supabase client, database migrations and edge functions. Do not edit compiled dist files.

Required flow:
Home/search → buy/store/mobile-price → product detail → cart → checkout → create-order-secure → create-payment-session → payment verification/COD → order success → user orders → storeadmin orders → payout/commission.

Important fixes:
1. Unify products and store_products or make store_id mandatory for every sellable product.
2. Edge functions must validate price, stock, store_id, commission and payment status from DB. Never trust frontend totals.
3. Add clean order statuses: pending_payment, paid, confirmed, packed, shipped, delivered, cancelled, refunded.
4. Add payout statuses: pending, payable, paid, disputed.
5. Improve homepage, product cards, store cards, checkout and store dashboard UI.
6. Add mobile-first sticky bottom navigation and fast search.
7. Keep SEO routes and redirects working.

Design style:
Premium Nepal tech mall, white/dark clean design, gold/amber accent, glass cards, strong CTA, simple copy, fast load.

Deliverables:
- Route/data flow notes.
- DB migration/RLS changes.
- Edge function fixes.
- Frontend redesign components.
- Tests for checkout, payment tampering, RLS, roles and payout.
- PR summary with changed files.
```
## 13) Priority implementation order
1. Pull GitHub source repo.
2. Lock product source of truth: `products` vs `store_products`.
3. Fix order/payment Edge Functions.
4. Add DB/RLS for orders, order_items, payouts, commissions, stock ledger.
5. Redesign homepage, product listing, product detail, store detail, checkout.
6. Redesign store admin order/payout dashboard.
7. Add tests and security review.
8. Deploy staging, test real order flow, then production.
