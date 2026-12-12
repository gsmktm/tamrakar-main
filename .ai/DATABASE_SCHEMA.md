# DATABASE_SCHEMA.md — Complete Database Schema Documentation

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Source:** Supabase migrations (391 files), generated types, manual audit  
**Database:** PostgreSQL (Supabase)  
**Schema Version:** 20261021095000 (latest migration)

---

## TABLE INVENTORY

### Core Platform Tables
| Table | Rows (est.) | Description | Key Columns |
|-------|-------------|-------------|-------------|
| `profiles` | ~50K | User profiles (extends auth.users) | id, full_name, phone, avatar_url, referral_code, referred_by |
| `user_roles` | ~50K | Role assignments | user_id, role (suadmin/staffadmin/storeadmin/storestaff/user) |
| `stores` | ~500 | Retailer stores | id, name, slug, owner_id, package_id, is_active, reference_only |
| `store_admins` | ~1K | Store admin assignments | store_id, user_id, role, permissions |
| `store_staff` | ~2K | Store staff assignments | store_id, user_id, role, permissions |
| `store_packages` | 5 | Subscription tiers | id, name, slug, price, product_limit, staff_limit |
| `store_subscriptions` | ~500 | Active subscriptions | store_id, package_id, status, dates, billing |
| `subscription_payments` | ~5K | Payment history | subscription_id, amount, method, status |
| `subscription_logs` | ~2K | Audit trail | store_id, actor_id, action, old/new values |

### Product & Catalog Tables
| Table | Rows (est.) | Description | Key Columns |
|-------|-------------|-------------|-------------|
| `products` | 4,615 | Store-specific products | id, store_id, name, slug, brand, price_value, in_stock, images |
| `brands` | ~50 | Device brands | id, name, slug, logo, is_active, country, overview |
| `device_models` | ~1K | Device models | id, brand_id, name, slug, category, launch_year, status |
| `device_variants` | ~3K | Model variants (storage/color) | id, model_id, storage, color, ram, price_npr |
| `catalog_products` | 275 | Master price list | id, brand_id, model_id, variant_id, price_npr, is_price_list_item |
| `mobile_catalog_view` | ~3K | Denormalized catalog view | brand, model, storage, color, price_npr, specs |
| `phone_variant_prices` | ~10K | Store-specific variant pricing | store_id, variant_id, price, stock, is_active |
| `accessories` | ~200 | Accessory products | id, name, category, brand, price, stock_quantity |

### Marketplace & Commerce Tables
| Table | Rows (est.) | Description | Key Columns |
|-------|-------------|-------------|-------------|
| `sell_listings` | ~2K | Customer sell/trade-in listings | id, user_id, brand, model, condition, quote, status, assigned_store |
| `sell_phone_leads` | ~1K | Valuation leads | submission_key, details, status, quoted_value |
| `valuation_rules` | ~100 | Valuation pricing rules | brand, model, storage, condition, base_price, adjustments |
| `orders` | ~5K | Customer orders | id, user_id, store_id, total, status, payment_method, delivery |
| `order_items` | ~15K | Order line items | order_id, product_id, variant_id, quantity, price |
| `payments` | ~5K | Payment records | order_id, provider, amount, status, transaction_ref, webhook_data |
| `refunds` | ~500 | Refund requests | order_id, amount, reason, status, processed_at |
| `payouts` | ~2K | Retailer payouts | store_id, amount, period, status, paid_at |

### Service Tables
| Table | Rows (est.) | Description | Key Columns |
|-------|-------------|-------------|-------------|
| `repair_requests` | ~1K | Repair bookings | id, user_id, store_id, device_brand, device_model, issue_type, status |
| `repair_services` | ~50 | Store repair services | store_id, category, device_type, price, warranty |
| `repair_categories` | ~10 | Repair categories | id, name, slug, display_order |
| `repair_devices` | ~200 | Repairable devices | id, category_id, brand, model, base_price |
| `repair_guides` | ~50 | Repair guides | id, device_id, title, content, difficulty |
| `unlock_requests` | ~200 | Device unlock requests | id, user_id, brand, model, service_type, status, assigned_store |
| `exchange_requests` | ~300 | Trade-in exchanges | id, user_id, store_id, device_details, offer, status |

### Content & Engagement Tables
| Table | Rows (est.) | Description | Key Columns |
|-------|-------------|-------------|-------------|
| `articles` | ~200 | Blog articles | id, slug, title, content, category, published, author |
| `guides` | ~100 | Buying guides | id, slug, title, content, category, is_published |
| `content_pages` | ~20 | Static pages | id, slug, title, content, is_published |
| `comments` | ~500 | Article comments | article_id, user_id, content |
| `polls` | ~20 | User polls | id, question, options, starts_at, ends_at |
| `poll_votes` | ~1K | Poll responses | poll_id, user_id, option_id |
| `notifications` | ~10K | User notifications | user_id, type, title, message, read, action_url |
| `chatbot_config` | 1 | Chatbot settings | training_prompt, sources_enabled, fallback_message |
| `chatbot_sessions` | ~500 | Chat sessions | customer_id, store_id, status, messages |

### System & Audit Tables
| Table | Rows (est.) | Description | Key Columns |
|-------|-------------|-------------|-------------|
| `audit_logs` | ~50K | System audit trail | actor_id, action, module, target_table, target_id, old/new data |
| `app_settings` | ~50 | Application settings | key, value (JSON) |
| `console_settings` | ~20 | Admin console settings | key, value (JSON) |
| `admin_tasks` | ~200 | Admin task queue | assigned_role, module_key, status, priority |
| `festival_offers` | ~20 | Seasonal campaigns | id, title, festival_type, dates, targeting, tracking |
| `imei_check_settings` | 1 | IMEI service config | enabled, service_id, daily_limit, terms_confirmed |
| `imei_check_reports` | ~1K | IMEI check records | user_id, request_key, service_id, status, report |
| `emi_plans` | ~10 | EMI financing plans | min_price, max_price, down_payment_pct, tenure, interest |
| `emi_applications` | ~100 | EMI applications | user_id, plan_id, device_name, price, status |
| `click_events` | ~100K | Analytics events | event_type, product_id, store_id, user_ip |
| `auto_pages` | ~500 | Auto-generated SEO pages | page_type, entity_id, slug, status |
| `auto_search_pages` | ~200 | Search landing pages | entity_type, entity_id, slug, template_key |

---

## SCHEMA DRIFT ISSUES (CRITICAL)

| Issue ID | Table | Missing Column | Referenced In | Severity |
|----------|-------|----------------|---------------|----------|
| DB-01 | `catalog_products` | `official_price` | PriceListManager, MobileMasterManager | P1 |
| DB-02 | `catalog_products` | `market_price` | PriceListManager, MobileMasterManager | P1 |
| DB-03 | `stores` | `reference_only` | StoreManager, StoreNetworkHub | P1 |
| DB-04 | `products` | `video_url` | ProductDetail, ProductManager | P2 |
| DB-05 | `repair_*` tables | SEO fields | RepairCatalogManager | P2 |

> **Action Required**: Create migration to add missing columns before Phase 2 Critical Repair.

---

## ROW LEVEL SECURITY (RLS) POLICIES

### profiles
- `SELECT`: Users can read own profile; admins can read all
- `UPDATE`: Users can update own profile; admins can update all
- `INSERT`: Authenticated users can insert own profile

### stores
- `SELECT`: Public can read active stores; store admins read own store
- `UPDATE`: Store admins can update own store; suadmin can update all
- `INSERT`: suadmin only

### products
- `SELECT`: Public can read in_stock products; store admins read own store products
- `UPDATE`: Store admins can update own store products
- `INSERT`: Store admins can insert to own store

### orders
- `SELECT`: Users read own orders; store admins read store orders; suadmin reads all
- `INSERT`: Authenticated users (checkout)
- `UPDATE`: Store admins update store orders; suadmin updates all

### sell_listings
- `SELECT`: Users read own listings; store admins read assigned listings
- `UPDATE`: Users update own (draft); store admins update assigned

### repair_requests
- `SELECT`: Users read own; store admins read assigned
- `INSERT`: Authenticated users

---

## KEY RELATIONSHIPS (FK)

```
profiles.id → user_roles.user_id
profiles.id → store_admins.user_id
profiles.id → store_staff.user_id
stores.id → store_admins.store_id
stores.id → store_staff.store_id
stores.id → products.store_id
stores.id → orders.store_id
stores.id → payouts.store_id
products.id → order_items.product_id
device_models.id → device_variants.model_id
brands.id → device_models.brand_id
orders.id → order_items.order_id
orders.id → payments.order_id
sell_listings.id → valuation leads
repair_requests.store_id → stores.id
unlock_requests.store_id → stores.id
```

---

## EDGE FUNCTIONS (Supabase)

| Function | Purpose | Tables Accessed |
|----------|---------|-----------------|
| `import-gadgetbyte-products` | Sync product catalog | products, brands, device_models |
| `import-gadgetbyte-articles` | Sync articles | articles |
| `sitemap` | Generate sitemap.xml | products, device_catalog, articles, guides, stores |
| `auto-search-og` | OG tags for search pages | auto_search_pages |
| `video` | Video processing | — |
| `payments` | Payment processing | orders, payments |
| `imei-check` | IMEI verification | imei_check_reports, imei_check_settings |
| `valuation-estimator` | Price estimation | valuation_rules, device_catalog |
| `newsletter-subscribe` | Email capture | — |
| `create-order-secure` | Atomic order creation | orders, order_items, cart_items |
| `verify-payment` | Payment verification | payments, orders |
| `create-payment-session` | Payment gateway session | payments |
| `bootstrap-admin` | Initial admin setup | user_roles |
| `cleanup-product-catalog` | Catalog maintenance | products, catalog_products |

---

## INDEXES (Performance Critical)

| Table | Index | Purpose |
|-------|-------|---------|
| `products` | `(store_id, in_stock, created_at)` | Store product listing |
| `products` | `(slug)` | Product detail lookup |
| `orders` | `(user_id, created_at)` | User order history |
| `orders` | `(store_id, status, created_at)` | Store order management |
| `sell_listings` | `(user_id, created_at)` | User listings |
| `sell_listings` | `(assigned_store_id, status)` | Store assigned listings |
| `repair_requests` | `(user_id, created_at)` | User repairs |
| `repair_requests` | `(store_id, status)` | Store repairs |
| `audit_logs` | `(actor_id, created_at)` | User audit trail |
| `audit_logs` | `(store_id, created_at)` | Store audit trail |
| `click_events` | `(product_id, created_at)` | Product analytics |
| `catalog_products` | `(brand_id, is_price_list_item)` | Price list filtering |

---

## MIGRATION STATUS

| Migration File | Applied | Description |
|----------------|---------|-------------|
| 20240523100000_create_app_settings.sql | ✓ | App settings table |
| 20240524100000_claim_admin.sql | ✓ | Admin claim function |
| ... | ✓ | ~390 more migrations |
| 20261021095000_repair_catalog_contract.sql | ✓ | Repair catalog schema |
| 20261115100000_festival_offers.sql | ✓ | Festival offers system |

> **Note**: Run `npm run check:migrations` to verify migration safety before applying.

---

*This document must be updated when schema changes are made.*