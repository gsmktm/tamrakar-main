# SYSTEM_ARCHITECTURE.md

Verified from the repository on 2026-12-09. Baseline commit: `bbb10ea` (branch `main`).

## Stack

| Layer | Technology | Version |
| --- | --- | --- |
| UI | React + TypeScript | 18.3.1 / TS 6.0.3 |
| Build | Vite | 7.3.6 |
| Routing | react-router-dom (client side) | 7.18.2 |
| Styling | Tailwind CSS + CSS custom properties | 3.4.17 |
| Components | shadcn/ui on Radix primitives | 26 Radix packages |
| Data fetching | TanStack Query | 5.83.0 |
| Backend | Supabase (Postgres + Auth + RLS + Edge Functions) | supabase-js 2.95.3 |
| Charts | Recharts | — |
| Tests | Vitest + Playwright | 3.2.4 / 1.63.0 |
| Node engine | `>=20.20.0` | CI 24 |

57 runtime dependencies, 24 dev dependencies. Package manager: npm (`package-lock.json`).

## Runtime topology

```
Browser
  └─ React SPA (Vite build → dist/)
       ├─ MarketplaceRouteFrame (Header/Footer shell, admin route detection)
       ├─ Routes: public / staff / staffadmin / storeadmin / suadmin
       └─ TanStack Query ──► Supabase REST (anon key, RLS)
                              └─ PostgREST tables + views (mobile_catalog_view, …)

Deployment targets present in repo
  ├─ Netlify  (netlify.toml, SPA rewrite → index.html)
  ├─ Vercel   (vercel.json, /sitemap.xml → Supabase edge function)
  └─ cPanel   (server.cjs + scripts/prepare-cpanel.cjs, behind npm start)
```

## Supabase project (from `.env`, key redacted)

- Host: `tvgmnjuexdgtgtqhrjok.supabase.co`
- Edge functions: `import-gadgetbyte-products`, `import-gadgetbyte-articles`,
  `sitemap`, `auto-search-og`, `video`, `payments`, `imei-check`, `valuation-estimator`,
  `newsletter-subscribe`, `create-order-secure`, `verify-payment`,
  `create-payment-session`, `bootstrap-admin`, `cleanup-product-catalog`, `_shared/*`.
- Migrations: `supabase/migrations/*` (~90 files) + `supabase/seeds/*`.

## Key data tables (verified live via PostgREST metadata)

`products` (4,615 rows), `catalog_products` (275 price-list rows), `brands`,
`device_models`, `device_variants`, `stores`, `store_products`, `sell_listings`,
`phone_variant_prices`, `mobile_catalog_view`, `orders`, `user_roles`, `store_admins`.

> Schema drift is real: code queries `catalog_products.official_price` /`market_price`
> and `stores.reference_only`, none of which exist in the live database. Tracked in
> `BUG_REGISTRY.md` (DB-01, DB-02).

## Visual system

- Tokens live in `src/index.css` (`@layer base :root`) and `src/styles/*.css`.
- `src/styles/design-system.css` (268 lines) is imported by `App.tsx` after `index.css`.
- Route-scoped CSS: `marketplace`, `marketplace-pages`, `home-collections`,
  `repair-hub`, `unlocking`, `imei-check`, `festival`, `dynamic-theme`.
- Primary accent is `#ff681d` (orange); text/base is navy `#071629` on white.
- Radius token `--radius: 0.35rem`; Tailwind `borderRadius` maps to it.

## Known structural risks

1. `src/pages/StoreDetail.tsx` (~3.8k lines) and `SuperAdminSectionHubs.tsx` (~1.4k)
   are monoliths; navigation inside them is state-driven, not URL-driven.
2. Duplicate navigation systems exist: `components/layout/NavigationBar.tsx` +
   `MobileMenu.tsx` are no longer rendered (Header re-exports the marketplace header).
3. `/mobile-price` is redirected to `/cat/mobiles`; the legacy price page remains in the
   bundle via route redirect only (dead component `pages/MobilePrice.tsx`).
