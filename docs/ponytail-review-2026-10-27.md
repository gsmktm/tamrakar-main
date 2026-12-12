# Ponytail review — 27 October 2026

What this repo does: Tamrakar connects shoppers to electronics, local stores, repairs, exchanges and financing inquiries. The audit assumes multiple customers and stores using the platform concurrently.

What this change does: It refines product, editorial, store and cart presentation while removing unsupported stock and verification claims. It also fixes checkout retries and adds checks before deployment.

## Must fix findings addressed in this pass

1. **Store fallback data appeared as real inventory** (`src/pages/StoreDetail.tsx`).
   - What this is: Empty or failed queries generated devices, accessories and repair services with prices and quantities.
   - Problem: Customers could see stock and service-price claims that the store never published.
   - Fix: Removed the generators and query fallbacks. Failed requests show a reload action. Published inventory remains available.
   - If skipped: Customers could act on false availability, pricing and scarcity claims.

2. **Subscriptions implied independent verification** (`src/pages/StoreDetail.tsx`).
   - What this is: Diamond service cards advertised a verified partner and priority service. Moderated reviews were described as verified customer reviews.
   - Problem: A paid tier and moderation do not establish verification or purchase history.
   - Fix: Verification labels use the store verification field. Reviews say customer reviews; unsupported service promises were removed.
   - If skipped: Customers would receive misleading trust signals.

3. **New reviews could hide existing comparisons** (`src/components/marketplace/HomeCollections.tsx`).
   - What this is: Both sections shared a newest-40 query before filtering by category.
   - Problem: Forty newer reviews removed all older comparisons from the homepage.
   - Fix: Query the latest four published articles independently for each category.
   - If skipped: The comparison section could falsely report no published content.

4. **Checkout retries could use stale delivery details** (`src/pages/Checkout.tsx`).
   - What this is: An order retry key outlived editable address and payment fields.
   - Problem: After order creation followed by a payment error, editing the form could still pay the original order.
   - Fix: Snapshot and freeze the submitted cart, contact, delivery and payment details before the first request. Retry with that snapshot and key, including after an uncertain network response. Provide orders and support links for changes.
   - If skipped: Customers could pay an order with different details from the form they saw.
   - Limit: The snapshot lasts while checkout is mounted. Reloading is not cross-session order recovery; customers should check their orders before starting again.

5. **Deployment could bypass failing CI** (`.github/workflows/deploy.yml`).
   - What this is: Deployment ran separately on main and only required a Vite build.
   - Problem: Vite can compile despite TypeScript errors or failing tests.
   - Fix: Run type checking, lint, unit tests, routes and migration safety before build/upload. This follows [GitHub workflow step execution](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsrun).
   - If skipped: A failing CI commit could still reach production.

## Design changes

Keep the reference navy/orange/white palette. Give products prominent prices, offers contextual actions, and editorial cards open layouts with photographic covers. Align page introductions with their content. Reduce oversized headings and decorative store effects. Improve cart totals, quantity controls and account navigation labels/icons. Mobile cart controls use their own row at narrow widths. Correct exchange-button contrast and show a contact prompt when store opening hours are unpublished.

## Ponytail commands

| Command | Applied meaning |
| --- | --- |
| `ponytail` | Full mode: smallest complete change, no new dependencies |
| `ponytail-audit` / `ponytail-review` | Repository risk audit / connected diff review |
| `ponytail-debt` | No shortcut markers found; this does not mean no technical debt |
| `ponytail-gain` | The installed skill reports benchmark averages, not measured savings for this repository |
| `ponytail-help` | Lite builds requested scope; full minimizes the solution; ultra also challenges scope. Say `normal mode` to stop |

The installed gain skill claims 53% fewer lines, 45% fewer output tokens, 26% lower cost and 41% less time across its external benchmark. The benchmark source is not bundled here and those figures were not independently verified. No per-repository token or cost savings are claimed.

Verdict: local refinements are reviewable; production release remains blocked by the existing TypeScript backlog, unapplied live migrations and provider configuration/certification gaps documented in [the feature audit](marketplace-feature-audit.md).

Not checked: live payment settlement, live migration rollout, carrier operations, every historical migration, or every administrative route. The audit focused on checkout, public store data, current homepage additions and deployment safety; it is not a claim of a complete security audit.

## Final verification — 28 October

- Production build passed after the mobile cart fix.
- 208 unit tests passed; targeted lint and route checks passed.
- 12 public page journeys passed, including checkout snapshot/key reuse after uncertain creation and payment failures, and reflow at 320/375/768/1440px.
- 10 homepage feature checks passed.
- 4 new storefront integrity checks passed: honest empty catalogs, error recovery with published inventory, mobile/desktop fit, and older comparisons surviving forty newer reviews.
- The store recovery test advances the browser clock through the shared REST client's existing 60-second outage cooldown before retrying.
- Deployment workflow YAML parsed successfully. No deployment or live migration was performed.
- No shortcut markers were found. Existing TypeScript and live integration blockers remain; a passing Vite build does not clear them.

The browser checks mock backend requests and do not prove production payment or database readiness. Store screenshots: `.tmp/storefront-integrity/store-1440.png` and `store-375.png`.
