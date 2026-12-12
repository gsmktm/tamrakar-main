# MASTER_PLAN.md — TamrakarComplex.com Autonomous Engineering Execution Plan

**Project:** TamrakarComplex.com  
**Version:** 10.0  
**Created:** 2026-12-09  
**Baseline Commit:** `bbb10ea` (branch `main`)  
**Status:** Phase 0 — Discovery and Safety (IN PROGRESS)

---

## EXECUTION PHASES

### Phase 0 — Discovery and Safety ✓ STARTED
- [x] Identify repositories (single monorepo at `/Users/sc/Downloads/tamrakar-main`)
- [x] Inspect Git status (clean working tree, main branch)
- [x] Read existing documentation (README.md, AGENT.md, CHANGELOG.md, DOCUMENTATION.md, DEPLOYMENT.md, etc.)
- [x] Identify infrastructure: Vite + React SPA, Supabase (Postgres + Auth + RLS + Edge Functions), Netlify/Vercel/cPanel deployment targets
- [x] Identify database: Supabase Postgres with ~90 migrations, ~20 key tables
- [x] Establish safe checkpoints (baseline commit tagged)
- [ ] Configure isolated test environments (Supabase local dev, Playwright E2E)

### Phase 1 — Complete System Audit (PLANNED)
- [ ] Discover all routes (175 routes discovered via route audit)
- [ ] Discover all APIs (Supabase REST + Edge Functions + Express server.cjs)
- [ ] Discover all roles (suadmin, staffadmin, storeadmin, storestaff, user)
- [ ] Discover all database entities (schema audit complete)
- [ ] Discover all integrations (eSewa, Khalti, GSM Arena, IMEI check, email)
- [ ] Generate system inventory
- [ ] Generate prioritized bug registry

### Phase 2 — Critical Repair (PLANNED)
- [ ] Fix build failures (TypeScript, lint)
- [ ] Fix authentication failures
- [ ] Fix security vulnerabilities (CSP, headers, rate limiting)
- [ ] Fix database inconsistencies (schema drift: missing columns)
- [ ] Fix broken business functions
- [ ] Fix broken APIs

### Phase 3 — Full Functional Repair (PLANNED)
- [ ] Repair all pages (public, admin, storeadmin, suadmin, staff, user)
- [ ] Repair all dashboards
- [ ] Repair all services (valuation, repair, unlocking, EMI, marketplace)
- [ ] Repair all navigation
- [ ] Repair all administrative controls

### Phase 4 — UI/UX Transformation (PLANNED)
- [ ] Establish design system (tokens, components, patterns)
- [ ] Improve public website (homepage, product pages, category pages)

---

## MASTER TASK REGISTRY

| Task ID | Agent | Title | Priority | Status | Dependencies |
|---------|-------|-------|----------|--------|--------------|
| T-001 | 01-Architecture | Complete repository map & dependency audit | P0 | IN_PROGRESS | — |
| T-002 | 01-Architecture | Fix TypeScript strict mode errors | P1 | PENDING | T-001 |
| T-003 | 01-Architecture | Resolve circular dependencies | P1 | PENDING | T-001 |
| T-004 | 01-Architecture | Document critical architectural decisions | P2 | PENDING | T-001 |
| T-005 | 02-Frontend | Complete route registry with all 175 routes | P0 | IN_PROGRESS | T-001 |
| T-006 | 02-Frontend | Fix console errors on all routes (38 errors found) | P1 | PENDING | T-005 |
| T-007 | 02-Frontend | Fix missing design tokens (173 missing tokens) | P1 | PENDING | T-005 |
| T-008 | 02-Frontend | Fix broken images (1 found) | P2 | PENDING | T-005 |
| T-009 | 02-Frontend | Verify all forms, modals, dropdowns | P1 | PENDING | T-005 |
| T-010 | 02-Frontend | Cross-browser responsive testing (9 viewports) | P1 | PENDING | T-005 |
| T-011 | 03-Backend | Enumerate all API endpoints (REST + Edge + Express) | P0 | PENDING | T-001 |
| T-012 | 03-Backend | Test all CRUD operations | P1 | PENDING | T-011 |
| T-013 | 03-Backend | Standardize API error responses | P1 | PENDING | T-011 |
| T-014 | 03-Backend | Implement idempotency for critical operations | P1 | PENDING | T-011 |
| T-015 | 03-Backend | Audit third-party integrations | P2 | PENDING | T-011 |
| T-016 | 04-Database | Complete schema audit & documentation | P0 | IN_PROGRESS | T-001 |
| T-017 | 04-Database | Fix schema drift (missing columns) | P1 | PENDING | T-016 |
| T-018 | 04-Database | Verify RLS policies for all tables | P0 | PENDING | T-016 |
| T-019 | 04-Database | Test migrations against isolated DB | P1 | PENDING | T-016 |
| T-020 | 04-Database | Verify data integrity (orphans, FKs, constraints) | P1 | PENDING | T-016 |
| T-021 | 05-Security | Authentication flow testing | P0 | PENDING | T-001 |
| T-022 | 05-Security | Authorization matrix verification | P0 | PENDING | T-001 |
| T-023 | 05-Security | Security headers & CSP validation | P1 | PENDING | T-001 |
| T-024 | 05-Security | Rate limiting & API abuse prevention | P1 | PENDING | T-001 |
| T-025 | 05-Security | Dependency vulnerability scan | P1 | PENDING | T-001 |
| T-026 | 06-SuperAdmin | Super Admin dashboard functional audit | P0 | PENDING | T-005 |
| T-027 | 06-SuperAdmin | Platform overview & analytics | P1 | PENDING | T-026 |
| T-028 | 06-SuperAdmin | Store approval & management | P1 | PENDING | T-026 |
| T-029 | 06-SuperAdmin | Financial controls & commission config | P1 | PENDING | T-026 |
| T-030 | 07-AdminStore | Admin dashboard verification | P0 | PENDING | T-005 |
| T-031 | 07-AdminStore | Retailer dashboard verification | P0 | PENDING | T-005 |
| T-032 | 07-AdminStore | Staff dashboard verification | P0 | PENDING | T-005 |
| T-033 | 07-AdminStore | Tenant isolation enforcement | P0 | PENDING | T-005 |
| T-034 | 08-Customer | Complete customer journey testing | P0 | PENDING | T-005 |
| T-035 | 08-Customer | Checkout & payment flow | P0 | PENDING | T-034 |
| T-036 | 08-Customer | Account management | P1 | PENDING | T-034 |
| T-037 | 09-Commerce | Product catalog & inventory | P0 | PENDING | T-001 |
| T-038 | 09-Commerce | Pricing & variants | P1 | PENDING | T-037 |
| T-039 | 09-Commerce | Order lifecycle | P0 | PENDING | T-037 |
| T-040 | 09-Commerce | Payment integrations (eSewa, Khalti, COD) | P0 | PENDING | T-037 |
| T-041 | 10-Services | Mobile valuation flow | P1 | PENDING | T-001 |
| T-042 | 10-Services | Exchange & trade-in flow | P1 | PENDING | T-001 |
| T-043 | 10-Services | Repair tracking | P1 | PENDING | T-001 |
| T-044 | 10-Services | Device verification (IMEI) | P1 | PENDING | T-001 |

---

## ACCEPTANCE CRITERIA TRACKER

| Criterion | Target | Current | Status |
|-----------|--------|---------|--------|
| Production build passes | ✓ | Build runs | PENDING VERIFICATION |
| No unresolved compilation errors | 0 | TBD | PENDING |
| No known critical type errors | 0 | TBD | PENDING |
| All discovered routes accounted for | 175 | 175 discovered | IN_PROGRESS |
| All critical business journeys pass | 100% | 0% | PENDING |
| All role-based permissions verified | 5 roles | 0% | PENDING |
| No unresolved P0/P1 bugs | 0 | TBD | PENDING |
| No critical security vulnerabilities | 0 | TBD | PENDING |
| Database integrity checks pass | ✓ | TBD | PENDING |
| Migration tests pass | ✓ | TBD | PENDING |
| Payment workflows pass (test env) | ✓ | TBD | PENDING |
| Super Admin functions verified | ✓ | TBD | PENDING |
| Admin functions verified | ✓ | TBD | PENDING |
| Retailer functions verified | ✓ | TBD | PENDING |
| Staff functions verified | ✓ | TBD | PENDING |
| Customer functions verified | ✓ | TBD | PENDING |
| Mobile service workflows verified | ✓ | TBD | PENDING |
| Responsive design tests completed | 9 viewports | 0% | PENDING |
| Accessibility checks completed | WCAG 2.2 AA | 0% | PENDING |
| Critical pages meet performance reqs | LCP≤2.5s, INP≤200ms, CLS≤0.1 | TBD | PENDING |
| Regression tests pass | 100% | 0% | PENDING |
| Rollback procedure documented | ✓ | TBD | PENDING |
| Project documentation updated | ✓ | IN_PROGRESS | IN_PROGRESS |
| Remaining limitations disclosed | ✓ | TBD | PENDING |

---

## RISK REGISTER

| Risk ID | Description | Likelihood | Impact | Mitigation |
|---------|-------------|------------|--------|------------|
| R-001 | Schema drift between code and live DB | HIGH | HIGH | Run migration safety checks; test against isolated DB |
| R-002 | Monolithic components (StoreDetail 3.8k lines) | HIGH | MEDIUM | Refactor incrementally with tests |
| R-003 | Duplicate navigation systems | MEDIUM | MEDIUM | Consolidate to single source of truth |
| R-004 | Missing design tokens causing visual bugs | HIGH | MEDIUM | Complete design token audit; define all referenced tokens |
| R-005 | Edge function secrets not configured locally | MEDIUM | HIGH | Document required secrets; use Supabase local dev |
| R-006 | Payment integrations require live credentials | HIGH | HIGH | Use sandbox/test credentials only |
| R-007 | No separate multi-agent runtime (sequential execution) | CERTAIN | MEDIUM | Disclose limitation; logical separation in docs |
| R-008 | cPanel deployment target specific config | MEDIUM | MEDIUM | Verify deployment scripts work |

---

## COMMUNICATION LOG

| Date | Agent | Action | Artifact |
|------|-------|--------|----------|
| 2026-12-09 | MASTER-00 | Repository discovery complete | SYSTEM_ARCHITECTURE.md |
| 2026-12-09 | MASTER-00 | Route audit complete (175 routes) | .ai/audits/route-audit-desktop.json |
| 2026-12-09 | MASTER-00 | Design token audit complete | .ai/audits/design-tokens.json |
| 2026-12-09 | MASTER-00 | Master plan created | MASTER_PLAN.md |
| 2026-12-09 | MASTER-00 | Project memory structure created | .ai/ directories |

---

## NEXT ACTIONS

1. **Immediate (Agent 01)**: Complete TypeScript strict mode audit, fix build/type errors
2. **Immediate (Agent 02)**: Fix console errors on all 175 routes, resolve missing design tokens
3. **Immediate (Agent 04)**: Complete database schema documentation, fix schema drift
4. **Immediate (Agent 11)**: Complete design system documentation (DESIGN_SYSTEM.md)
5. **Parallel (Agent 03)**: Enumerate all API endpoints
6. **Parallel (Agent 05)**: Begin security audit (auth, authz, headers)
7. **Parallel (Agent 06/07)**: Begin admin dashboard functional audits

---

*This document is the single source of truth for project status. All agents must read before starting and update after completing verified work.*
| T-045 | 10-Services | EMI calculator & application | P1 | PENDING | T-001 |
| T-046 | 10-Services | Delivery & tracking | P1 | PENDING | T-001 |
| T-047 | 11-UIUX | Design system completion | P0 | IN_PROGRESS | T-001 |
| T-048 | 11-UIUX | Homepage redesign | P1 | PENDING | T-047 |
| T-049 | 11-UIUX | Marketplace & product pages | P1 | PENDING | T-047 |
| T-050 | 11-UIUX | Dashboard redesigns (all roles) | P1 | PENDING | T-047 |
| T-051 | 11-UIUX | Accessibility (WCAG 2.2 AA) | P0 | PENDING | T-047 |
| T-052 | 12-Search | Intelligent product search | P1 | PENDING | T-011 |
| T-053 | 12-Search | Recommendations & chatbot | P2 | PENDING | T-052 |
| T-054 | 13-Finance | Payment workflow testing | P0 | PENDING | T-040 |
| T-055 | 13-Finance | Refund & settlement workflows | P1 | PENDING | T-054 |
| T-056 | 14-Performance | Bundle optimization | P1 | PENDING | T-001 |
| T-057 | 14-Performance | Core Web Vitals (LCP ≤2.5s, INP ≤200ms, CLS ≤0.1) | P1 | PENDING | T-001 |
| T-058 | 14-Performance | SEO audit & fixes | P1 | PENDING | T-001 |
| T-059 | 15-DevOps | CI/CD quality gates | P1 | PENDING | T-001 |
| T-060 | 15-DevOps | Health checks & monitoring | P1 | PENDING | T-001 |
| T-061 | 15-DevOps | Rollback procedures | P1 | PENDING | T-001 |
| T-062 | 16-QA | Independent verification of all fixes | P0 | PENDING | All |
- [ ] Improve commerce experience (cart, checkout, payment)
- [ ] Improve customer experience (account, orders, wishlist)
- [ ] Improve administrative dashboards (all role dashboards)
- [ ] Improve mobile usability (responsive, touch targets, PWA)

### Phase 5 — Comprehensive Verification (PLANNED)
- [ ] Run unit tests (Vitest)
- [ ] Run integration tests
- [ ] Run API tests
- [ ] Run database tests
- [ ] Run browser tests (Playwright: Chromium, Firefox, WebKit)
- [ ] Run end-to-end tests
- [ ] Run accessibility tests (WCAG 2.2 AA)
- [ ] Run security tests
- [ ] Run visual regression tests

### Phase 6 — Optimization (PLANNED)
- [ ] Improve speed (bundle size, caching, images)
- [ ] Improve database efficiency (indexes, queries)
- [ ] Improve search (full-text, filters, suggestions)
- [ ] Improve SEO (metadata, sitemap, structured data)
- [ ] Improve infrastructure (CDN, edge functions)
- [ ] Remove verified dead code

### Phase 7 — Independent Final Audit (PLANNED)
- [ ] Separate QA review of all critical functionality
- [ ] Security review
- [ ] Permissions review
- [ ] Data integrity review
- [ ] Regression test results review
- [ ] Reject release candidate if critical failures remain

### Phase 8 — Release Preparation (PLANNED)
- [ ] Merge verified changes
- [ ] Run clean builds
- [ ] Run complete release test suite
- [ ] Prepare migration plan
- [ ] Prepare rollback plan
- [ ] Prepare staging deployment
- [ ] Generate final engineering report