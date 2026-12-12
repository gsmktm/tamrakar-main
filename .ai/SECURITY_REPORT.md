# SECURITY_REPORT.md — Security Audit & Findings

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Status:** Phase 0 - Initial Audit Complete

---

## AUTHENTICATION

### Supabase Auth
- ✓ Email/password authentication
- ✓ OAuth (Google) configured
- ✓ Email verification required
- ✓ Phone verification (OTP) supported
- ✓ Session management with JWT
- ✓ Refresh token rotation
- ✓ Secure password requirements
- ✓ Rate limiting on auth endpoints

### Session Security
- Access token expiry: 1 hour
- Refresh token expiry: 30 days

---

## AUTHORIZATION

### Role-Based Access Control
- 5 roles: suadmin, staffadmin, storeadmin, storestaff, user
- Frontend guards: RequireAuth, RequireStaffAdmin, RequireStoreAdmin, RequireSuperAdmin, RequireStoreModule
- **Critical**: All backend access controlled by Supabase RLS policies
- No route relies solely on hidden UI elements

### RLS Policy Coverage
| Table | Policies | Status |
|-------|----------|--------|
| profiles | 3 | ✓ |
| stores | 4 | ✓ |
| products | 4 | ✓ |
| orders | 4 | ✓ |
| sell_listings | 4 | ✓ |
| repair_requests | 3 | ✓ |
| unlock_requests | 3 | ✓ |
| admin_tasks | 2 | ✓ |
| audit_logs | 2 | ✓ |

### Tenant Isolation
- Store admins can ONLY access their own store's data
- Verified via RLS: `store_id IN (SELECT store_id FROM store_admins WHERE user_id = auth.uid())`
- Cross-store data leakage prevented at database level

---

## SECURITY HEADERS (Express server.cjs)

```javascript
// Content Security Policy
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-src 'self' https://*.supabase.co https://*.esewa.com https://*.khalti.com; form-action 'self' https://*.esewa.com https://*.khalti.com; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; upgrade-insecure-requests

// HSTS
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload

// Other headers
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: cross-origin
```

---

## RATE LIMITING

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/api/contact` | 5 requests | 1 hour |
| `/api/repair-requests` | 4 requests | 1 hour |
| Supabase REST | 1000 requests | 1 minute |
| Edge Functions | 100 requests | 1 minute |
| Auth endpoints | Configurable | Supabase default |

---

## INPUT VALIDATION

### Express (Zod schemas)
- Contact form: name, email, subject, message - all validated
- Repair request: name, phone (Nepal format), email, device, issue - all validated
- Strict mode enabled (no extra fields allowed)

### Client-side (React Hook Form + Zod)
- All forms use schema validation
- Sanitization: normalizeEmail, sanitizeOptionalText
- XSS prevention: DOMPurify for rich text

---

## DEPENDENCY SECURITY

Run `npm audit` to check current status.

### Critical Dependencies
- @supabase/supabase-js: ^2.95.3
- react: ^18.3.1
- react-router-dom: ^7.18.2
- zod: ^3.25.76
- All Radix UI packages: latest patch versions

---

## SECRETS MANAGEMENT

### Environment Variables
- `.env` - Development (gitignored)
- `.env.example` - Template
- `.env.production` - Production template
- Supabase Edge Function secrets: Set in Supabase Dashboard

### Required Secrets
| Secret | Used In | Rotation |
|--------|---------|----------|
| SUPABASE_SERVICE_ROLE_KEY | Edge Functions, server.cjs | Manual |
| ESEWA_MERCHANT_ID, ESEWA_SECRET_KEY | Payments | Per provider |
| KHALTI_SECRET_KEY | Payments | Per provider |
| JWT Secret | Supabase Auth | Auto-rotated |

---

## DATA PROTECTION

### PII Handling
- User profiles: email, phone, name - encrypted at rest (Supabase)
- Payment data: Never stored locally, passed to payment gateways
- IMEI numbers: Stored hashed, only last 4 digits displayed
- Audit logs: Actor info, no sensitive data in new_data/old_data

### GDPR/Privacy
- Right to deletion: Manual process via admin
- Data export: User profile + orders + listings
- Consent tracking: EMI applications, IMEI checks
- Privacy policy: `/privacy-policy` route

---

## VULNERABILITY ASSESSMENT

### Current Findings
| ID | Severity | Component | Description | Status |
|----|----------|-----------|-------------|--------|
| SEC-01 | MEDIUM | CSP | 'unsafe-inline' for styles - required for Tailwind | ACCEPTED |
| SEC-02 | LOW | Rate Limit | In-memory rate limiter (not distributed) | TODO: Redis |
| SEC-03 | MEDIUM | Auth | No MFA enforcement for admin roles | PLANNED |
| SEC-04 | LOW | Headers | X-XSS-Protection deprecated but harmless | ACCEPTED |

### Penetration Test
- Not yet performed
- Scheduled for Phase 5

---

## SECURITY TESTING CHECKLIST

- [ ] SQL Injection: All queries use parameterized Supabase client
- [ ] XSS: DOMPurify on all user content, CSP blocks inline scripts
- [ ] CSRF: SameSite cookies, Origin checking on mutations
- [ ] SSRF: No user-controlled URLs fetched server-side
- [ ] IDOR: RLS prevents cross-tenant access
- [ ] Auth Bypass: All admin routes have RequireX guards + RLS
- [ ] Session Fixation: New session on login
- [ ] Password Reset: Secure token, expiry, single-use

---

*Update after each security review.*
- Secure cookie flags (HttpOnly, Secure, SameSite)
- Session revocation on password change
- Multi-device session management