# TEST_MATRIX.md — Functional Testing Matrix

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Status:** Phase 0 - Planning

---

## TESTING SCOPE

### Roles to Test
| Role | Description | Test Priority |
|------|-------------|---------------|
| Guest | Unauthenticated visitor | P0 |
| Customer | Registered buyer | P0 |
| Store Admin | Retailer dashboard | P0 |
| Store Staff | Limited retailer access | P1 |
| Staff Admin | Platform operations | P0 |
| Super Admin | Full platform control | P0 |

### Test Categories per Function
For EVERY function, verify:
1. Authorized access

---

## CUSTOMER JOURNEY TESTS (Agent 08)

### Registration & Login
| Test ID | Scenario | Role | Expected | Status |
|---------|----------|------|----------|--------|
| CJ-01 | Register with valid email/password | Guest | Account created, email sent | PLANNED |
| CJ-02 | Register with existing email | Guest | Error: "Email already registered" | PLANNED |
| CJ-03 | Register with weak password | Guest | Error: Password requirements | PLANNED |
| CJ-04 | Login with valid credentials | Guest | Redirect to intended page | PLANNED |
| CJ-05 | Login with invalid password | Guest | Error: "Invalid credentials" | PLANNED |
| CJ-06 | Login with unverified email | Guest | Prompt to verify | PLANNED |
| CJ-07 | Password reset request | Guest | Email sent with token | PLANNED |
| CJ-08 | Password reset with valid token | Guest | Password updated, login works | PLANNED |
| CJ-09 | Password reset with expired token | Guest | Error: "Token expired" | PLANNED |
| CJ-10 | Google OAuth login | Guest | Account linked/created | PLANNED |

### Product Discovery
| Test ID | Scenario | Role | Expected | Status |
|---------|----------|------|----------|--------|
| CJ-11 | Browse mobile catalog | Guest | Products load, filters work | PLANNED |
| CJ-12 | Filter by brand | Guest | Results filtered | PLANNED |
| CJ-13 | Filter by price range | Guest | Results filtered | PLANNED |
| CJ-14 | Search products | Guest | Relevant results | PLANNED |
| CJ-15 | Sort by price/name/newest | Guest | Order changes | PLANNED |
| CJ-16 | View product detail | Guest | All info displayed | PLANNED |
| CJ-17 | Compare products | Guest | Comparison view works | PLANNED |
| CJ-18 | Add to wishlist | Customer | Item in wishlist | PLANNED |

### Cart & Checkout
| Test ID | Scenario | Role | Expected | Status |
|---------|----------|------|----------|--------|
| CJ-19 | Add to cart | Customer | Cart updated | PLANNED |
| CJ-20 | Update quantity | Customer | Total recalculated | PLANNED |
| CJ-21 | Remove from cart | Customer | Item removed | PLANNED |
| CJ-22 | Checkout as guest | Guest | Redirect to login | PLANNED |
| CJ-23 | Checkout with valid address | Customer | Order created | PLANNED |
| CJ-24 | Checkout with invalid address | Customer | Validation errors | PLANNED |
| CJ-25 | Payment - COD | Customer | Order confirmed | PLANNED |
| CJ-26 | Payment - eSewa (sandbox) | Customer | Redirect, return, confirm | PLANNED |
| CJ-27 | Payment - Khalti (sandbox) | Customer | Redirect, return, confirm | PLANNED |
| CJ-28 | Payment failure handling | Customer | Order failed, retry option | PLANNED |
| CJ-29 | Duplicate payment prevention | Customer | Single order created | PLANNED |

### Order Management
| Test ID | Scenario | Role | Expected | Status |
|---------|----------|------|----------|--------|
| CJ-30 | View order history | Customer | Orders listed | PLANNED |
| CJ-31 | View order detail | Customer | All info shown | PLANNED |
| CJ-32 | Track order | Customer | Status updates | PLANNED |
| CJ-33 | Cancel order (pending) | Customer | Cancelled, stock restored | PLANNED |
| CJ-34 | Cancel order (shipped) | Customer | Error: cannot cancel | PLANNED |
| CJ-35 | Return request | Customer | Request created | PLANNED |
| CJ-36 | Refund processing | Customer | Refund tracked | PLANNED |

### Account Management
| Test ID | Scenario | Role | Expected | Status |
|---------|----------|------|----------|--------|
| CJ-37 | Update profile | Customer | Changes saved | PLANNED |
| CJ-38 | Change password | Customer | Password updated | PLANNED |
| CJ-39 | Manage addresses | Customer | CRUD works | PLANNED |
| CJ-40 | View notifications | Customer | List displayed | PLANNED |

---

## ADMIN DASHBOARD TESTS (Agents 06, 07)

### Super Admin (Agent 06)
| Test ID | Module | Action | Expected | Status |
|---------|--------|--------|----------|--------|
| SA-01 | Platform Overview | View analytics | Data loads | PLANNED |
| SA-02 | Store Approval | Approve/reject | Status updated, email sent | PLANNED |
| SA-03 | User Management | View/edit roles | Changes persisted | PLANNED |
| SA-04 | Product Moderation | Approve/reject | Status updated | PLANNED |
| SA-05 | Commission Config | Update rates | Applied to new orders | PLANNED |
| SA-06 | Revenue Reports | Generate report | Data accurate | PLANNED |
| SA-07 | Audit Logs | View/filter | Logs displayed | PLANNED |

### Staff Admin (Agent 07)
| Test ID | Module | Action | Expected | Status |
|---------|--------|--------|----------|--------|
| STA-01 | Product Management | CRUD products | Changes persisted | PLANNED |
| STA-02 | Order Management | View/update status | Status updated | PLANNED |
| STA-03 | Store Management | View/edit stores | Changes persisted | PLANNED |
| STA-04 | Content Management | CRUD articles | Changes persisted | PLANNED |
| STA-05 | Repair Management | View/assign | Status updated | PLANNED |

### Store Admin (Agent 07)
| Test ID | Module | Action | Expected | Status |
|---------|--------|--------|----------|--------|
| STRA-01 | Dashboard | View analytics | Store-scoped data | PLANNED |
| STRA-02 | Products | CRUD own products | Changes persisted | PLANNED |
| STRA-03 | Orders | View/update own orders | Status updated | PLANNED |
| STRA-04 | Leads | View/respond | Response recorded | PLANNED |
| STRA-05 | Payouts | View history | Accurate amounts | PLANNED |
| STRA-06 | Staff | Manage team | CRUD works | PLANNED |
| STRA-07 | Theme Builder | Customize theme | Preview works | PLANNED |
2. Unauthorized access rejection
3. Valid input
4. Invalid input
5. Empty input
6. Boundary conditions
7. Duplicate submissions
8. Concurrent requests
9. Network interruption
10. Database persistence
11. Error handling
12. UI feedback
13. Audit logging (where required)

---

## MOBILE SERVICES TESTS (Agent 10)

### Valuation (Sell Phone)
| Test ID | Scenario | Expected | Status |
|---------|----------|----------|--------|
| MV-01 | Select brand/model/storage | Options load | PLANNED |
| MV-02 | Select conditions | Price calculated | PLANNED |
| MV-03 | Submit valuation | Lead created | PLANNED |
| MV-04 | Retailer offer | Notification sent | PLANNED |

### Repair Tracking
| Test ID | Scenario | Expected | Status |
|---------|----------|----------|--------|
| RT-01 | Book repair | Request created | PLANNED |
| RT-02 | Track status | Updates shown | PLANNED |
| RT-03 | Technician assignment | Notification sent | PLANNED |
| RT-04 | Completion | Invoice generated | PLANNED |

### Device Verification (IMEI)
| Test ID | Scenario | Expected | Status |
|---------|----------|----------|--------|
| DV-01 | Valid IMEI format | Format accepted | PLANNED |
| DV-02 | Invalid IMEI format | Error shown | PLANNED |
| DV-03 | Check request | Report generated | PLANNED |
| DV-04 | Consent required | Prompt shown | PLANNED |

### EMI
| Test ID | Scenario | Expected | Status |
|---------|----------|----------|--------|
| EMI-01 | Eligibility check | Results shown | PLANNED |
| EMI-02 | Calculator | Monthly amount shown | PLANNED |
| EMI-03 | Application submit | Application created | PLANNED |
| EMI-04 | Transparent terms | All fees shown | PLANNED |

---

## CROSS-BROWSER & RESPONSIVE (Agent 02)

### Viewports to Test
| Viewport | Width | Pages |
|----------|-------|-------|
| Mobile S | 320px | All critical |
| Mobile M | 375px | All critical |
| Mobile L | 390px | All critical |
| Mobile XL | 430px | All critical |
| Tablet | 768px | All critical |
| Desktop S | 1024px | All |
| Desktop M | 1280px | All |
| Desktop L | 1440px | All |
| Desktop XL | 1920px | All |

### Browsers
- Chromium (Chrome/Edge)
- Firefox
- WebKit (Safari)

### Checks per Viewport
- [ ] No horizontal overflow
- [ ] No broken layouts
- [ ] No overlapping text
- [ ] Accessible buttons (44x44px min)
- [ ] Working navigation
- [ ] Correct modal positioning
- [ ] No layout shifts (CLS)
- [ ] Readable typography
- [ ] Keyboard navigation
- [ ] Focus indicators visible

---

## PERFORMANCE TESTS (Agent 14)

### Core Web Vitals Targets
| Metric | Target | Pages |
|--------|--------|-------|
| LCP | ≤ 2.5s | Home, Catalog, Product, Checkout |
| INP | ≤ 200ms | All interactive |
| CLS | ≤ 0.1 | All |
| Lighthouse | ≥ 90 | Representative pages |

---

## ACCESSIBILITY TESTS (Agent 11)

### WCAG 2.2 AA Checklist
- [ ] Color contrast (4.5:1 normal, 3:1 large)
- [ ] Keyboard navigation (all interactive elements)
- [ ] Focus indicators (visible, consistent)
- [ ] ARIA labels (forms, buttons, navigation)
- [ ] Heading hierarchy (h1-h6 logical)
- [ ] Alt text (all images)
- [ ] Form labels (associated, descriptive)
- [ ] Error messages (clear, associated)
- [ ] Skip links (present, working)
- [ ] Reduced motion (respected)
- [ ] Screen reader (NVDA/VoiceOver tested)

---

## REGRESSION TESTS (Agent 16)

### Automated (CI/CD)
- [ ] Unit tests (Vitest) - on every PR
- [ ] TypeScript check - on every PR
- [ ] Lint - on every PR
- [ ] Build - on every PR

### Scheduled
- [ ] Hourly: Health check + critical routes
- [ ] Daily: API smoke tests
- [ ] Weekly: Full regression + security
- [ ] Release: Complete test suite

---

*Update as tests are executed and results recorded.*