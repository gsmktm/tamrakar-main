# Marketplace feature audit — updated 26 October 2026

The requested homepage collections and festival/EMI additions are implemented locally. This is **not a production release sign-off**. New database migrations have only been exercised on an isolated PostgreSQL fixture, not applied to the connected Supabase project. Existing TypeScript/schema drift and provider activation remain release blockers.

## Functional coverage

| Module | Implemented paths and persistence | Remaining work before production |
| --- | --- | --- |
| Shopping | Product/category/brand browsing, filters, comparison, wishlist, cart, checkout; server-priced orders, inventory reservation, idempotency and per-store fulfillment | Resolve existing catalog/variant schema drift; run complete staging inventory/order tests with real catalog records |
| EMI | `/emi-calculator` (`/emi` alias), verified bank/tenure selection, deposits, reducing-balance estimates, processing fees and total payable; signed-in consent inquiry with idempotent server receipt; own inquiry history; admin follow-up | Admin must verify real bank/merchant terms; this is a financing inquiry, not bank underwriting, approval or disbursement |
| Exchange / sell | Condition and valuation intake, store inspection/offer revisions, customer acceptance, completion and audit history; sell intake is atomic and retry-safe | Real pickup scheduling and carrier operations need an operating workflow; estimates remain provisional until inspection |
| Repair | Catalog/diagnosis advice, request, store assignment, inspection, quote, customer consent and tracking; private case diagnoses are protected | End-to-end staging exercise with store staff and notifications; cancellation/refund operations remain separate |
| Comparison | `/compare` with real products/specifications; Latest Comparisons links published comparison articles | Publish comparison content; no invented spec values or editorial verdicts |
| Payments | eSewa/Khalti server initialization and verification, COD, production readiness gating; subscription bank-transfer review | ConnectIPS and customer checkout bank transfer are **not implemented**. Merchant credentials, callback URLs, reconciliation/refunds and real sandbox/staging provider certification are required |
| Delivery | Shipping address, store fulfillment milestones and tracking references; unpaid online shipments blocked | Carrier integration, live rate quotes, pickup appointments and proof of delivery need implementation/operational setup |
| Customer account | Orders, repairs, wishlist, profile and financing inquiries with owner-only financial/contact data | Customer notification delivery and support escalation require configured services and staging verification |
| Promotions | Festival admin at `/suadmin/festival-offers`, `/staffadmin/festival-offers`, legacy `/admin/festival-offers`; schedules in Nepal time, active windows, placements, impression/click deduplication | Real campaigns need reviewed artwork, terms and dates. Sample percentage discounts are disabled by migration. Clicks award no points, cashback or money |
| Content/support | Existing guides, review/article pages, contact intake and chatbot administration; published editorial collections on home | Publish reviewed content and configure support operations; chatbot answers are not a substitute for order/repair state |
| Store subscriptions/admin | Canonical plan entitlements, payment review, renewal periods, staff limits, store membership and permissions, repair/exchange eligibility | Apply migration chain in staging; verify legacy staff-only onboarding and production email/account provisioning |

## Homepage collections and controls

- **Featured Gadgets:** `products.featured=true`, in stock, newest first; Product Manager controls selection.
- **New Arrivals:** in-stock catalog rows ordered by `created_at`; this means newly added to this catalog, not an invented manufacturer launch date.
- **Top Deals:** active `home_offers`, ordered by admin sort order. No derived discount or fake original price.
- **Upcoming Products:** active `phone_models` with `is_upcoming=true`; Mobile Master controls publication. Clicking carries the model into `/pre-book` as an inquiry without payment or stock reservation.
- **Latest Comparisons / Latest Reviews:** published `articles` with the matching category, newest first; Article Manager controls content.
- Empty collections preserve navigation and explain the absence of published records; failed catalog requests offer retry.
- Festival placements are `homepage_hero`, `homepage_mid`, `marketplace_top`, `marketplace_mid`, `category_top`, `product_detail`, `store_page`, and `mobile_banner`. Banner rotation is manual; viewing a banner records at most one impression per session/campaign. Unsupported audience targeting is not exposed in the admin form.

## New database contracts

Apply the earlier lifecycle migrations described in `marketplace-lifecycle.md`, then:

1. `20261022000000_festival_offers.sql`: original festival tables and functions.
2. `20261023090000_festival_integrity.sql`: disables unreviewed seeded discounts/rewards, exact `content_pages` permissions, anonymous safe reads, authenticated identity in tracking, deduplication and schedule validation. Apply immediately after the original migration; do not expose the original functions alone.
3. `20261023091000_emi_workflow_integrity.sql`: plan eligibility fields, verified publication, immutable submitted financial snapshots, authenticated private inquiry records, server estimates, consent and rate limit.

The local schema overlay explicitly models these pending migrations. It does not assert they exist remotely. EMI inquiries preserve the plan snapshot and calculated estimate; later plan edits do not rewrite existing applications.

## Research informing the implementation

- [Khalti ePayment documentation](https://docs.khalti.com/khalti-epayment/) requires server initiation and payment lookup. A return page alone is not payment verification.
- [NCHL merchant enrollment](https://doc.connectips.com/docs/connectIPS-Gateway/cips-core-module) requires bank/NCHL enrollment and merchant/application configuration. [Merchant interface](https://doc.connectips.com/docs_npiqrgt/connectIPS-Gateway/merchant-interface) describes callback registration and payment validation. ConnectIPS is therefore not presented as ready merely because a logo or configuration row exists.
- [Nabil Installment](https://cdn.nabilbank.com/services-payments/services/nabil-installment) describes cardholder eligibility, participating merchants and processing-fee/tenure differences. The UI consequently treats zero interest and zero total fees as separate concepts and leaves final eligibility to the bank. No bank-specific rates from research were seeded as current offers.
- [WCAG reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and [pause, stop, hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) inform responsive cards and manual banner controls.
- The public Tamrakar site returned HTTP 502 during research. The supplied screenshot and existing local application were used as the design reference.

## Verification

- Production build passed; 208 unit tests across 28 files passed.
- Isolated PostgreSQL harness: 146 assertions passed, including campaign publication, spoofed tracking identity, no rewards, duplicate events, anonymous plan reads, consent/deposit checks, retry receipts and customer privacy.
- Ten new public Playwright checks passed against mocked backend traffic, including the six collections, festival tracking, upcoming-device prefill, EMI totals, empty/error states and 375/768/1440 pixel layouts.
- Five additional festival admin browser checks passed: validation, rejected draft preservation, activation, identity-preserving edits and soft deletion, including Nepal-time conversion from a browser in New York.
- Route consistency and 12 changed-migration safety checks passed. Targeted lint passed. The latest full type check reported 246 repository-wide errors; the new festival, collection, EMI and repaired tracking components had no diagnostics. Type checking remains a release gate.
- Browser tests use only mocked API responses. They do not prove remote migrations, live provider settlement, delivery, email or bank approval.
