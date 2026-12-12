# Marketplace operations: implementation and release status

The redesigned storefront and the operational changes are available in the local workspace. Preview at `http://localhost:8080`. This is not a production release: no remote database migration, Edge Function deployment, payment, or external notification has been performed.

## Implemented workflows

| Area | Behavior |
| --- | --- |
| Store applications | Approval checks a verified account, establishes ownership atomically, and is safe to repeat. A name match alone cannot transfer ownership. A paid application remains unpublished until payment is approved. Suspended stores are not republished by renewal. |
| Sell requests | One database transaction saves intake, customer history and a private retry receipt. The retry key is bound to the exact submitted details and session identity. Missing storage, invalid receipts and history failures cannot show a success screen. Store assignment requires a published, active store with an effective paid plan. Submitted valuations remain provisional estimates. |
| Repair catalog | Public troubleshooting lives in `repair_diagnostic_guides`; private case diagnoses remain separate. Only active advice and published guide contents are publicly readable. Catalog changes require exact repair module action grants. Tool/part attachments use their actual IDs, and SEO edits persist to real columns. |
| Store administration | Profile edits write only real fields and one selected store. Paid subscription changes go through payment review. Legacy direct period extensions and cosmetic package overrides were removed from the store manager. Marketplace store cards come from published live records. |
| Subscription purchase | Pricing comes from active `store_packages`, including the configured annual price. Owners select the specific store and payment reference. A pending or rejected renewal preserves existing paid access. Approval extends the remaining period once. |
| Entitlements | The effective package falls back to Free when the paid period expires, the subscription is disabled, or the catalog package is inactive. Client requests cannot extend their expiry or grant a paid package directly. |
| Store team | Owners add existing verified accounts, choose explicit module permissions, edit access and remove membership. Access is stored in `store_admins`; the separate `store_staff` personnel directory is not treated as the authorization record. The database serializes additions/reactivations against the current plan capacity. Owners do not consume a team seat. |
| Repairs | Store eligibility and assignment are checked centrally. Operators quote after inspection. Only the customer can approve, using their account or the exact secret tracking token returned at booking. Approval includes the displayed final price; a changed quote must be reviewed again. Operators cannot silently raise an approved price or start work without consent. |
| Exchanges | An estimate is distinct from an inspected offer. Store operators contact, inspect and offer; only the owning customer can accept the current offer revision. Verified email matching can attach a guest submission to that customer's account. |
| Checkout | Quantities must be integers from 1 to 10. Database catalog prices replace client totals. Store inventory is locked and reserved atomically; idempotent checkout does not reserve it twice. Reference catalog cards cannot be purchased. |
| Online payment | A payment attempt is bound to one order, provider, amount and reference. Session retries reuse saved references. Verification requires a complete matching provider receipt before the order, commission and payout work is committed. Demo providers cannot settle live orders. |
| Fulfillment | Each store advances its own fulfillment through permitted states. Stale updates are rejected. Unpaid online orders cannot ship. Cancellation restores inventory once and is blocked while a payment may still be in flight. Delivered cash orders require an authorized recorded collection. |
| Administration | Platform module/action grants are checked by the lifecycle database functions. Store identity, publication, membership and subscription fields have database guards. Browser role resolution uses persisted role assignments and denies access on permission-loading errors. |

The nine additive migrations run from `20261021085000_admin_authorization_hardening.sql` through `20261021100000_sell_intake_integrity.sql`. Apply them in timestamp order against a staging copy of the actual schema. The later migrations add canonical team membership, store profile permissions, repair catalog publishing and SEO, and atomic sell-request intake. `src/integrations/supabase/schema.ts` records the local repair catalog and sell-intake contracts until the database snapshot is regenerated. It does not assert that the remote database already includes those migrations.

The three payment Edge Functions are `create-order-secure`, `create-payment-session`, and `verify-payment`. Provider secrets stay on the server. `SITE_URL` must point to the intended environment; `ALLOW_SANDBOX_PAYMENTS=true` is an explicit test-environment switch. Khalti uses the documented live and sandbox API hosts. A Khalti initiation whose result is ambiguous is held for reconciliation rather than creating another potentially chargeable transaction.

## Verification

Run from the repository root with Node satisfying `package.json` and the existing dependencies installed:

```sh
npm test
npm run test:marketplace
npm run test:marketplace-pages
npm run test:marketplace-management
npm run test:commerce-db
npm run typecheck:edge
npm run typecheck
npm run check-routes
npm run check:migrations
npm run build
```

Latest completed verification for the marketplace work: 192 unit tests across 26 files; 128 isolated database assertions; nine management browser journeys; 12 public page journeys; 12 homepage checks including six responsive widths; no ESLint errors in the changed TypeScript and test files (114 warnings remain). Route checks found 264 consistent routes. The separate Edge Function type check passed. The full application type check still fails: the latest run reports 424 diagnostics. The repaired catalog, diagnostics, sell-intake, store manager, store directory and marketplace store-card files have no diagnostics in that run. The total also includes festival modules added separately in the shared workspace. The production bundle passed (`vite build`, 29 seconds). It is not a semantic type check. The localhost preview returned HTTP 200 after verification.

The browser scripts need the Vite server running on port 8080 (or set `MARKETPLACE_BASE_URL`). Run the browser suites sequentially on memory-constrained machines. They intercept Supabase traffic; successful mocked checkout is not evidence of a live provider payment. Management checks cover invoice rejection/verification, per-store fulfillment and rejection recovery, annual renewal for a selected store, team access and capacity UI, changed repair quotes, selected-store settings, administration search, repair guide tools and SEO, and public troubleshooting. Localhost visitor analytics is disabled so a preview does not create production visit records.

The database harness connects only to localhost on a non-default PostgreSQL port (default `55439`), creates a uniquely named temporary database, and drops that database in `finally`. It refuses port 5432. This session uses PostgreSQL 16 from `/usr/local/opt/postgresql@16/bin`; override `TEST_PG_BIN` and `TEST_PG_PORT` on another machine. The isolated server must already be running. It does not reset an existing Supabase project.

The fixture uses the checked-in database snapshot, selected historical lifecycle triggers and explicit test dependencies. Rate limiting and payout/commission helper dependencies are stubbed for the isolated tests. Therefore passing tests establish the tested lifecycle invariants, not compatibility with every historical migration or a live provider. The SQL assertions also run the new restrictive policies alongside permissive legacy policies to check that common bypasses are rejected.

Generated logs and screenshots remain under ignored `.tmp/`: `database-validation`, `marketplace-validation`, `marketplace-pages-validation`, `marketplace-management-validation`, and `marketplace-pages-preview`. The targeted accessibility scan found no automated WCAG A/AA violations on the checked auth, contact and marketplace pages at 375 and 1440 pixels; manual accessibility testing remains necessary.

## Remaining release blockers

- The full semantic TypeScript check has hundreds of existing integration errors. The latest completed run reports 424 diagnostics, including 82 in festival modules added separately while this work was in progress. Earlier checks reported 744, then 520, then 399 before the latest store and intake fixes. Remaining errors include schema mismatches in listings, device verification, store dashboards, credit/content modules and the new festival feature. A successful Vite build is not a substitute for resolving them.
- The historical migrations and the inspected remote schema disagree. The local lifecycle fixture is intentionally limited. Replay and validate the migrations against an actual staging clone, review unmapped legacy subscriptions, regenerate types, then remove the temporary RPC contract casts. The repaired frontend and its corresponding migrations/functions must ship together.
- Complete the authorization review for legacy CRUD modules. The new lifecycle functions and membership safeguards do not prove every pre-existing table policy or administrative screen is correct. Legacy `store_staff` personnel records are not automatically converted into permission grants.
- Verify eSewa and Khalti initiation, callback, retry and reconciliation with real sandbox credentials and the deployed functions. Add an operational reconciliation process for ambiguous provider requests, monitoring and scheduled subscription expiry before launch.
- Exercise application approval, repair consent, exchange response, multi-store fulfillment, refunds and recovery in staging with separate customer, owner, employee and platform accounts. General refund processing is not implemented by this change.
- SMTP/SMS delivery, real booking notifications, backups, scheduled jobs and production hosting remain environment configuration work. A saved request or status is not a promise that an external message was delivered.

## Research references

The implementation follows Supabase's documented [row-level security model](https://supabase.com/docs/guides/database/postgres/row-level-security) and [database-function security guidance](https://supabase.com/docs/guides/database/functions). Provider host and receipt handling were checked against [Khalti ePayment documentation](https://docs.khalti.com/khalti-epayment/) and [eSewa ePay documentation](https://developer.esewa.com.np/pages/Epay). The visual and accessibility references are recorded in [marketplace-redesign.md](marketplace-redesign.md).


## 23 October feature additions

See [the feature audit](marketplace-feature-audit.md) for the six homepage collections, reviewed festival campaigns, EMI inquiry lifecycle, provider gaps and new migration order. The isolated database suite now includes 146 assertions; unit tests total 208. These additions have not been applied to the connected production database.
