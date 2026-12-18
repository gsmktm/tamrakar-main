# Marketplace store discovery

## Public experience

`/marketplace` has an editable slogan banner, up to four Diamond store cards, up to four Gold store cards, and used phones grouped by store. Store filters, searches and category results retain their existing listing flow.

The server samples the complete eligible pool using a random client seed. The default interval is 15 seconds, configurable between 10 and 120 seconds. Rotation pauses during hover, keyboard focus, hidden tabs and reduced-motion preferences. Visitors can pause or manually request another selection. Smaller pools show only actual stores; no merchant accounts or inventory are fabricated.

| Effective package | Marketplace | Store themes |
| --- | --- | --- |
| Free | Directory profile; no merchant inventory feed | Directory, Basic |
| Silver | Available used-phone inventory grouped by store | Directory, Basic, Modern, Editorial, Premium; colors |
| Gold | Silver benefits plus four shared Gold positions when featured placement is enabled | Silver themes, colors, layout and banners |
| Diamond | Used inventory plus four shared Diamond positions when featured placement is enabled | All eight themes, including Luxury, Atelier and Custom |

Catalog prices, listing limits and feature switches remain authoritative. Membership does not automatically verify a store. Independent sellers can still publish eligible listings without a merchant subscription.

## Management

- `/suadmin/settings` → **Marketplace**: slogan, description, image, section switches and rotation interval. Stored in `app_settings.marketplace_settings` through existing admin RLS.
- `/suadmin/subscriptions`: package prices, limits, feature switches and enabled status; payment verification; audited administrative activation, suspension, cancellation and expiry. Administrative changes require subscription approval permission and a reason. They do not mark invoices as paid or publish draft stores.
- The store subscription screen explains effective benefits and publication/activation blockers. The theme builder uses the same effective package and retains saved paid settings when an expired store edits basic information.

## Database deployment

Apply only `supabase/migrations/20261212000000_marketplace_subscription_storefronts.sql` after inspecting the target schema and confirming its prerequisites. Do not push unrelated pending repository migrations wholesale.

Prerequisites include the canonical `store_packages` relationship, subscription lifecycle/approval functions, store theme rank helper, and existing public listing/table RLS. Public views use `security_invoker`; existing underlying SELECT grants and RLS remain applicable. The migration adds:

- Runtime subscription checks, including disabled packages, future starts and conflicting disabled subscription rows.
- `public_marketplace_stores`, a public projection restricted to active, published, non-demo, entitled stores.
- An updated `public_marketplace_items` view with effective tiers and available stock.
- `get_marketplace_storefronts(p_seed, p_limit)` returning bounded tier arrays, used-phone groups and eligible pool counts.
- `admin_set_store_subscription(...)`, an atomic, permission-checked override synchronizing both subscription records with an audit event.
- Theme enforcement matching the frontend catalog.

**Hosted status:** not applied. The connected Supabase account denied access to project `tvgmnjuexdgtgtqhrjok`, including the December 13 recheck. Local tests use disposable fixtures, not the hosted schema. After deployment, test anonymous storefront reads and an authorized activation on the target project.

## Verification

Completed checks: 60 unit/core-flow tests, 265 disposable PostgreSQL assertions, responsive light/dark browser checks at five widths, banner save/rejection and activation UI journeys, new-module lint, route checks, and Vite production build. The build's SEO prerender step skipped because its fetch failed. The repository-wide TypeScript check still reports unrelated pre-existing errors. A truncated JSX closing block in `ShippingPolicy.tsx` was repaired to restore the build.

```sh
npm test -- src/lib/marketplaceStorefronts.test.ts src/lib/storePackageRuntime.test.ts src/test/core_flows.test.ts
node scripts/verify-marketplace-subscriptions-db.mjs
node scripts/verify-marketplace-showcase.mjs
```

The database runner creates and deletes its own temporary PostgreSQL cluster. It never connects to Supabase. Browser tests mock backend requests, use an isolated local Vite server, and cover rotation, reduced motion, responsive light/dark layouts, filtered links, failure/retry, banner saves and administrative activation. Logs and screenshots are under `.tmp/marketplace-showcase/`.
