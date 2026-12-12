# API_REGISTRY.md — Complete API Endpoint Inventory

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Source:** Supabase REST, Edge Functions, Express server.cjs, client hooks/services  
**Total Endpoints:** 100+

---

## SUPABASE REST API (PostgREST)

Base URL: `https://tvgmnjuexdgtgtqhrjok.supabase.co/rest/v1/`

All endpoints require:
- `apikey`: anon/public key
- `Authorization: Bearer <anon_key>`
- RLS policies enforce authorization

### Core Tables (Auto-generated CRUD)

| Table | GET (list) | GET (single) | POST | PATCH | DELETE |
|-------|------------|--------------|------|-------|--------|
| `profiles` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `user_roles` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `stores` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `store_admins` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `store_staff` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `products` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `brands` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `device_models` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `device_variants` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `catalog_products` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `orders` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `order_items` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `sell_listings` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `repair_requests` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `unlock_requests` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `articles` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `guides` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `notifications` | ✓ | ✓ | ✓ | ✓ | ✓ |

### Query Patterns

```bash
# List with filters
GET /rest/v1/products?store_id=eq.<uuid>&in_stock=eq.true&select=*,store:stores(name)

# Single with relations
GET /rest/v1/orders?id=eq.<uuid>&select=*,order_items(*,product:products(*))

# Count
GET /rest/v1/products?select=count&store_id=eq.<uuid>
```

---

## SUPABASE EDGE FUNCTIONS

Base URL: `https://tvgmnjuexdgtgtqhrjok.supabase.co/functions/v1/`

| Function | Method | Auth | Description |
|----------|--------|------|-------------|
| `import-gadgetbyte-products` | POST | Service Role | Sync product catalog from GadgetByte |
| `import-gadgetbyte-articles` | POST | Service Role | Sync articles from GadgetByte |
| `sitemap` | GET | Anon | Generate sitemap.xml |
| `auto-search-og` | GET | Anon | OG tags for search pages |
| `video` | POST | Service Role | Video processing |
| `payments` | POST | Anon | Payment processing (eSewa/Khalti) |
| `imei-check` | POST | Anon | IMEI verification |
| `valuation-estimator` | POST | Anon | Price estimation |
| `newsletter-subscribe` | POST | Anon | Email capture |
| `create-order-secure` | POST | Anon | Atomic order creation |
| `verify-payment` | POST | Anon | Payment verification |
| `create-payment-session` | POST | Anon | Payment gateway session |
| `bootstrap-admin` | POST | Service Role | Initial admin setup |
| `cleanup-product-catalog` | POST | Service Role | Catalog maintenance |

---

## EXPRESS SERVER (server.cjs)

Base URL: `http://localhost:3000` (cPanel) / `https://tamrakarcomplex.com`

| Endpoint | Method | Rate Limit | Description |
|----------|--------|------------|-------------|
| `/health` | GET | None | Health check |
| `/sitemap.xml` | GET | None | Dynamic sitemap |
| `/merchant-center.xml` | GET | None | Google Merchant feed |
| `/api/contact` | POST | 5/hr | Contact form submission |
| `/api/orders` | POST | None | **DISABLED** - Use secure checkout |
| `/api/repair-requests` | POST | 4/hr | Repair booking |
| `/api/wishlist` | POST | None | **DISABLED** - Use RLS |

### Request/Response Format

```json
// Success
{ "data": { ... }, "error": null }

// Error
{ "data": null, "error": { "code": "ERROR_CODE", "message": "Human readable", "requestId": "uuid" } }
```

---

## CLIENT-SIDE API LAYER (Hooks & Services)

### TanStack Query Keys

| Hook/Service | Query Key | Invalidation |
|--------------|-----------|--------------|
| `useProducts` | `['products', filters]` | `products`, `stores` |
| `useMarketplace` | `['marketplace', params]` | `sell_listings` |
| `useStores` | `['stores', filters]` | `stores` |
| `useAuth` | `['auth', 'user']` | On auth change |
| `useCart` | `['cart', sessionId]` | On cart change |
| `useOrders` | `['orders', userId]` | `orders` |
| `useRepair` | `['repair', params]` | `repair_requests` |

### Service Layer (Direct Supabase Calls)

| Service | Methods | Tables |
|---------|---------|--------|
| `mobileMasterService` | CRUD + search | `device_models`, `device_variants` |
| `sellPhoneService` | submit, valuation | `sell_listings`, `sell_phone_leads` |
| `repairService` | CRUD | `repair_requests`, `repair_services` |
| `storeDirectoryService` | CRUD | `stores`, `store_products` |
| `submissionService` | submit | `contact_messages`, `sell_phone_leads` |
| `priceListService` | CRUD | `catalog_products` |
| `deviceVerificationService` | check | `imei_check_reports` |
| `unlockService` | submit, manage | `unlock_requests` |

---

## THIRD-PARTY INTEGRATIONS

| Provider | Purpose | Environment | Status |
|----------|---------|-------------|--------|
| eSewa | Payment gateway | Sandbox/Live | Configured via DB |
| Khalti | Payment gateway | Sandbox/Live | Configured via DB |
| GSM Arena | Device specs | API | In `gsmArenaService` |
| IMEI Check | Device verification | External API | In `imeiCheckService` |

---

## WEBSOCKET / REALTIME

| Channel | Events | Tables |
|---------|--------|--------|
| `realtime:orders` | INSERT, UPDATE | `orders` |
| `realtime:notifications` | INSERT | `notifications` |
| `realtime:chat` | INSERT | `chatbot_messages` |

---

## RATE LIMITING

| Layer | Limit | Window |
|-------|-------|--------|
| Express `/api/contact` | 5 | 1 hour |
| Express `/api/repair-requests` | 4 | 1 hour |
| Supabase REST | 1000 | 1 minute (per IP) |
| Edge Functions | 100 | 1 minute (per IP) |

---

## ERROR CODES

| Code | HTTP | Description |
|------|------|-------------|
| `INVALID_CONTACT` | 422 | Contact form validation failed |
| `CONTACT_SUBMISSION_FAILED` | 502 | Supabase insert failed |
| `INVALID_REPAIR_REQUEST` | 422 | Repair form validation failed |
| `REPAIR_SUBMISSION_FAILED` | 502 | Supabase insert failed |
| `RATE_LIMITED` | 429 | Too many requests |
| `REST_CIRCUIT_OPEN` | 503 | Supabase REST temporarily unavailable |
| `LEGACY_ORDER_ENDPOINT_DISABLED` | 410 | Use secure checkout |
| `LEGACY_WISHLIST_ENDPOINT_DISABLED` | 410 | Use RLS wishlist |
| `API_NOT_FOUND` | 404 | Unknown API route |

---

*Update when new endpoints are added or modified.*