# TamrakarComplex.com - Complete Transformation Execution Plan

**Status**: IN PROGRESS | **Phase**: 2/8 | **Agents**: 16 | **Tasks**: 200+

---

## MASTER TASK REGISTRY

### PHASE 0: Discovery & Safety (COMPLETE)
- Repository inventory
- Tech stack identified (React, Vite, Supabase, TypeScript, Tailwind)
- Git baseline established
- Build/typecheck passing

### PHASE 1: Complete System Audit (IN PROGRESS)
- 175 routes cataloged in ROUTE_REGISTRY.md
- API endpoints cataloged in API_REGISTRY.md
- Schema documented in DATABASE_SCHEMA.md
- 5 critical drift issues identified
- Permission Matrix documented

### PHASE 2: Critical Repair (NEXT PRIORITY)

#### 2.1 Database Migration & Integrity
- DB-01: Apply schema drift migration (P0)
- DB-02: Create RLS policies for all tables (P0)
- DB-03: Add missing indexes for performance (P1)
- DB-04: Fix orphan records (P1)
- DB-05: Verify migration on isolated test DB (P0)

#### 2.2 Authentication & Security
- AUTH-01: Fix auth middleware for all protected routes (P0)
- AUTH-02: Implement proper session refresh (P0)
- AUTH-03: Add rate limiting to auth endpoints (P1)
- AUTH-04: Implement CSP headers (P1)
- AUTH-05: Audit dependency vulnerabilities (P1)
- AUTH-06: Verify 2FA flow (P2)

#### 2.3 Core Business Logic
- BIZ-01: Product Master CRUD (SuperAdmin) (P0)
- BIZ-02: Store approval workflow (P0)
- BIZ-03: Subscription activation/enforcement (P0)
- BIZ-04: Inventory engine (reservations, movements) (P0)
- BIZ-05: Order lifecycle state machine (P0)
- BIZ-06: Payment integration (eSewa/Khalti/COD) (P0)
- BIZ-07: Commission/settlement calculation (P1)
- BIZ-08: Exchange valuation engine (P1)
- BIZ-09: Repair workflow engine (P1)

### PHASE 3: Full Functional Repair

#### 3.1 Super Admin Dashboard Modules (27 modules)
Platform Overview, Store Approval, Product Master, Brand/Category, Inventory, Orders, Payments, Commissions, Revenue, Repair, Trade-in, Device Verification, EMI, Delivery, Coupons, Referrals, Content, Homepage/Banner, Notifications, Support, Security, Health, Feature Flags, Integrations, Audit Logs, Backup, Maintenance

#### 3.2 Store Admin Dashboard (17 modules)
Onboarding, Profile, Products, Pricing, Inventory, Orders, Sales, Repair, Trade-in, Communication, Staff, Promotions, Invoices, Settlements, Settings

#### 3.3 Customer Experience (18 journeys)
Registration, Discovery, Search, Details, Cart, Checkout, Payment, Confirmation, Tracking, Cancellation, Returns, Address, Profile, Repair, Trade-in, Valuation, EMI, Referrals

### PHASE 4: UI/UX Transformation
Design System, Homepage, Header/Footer, Mega Menu, Search, Categories, Products, Details, Comparison, Cart, Checkout, Account, Booking, Dashboards, Mobile

### PHASE 5: Comprehensive Verification
Unit (80%), Integration (all APIs), E2E (10 journeys), Browser (3x9), Accessibility (WCAG 2.2 AA), Security (OWASP), Visual Regression, Performance (LCP<2.5s)

### PHASE 6: Optimization
Bundle <500KB, DB <100ms p95, Images WebP, Caching, Search <200ms, SEO 90+

### PHASE 7: Independent Final Audit
Separate QA, Pen test, Load test, Data integrity, Rollback test

### PHASE 8: Release Preparation
Clean merge, Production build, Migration plan, Rollback plan, Staging, Final report

---

## IMMEDIATE NEXT ACTIONS (Current Wave)

### Wave 1: Database & Core Auth (PARALLEL)
1. DB-01: Apply schema migration
2. AUTH-01: Fix auth middleware
3. BIZ-01: Product Master API

### Wave 2: SuperAdmin Core Modules (PARALLEL)
1. SA-01: Store Approval UI + API
2. SA-02: Product Master Management
3. SA-03: Brand/Category Management

### Wave 3: Marketplace Core (PARALLEL)
1. MKT-01: Cart API + UI
2. MKT-02: Checkout flow
3. MKT-03: Payment integration

### Wave 4: Customer Journey (PARALLEL)
1. CUST-01: Registration/Login
2. CUST-02: Cart persistence
3. CUST-03: Order tracking

---

## AGENT ASSIGNMENTS

| Agent | Responsibility |
|-------|---------------|
| MASTER-00 | Orchestration |
| ARCH-01 | Architecture |
| FE-01 | Frontend Catalog |
| FE-02 | Frontend Dashboards |
| BE-01 | Backend Auth/Products |
| BE-02 | Backend Orders/Payments |
| DB-01 | Database Migration |
| DB-02 | Database Performance |
| AUTH-01 | Security Auth/RBAC |
| AUTH-02 | Security 2FA/Headers |
| SA-01 | SuperAdmin Store/Product |
| SA-02 | SuperAdmin Reports |
| STORE-01 | Store Dashboard |
| CUST-01 | Customer Cart/Checkout |
| CUST-02 | Customer Profile/Orders |
| QA-01 | Unit/Integration Tests |
| QA-02 | E2E/Browser Tests |
| DEVOPS-01 | CI/CD/Deploy |

---

## BLOCKERS
1. Supabase credentials - Needed for migration & API testing
2. Payment provider sandbox - eSewa/Khalti credentials
3. Production database access - For migration verification
4. External API keys - Device verification, SMS, email

---

*Last Updated: 2026-12-10*
