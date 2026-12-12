# iPhoneBooking.com — Full Integration Audit
Date: 2026-09-10
Release: Hardened RC

## Executive status

This release candidate is materially safer and more internally consistent than the prior cPanel package, but it is **not valid to call the whole platform 100% production-complete yet**. The two main reasons are: (1) the latest storefront source tree is not present in the connected GitHub repository, so some storefront fixes are necessarily applied to compiled Vite output; and (2) true cross-subdomain / social SSO is not implemented in the current auth architecture.

## Verified and fixed in this RC

| Area | Status | Result |
|---|---|---|
| API syntax | PASS | 145 JS/MJS files checked; 0 syntax failures |
| Relative API imports | PASS | 368 checked; 0 unresolved |
| Route → controller handlers | PASS | 252 references checked; 0 missing exports |
| Duplicate API route signatures | PASS | Duplicate preorder status route removed |
| Prisma/package presence | PASS | Prisma schema + migrations packaged |
| Server cart | FIXED | Required `CartItem.unitPrice` / currency snapshot now written from server-owned NP/NPR pricing; active product/variant validated |
| Checkout pricing | PASS (static) | Existing order flow re-resolves product/variant/prices server-side and checks price changes |
| Payment settlement | PASS (static) | Existing payment controllers verify provider result and amount before paid settlement; not rewritten in RC |
| Release secrets | FIXED | `.env` removed from distributable API ZIP; `.env.example` sanitized; deploy requires server-side env |
| Secret heuristic scan | PASS | 0 credential-like literals detected in hardened release plaintext |
| Health endpoint | HARDENED | Production response no longer exposes env/version metadata |
| Apache headers | HARDENED | nosniff, referrer policy, frame controls, permissions policy; admin noindex |
| SEO redirects | FIXED | Key SPA aliases now HTTP 301 to canonical routes before fallback |
| Sitemap | PASS | 170 unique URLs; Privacy, Terms, Accessibility and Visit Store added |
| Broken history image requests | FIXED fallback | 52 broken local AppleWiki references reduced to 0 with a controlled local placeholder |
| Main compiled assets | PASS | Entry asset references present |

## Major route/function coverage found in the current compiled storefront

Store / product discovery, product detail, iPhone/iPad/Mac/Watch/Vision/AirPods/accessories categories, iPhone 18, compare iPhones, world price map, blog, history, pre-order, trade-in, repair, support, offers, EMI, certified pre-owned, gift cards, retailer/distributor flows, contact, track order, IMEI/device verification, warranty, returns, cart, protected checkout, profile/dashboard/orders/repairs/referral, login/register/password reset/email verification, Terms and Privacy.

## API coverage found

Auth, users, products, orders/quotes, payments, payment methods, pre-orders, pre-booking, world pricing, blog, trade-in, repairs, retailers, stores, countries, services, categories, IMEI, device passports, public forms, newsletter/contact/returns/EMI inquiry, cart, wishlist, coupons, admin analytics/orders/products/inventory/payments/gateways/SEO/CMS/audit/settings and imports.

## Security reality

The API already uses Helmet, CORS allow-listing, rate limits, JWT verification and server-side role enforcement. Checkout/order pricing is server-authoritative, which is the right direction. This RC does not change payment calculations, JWT semantics, database tables or role permissions beyond the safe cart correctness fix.

The previous API archive contained an `.env` with live-looking secret material. This RC does not include it. If the earlier archive ever left trusted private storage, rotate the database credential, Supabase service-role key, JWT secrets and payment encryption key.

## SSO status — NOT COMPLETE

Current customer/admin login is shared-backend authentication, **not true SSO**. Browser tokens are origin-scoped, so authenticating on `iphonebooking.com` does not automatically authenticate `admin.iphonebooking.com`. No complete Google/Apple OIDC flow is present in the current API release.

Production SSO should be implemented in the current source tree using Authorization Code + PKCE, state + nonce, strict callback allow-lists, account linking, server-side role authorization, secure HttpOnly sessions/cookies where appropriate, CSRF protection for cookie-authenticated mutations, session revocation and provider secrets kept server-side only.

## Source-control blocker

The connected `gsmktm/iphonebooking` repository is not the complete current cPanel monorepo source; it contains a small set of files/ZIP content rather than the current `apps/web + server + admin` source used for this release. The current cPanel package contains API source but storefront/admin are compiled builds. A future frontend rebuild could therefore overwrite compiled-only fixes. Restore/push the authoritative current source before calling the engineering system complete.

## Image reality

All known local image references in the audited storefront release now resolve or use the controlled fallback. The historical iPhone page fallback avoids broken images but is **not equivalent to having 52 curated model-specific historical artworks**. Those should be added as owned/licensed local assets in the source repository.

## Live production gate

During this audit, external access to `https://iphonebooking.com/` returned HTTP 502 from the available fetch path. Therefore the deployed production site is not independently certified healthy by this audit. Deploy-time checks must return 200 for storefront, admin and API health.

## Production-complete gate

Only label the platform COMPLETE after all of these pass on the intended production environment:

1. Authoritative current frontend/admin/server source is version-controlled and reproducibly builds.
2. Prisma migrations run successfully against the intended production database.
3. API health returns 200 and DB connectivity is confirmed.
4. Storefront and admin return 200 through DNS/SSL/CDN/cPanel.
5. Route smoke tests cover all public and protected routes.
6. Product → cart → login → quote → order → payment → verification → fulfillment → tracking is tested end-to-end.
7. Pre-order, pre-booking, trade-in, repair, wishlist, IMEI and email/SMS notification flows are tested.
8. Payment gateway sandbox/live-mode validation is complete without exposing secrets.
9. SEO canonical/robots/sitemap/schema output is checked from rendered production pages.
10. SSO is implemented and tested, or explicitly removed from the definition of “complete.”
11. Historical model-specific images replace the temporary fallback if visual completeness is required.
12. Backups, rollback and post-deploy monitoring are verified.

## Release artifact

Use `iphonebooking-cpanel-release-hardened-rc.zip` as the audited release candidate, not the earlier homepage-only patch or the prior secret-bearing API archive.
