# BUG_REGISTRY.md — Bug Tracking Registry

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Status:** Phase 0 - Initial Audit Complete

---

## BUG SEVERITY DEFINITIONS

| Severity | Definition | SLA |
|----------|------------|-----|
| P0 | Critical security, data loss, financial integrity | Immediate |
| P1 | Core functionality failure | 24 hours |
| P2 | Major usability or feature issue | 1 week |
| P3 | Minor functional or visual issue | 2 weeks |
| P4 | Enhancement | Next sprint |

---

## DISCOVERED BUGS (from Route Audit & Code Review)

### P0 - Critical
| Bug ID | Component | Description | Root Cause | Status | Assigned |
|--------|-----------|-------------|------------|--------|----------|
| DB-01 | Database | `catalog_products.official_price` column missing | Schema drift | OPEN | Agent 04 |
| DB-02 | Database | `catalog_products.market_price` column missing | Schema drift | OPEN | Agent 04 |
| DB-03 | Database | `stores.reference_only` column missing | Schema drift | OPEN | Agent 04 |
| SEC-03 | Auth | No MFA enforcement for admin roles | Missing feature | OPEN | Agent 05 |

### P1 - High
| Bug ID | Component | Description | Root Cause | Status | Assigned |
|--------|-----------|-------------|------------|--------|----------|
| FE-01 | Design System | 173 missing design tokens referenced | Incomplete token audit | OPEN | Agent 11 |
| FE-02 | Console Errors | 38 routes with React prop warnings | `fetchPriority` vs `fetchpriority` | OPEN | Agent 02 |
| FE-03 | Broken Images | 1 broken image found | Missing asset or wrong path | OPEN | Agent 02 |
| BE-01 | API | Legacy order endpoint disabled but referenced | Migration incomplete | OPEN | Agent 03 |
| BE-02 | API | Legacy wishlist endpoint disabled but referenced | Migration incomplete | OPEN | Agent 03 |
| DB-04 | Database | `products.video_url` column missing | Schema drift | OPEN | Agent 04 |
| DB-05 | Database | `repair_*` tables missing SEO fields | Schema drift | OPEN | Agent 04 |

### P2 - Medium
| Bug ID | Component | Description | Root Cause | Status | Assigned |
|--------|-----------|-------------|------------|--------|----------|
| FE-04 | Navigation | Duplicate navigation systems | Legacy code not removed | OPEN | Agent 02 |
| FE-05 | Components | Monolithic StoreDetail (3.8k lines) | Not refactored | OPEN | Agent 02 |
| FE-06 | Components | Monolithic SuperAdminSectionHubs (1.4k lines) | Not refactored | OPEN | Agent 02 |
| FE-07 | Routes | `/mobile-price` redirects but component in bundle | Dead code | OPEN | Agent 02 |
| BE-03 | Rate Limiting | In-memory limiter not distributed | Single instance | OPEN | Agent 15 |
| BE-04 | Edge Functions | Secrets not configured for local dev | Documentation gap | OPEN | Agent 03 |

### P3 - Low
| Bug ID | Component | Description | Root Cause | Status | Assigned |
|--------|-----------|-------------|------------|--------|----------|
| FE-08 | TypeScript | Strict mode not fully enabled | `noImplicitAny: false` | OPEN | Agent 01 |
| FE-09 | Lint | ESLint warnings in codebase | Unfixed warnings | OPEN | Agent 01 |
| FE-10 | Accessibility | Amber on white fails AA contrast | Color choice | OPEN | Agent 11 |

### P4 - Enhancement
| Bug ID | Component | Description | Status | Assigned |
|--------|-----------|-------------|--------|----------|
| ENH-01 | Performance | Bundle size optimization | PLANNED | Agent 14 |
| ENH-02 | SEO | Structured data implementation | PLANNED | Agent 14 |
| ENH-03 | PWA | Service worker enhancements | PLANNED | Agent 15 |
| ENH-04 | Testing | Visual regression tests | PLANNED | Agent 16 |

---

## BUG RESOLUTION TRACKING

| Bug ID | Fixed In Commit | Verified By | Verification Method | Closed Date |
|--------|-----------------|-------------|---------------------|-------------|
| — | — | — | — | — |

---

## REGRESSION TESTS FOR FIXED BUGS

For each fixed bug, the following must pass:
- [ ] Unit test covering the fix
- [ ] Integration test (if applicable)
- [ ] E2E test (if user-facing)
- [ ] Manual verification by different agent
- [ ] No regression in related functionality

---

*Update as bugs are discovered, fixed, and verified.*