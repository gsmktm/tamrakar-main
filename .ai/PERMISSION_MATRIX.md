# PERMISSION_MATRIX.md — Role-Based Access Control Matrix

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Source:** Code audit (RequireAuth, RequireStaffAdmin, RequireStoreAdmin, RequireSuperAdmin, RequireStoreModule)

---

## ROLE HIERARCHY

```
suadmin (Super Admin) ← Highest privilege
    ↓
staffadmin (Staff Admin) ← Platform operations
    ↓
storeadmin (Retailer Admin) ← Store-scoped operations
    ↓
storestaff (Retailer Staff) ← Limited store operations
    ↓
user (Customer) ← Basic access
```

---

## MODULE PERMISSION MATRIX (Part 1)

| Module | Action | suadmin | staffadmin | storeadmin | storestaff | user |
|--------|--------|---------|------------|------------|------------|------|
| **Platform** |
| users | view | ✓ | ✓ | ✗ | ✗ | ✗ |
| users | edit | ✓ | ✓ | ✗ | ✗ | ✗ |
| users | delete | ✓ | ✗ | ✗ | ✗ | ✗ |
| user_roles | manage | ✓ | ✗ | ✗ | ✗ | ✗ |
| staff_permissions | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| staff_tasks | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| staff_performance | view | ✓ | ✓ | ✗ | ✗ | ✗ |
| audit_logs | view | ✓ | ✓ | ✗ | ✗ | ✗ |
| system_settings | manage | ✓ | ✓ (view) | ✗ | ✗ | ✗ |
| maintenance_mode | toggle | ✓ | ✓ | ✗ | ✗ | ✗ |

---

## MODULE PERMISSION MATRIX (Part 2)

| Module | Action | suadmin | staffadmin | storeadmin | storestaff | user |
|--------|--------|---------|------------|------------|------------|------|
| **Store Network** |
| stores | view | ✓ | ✓ | own | ✗ | public |
| stores | edit | ✓ | ✓ | own (limited) | ✗ | ✗ |
| stores | approve | ✓ | ✓ | ✗ | ✗ | ✗ |
| stores | delete | ✓ | ✗ | ✗ | ✗ | ✗ |
| store_admins | manage | ✓ | ✓ | own | ✗ | ✗ |
| store_staff | manage | ✓ | ✓ | own | own (view) | ✗ |
| store_applications | manage | ✓ | ✓ | ✗ | ✗ | submit |
| store_packages | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| store_subscriptions | manage | ✓ | ✓ | own | ✗ | view own |
| **Products & Catalog** |
| products | view | ✓ | ✓ | own | own | public |
| products | create | ✓ | ✓ | own | ✗ | ✗ |
| products | edit | ✓ | ✓ | own | ✗ | ✗ |
| products | delete | ✓ | ✓ | own | ✗ | ✗ |
| products | publish | ✓ | ✓ | own | ✗ | ✗ |
| brands | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| device_models | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| device_variants | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| catalog_products | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| price_list | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| accessories | manage | ✓ | ✓ | own | ✗ | ✗ |
| **Orders & Commerce** |
| orders | view | ✓ | ✓ | own | own | own |
| orders | edit | ✓ | ✓ | own | limited | ✗ |
| orders | cancel | ✓ | ✓ | own | limited | own (pending) |
| orders | refund | ✓ | ✓ | own | ✗ | request |
| payouts | view | ✓ | ✓ | own | ✗ | ✗ |
| payouts | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| commissions | configure | ✓ | ✓ | ✗ | ✗ | ✗ |
| leads | view | ✓ | ✓ | own | own | own |
| leads | manage | ✓ | ✓ | own | own | ✗ |
| listings | view | ✓ | ✓ | own | own | public |
| listings | manage | ✓ | ✓ | own | own | create |
| campaigns | manage | ✓ | ✓ | ✗ | ✗ | ✗ |

---

## MODULE PERMISSION MATRIX (Part 3)

| Module | Action | suadmin | staffadmin | storeadmin | storestaff | user |
|--------|--------|---------|------------|------------|------------|------|
| **Services** |
| repair_requests | view | ✓ | ✓ | assigned | assigned | own |
| repair_requests | manage | ✓ | ✓ | assigned | assigned | create |
| repair_services | manage | ✓ | ✓ | own | ✗ | ✗ |
| repair_catalog | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| unlock_requests | view | ✓ | ✓ | assigned | assigned | own |
| unlock_requests | manage | ✓ | ✓ | assigned | assigned | create |
| valuation_rules | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| valuation | request | ✓ | ✓ | ✓ | ✓ | ✓ |
| exchange_requests | view | ✓ | ✓ | assigned | assigned | own |
| exchange_requests | manage | ✓ | ✓ | assigned | assigned | create |
| **Content** |
| articles | manage | ✓ | ✓ | ✗ | ✗ | view |
| guides | manage | ✓ | ✓ | ✗ | ✗ | view |
| content_pages | manage | ✓ | ✓ | ✗ | ✗ | view |
| comments | manage | ✓ | ✓ | ✗ | ✗ | create own |
| polls | manage | ✓ | ✓ | ✗ | ✗ | vote |
| chatbot_config | manage | ✓ | ✓ | ✗ | ✗ | ✗ |
| notifications | send | ✓ | ✓ | own | ✗ | receive |
| **Marketing & Growth** |
| festival_offers | manage | ✓ | ✓ | ✗ | ✗ | view |
| seo | manage | ✓ | ✓ | own (theme) | ✗ | ✗ |
| analytics | view | ✓ | ✓ | own | own (limited) | ✗ |
| referrals | manage | ✓ | ✓ | view own | ✗ | use |
| coupons | manage | ✓ | ✓ | own | ✗ | use |
| **Financial** |
| payment_methods | manage | ✓ | ✓ | ✗ | ✗ | use |
| emi_plans | manage | ✓ | ✓ | ✗ | ✗ | apply |
| emi_applications | view | ✓ | ✓ | ✗ | ✗ | own |
| invoices | view | ✓ | ✓ | own | ✗ | own |
| **Device Verification** |
| imei_checks | configure | ✓ | ✓ | ✗ | ✗ | ✗ |
| imei_checks | request | ✓ | ✓ | ✓ | ✓ | ✓ |
| imei_reports | view | ✓ | ✓ | assigned | assigned | own |

---

## STORE MODULE PERMISSIONS (RequireStoreModule)

| Module Key | Description | Default for Store Admin | Default for Store Staff |
|------------|-------------|------------------------|------------------------|
| `products` | Product management | ✓ view,create,edit,delete,publish | ✗ |
| `orders` | Order management | ✓ view,edit | ✓ view |
| `leads` | Lead management | ✓ view,edit | ✓ view |
| `payouts` | Payout management | ✓ view | ✗ |
| `staff` | Staff management | ✓ view,create,edit | ✗ |
| `settings` | Store settings | ✓ view,edit | ✗ |
| `branding` | Theme/media | ✓ view,edit | ✗ |

---

## FRONTEND ROUTE GUARDS

| Guard | Checks | Used In Routes |
|-------|--------|----------------|
| `RequireAuth` | User authenticated | /cart, /checkout, /user/*, /wishlist, /sell-your-phone |
| `RequireStaffAdmin` | role === 'staffadmin' or 'suadmin' | /staffadmin/* |
| `RequireStoreAdmin` | User is store admin for store | /storeadmin/* |
| `RequireStoreModule` | Store admin + module permission | /storeadmin/products, /storeadmin/orders, etc. |
| `RequireSuperAdmin` | role === 'suadmin' | /suadmin/* |

---

## API-LEVEL AUTHORIZATION (Supabase RLS)

All database access is controlled by Row Level Security policies. Frontend guards are UX only — **never rely solely on frontend for authorization**.

| Table | Policy Pattern |
|-------|----------------|
| `stores` | `store_id IN (SELECT store_id FROM store_admins WHERE user_id = auth.uid())` |
| `products` | `store_id IN (SELECT store_id FROM store_admins WHERE user_id = auth.uid())` |
| `orders` | `user_id = auth.uid() OR store_id IN (SELECT store_id FROM store_admins WHERE user_id = auth.uid())` |
| `sell_listings` | `user_id = auth.uid() OR assigned_store_id IN (SELECT store_id FROM store_admins WHERE user_id = auth.uid())` |

---

## VERIFICATION CHECKLIST

- [ ] Every admin route has server-side authorization (RLS)
- [ ] No route relies solely on hidden UI elements for permissions
- [ ] Store admin cannot access another store's data
- [ ] Staff admin cannot escalate to suadmin
- [ ] User cannot access admin routes
- [ ] All mutations have ownership checks
- [ ] Audit logs capture all admin actions

---

*Update this matrix when new modules or roles are added.*