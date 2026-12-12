# Tamrakar Complex marketplace redesign

The supplied screenshot is the visual reference. The homepage now uses midnight navy `#071629`, orange `#FF681D`, white, light gray surfaces, and locally hosted Inter. The existing React/Vite application, Supabase client, authentication, cart, wishlist, comparison store, and service flows are retained.

The desktop composition follows the reference: announcement bar, sticky shopping header, Kathmandu/Himalayan technology hero, service advantages, six category cards, brand strip, trending devices, shop discovery, exchange and repair banners, pre-booking panel, three-step explanation, trust benefits, guides, newsletter, and a complete footer. On small screens the categories and devices use two columns, stores and service panels stack, and navigation moves into a keyboard-accessible drawer.

Category discovery and visible catalog breadth were informed by [Baymard’s homepage and category-navigation research](https://baymard.com/research/homepage-and-category-usability). Keyboard focus, labels, contrast and touch controls were checked against [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [W3C’s target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Primary orange buttons use dark navy text to retain readable contrast. The responsive-design and accessibility skills guided implementation.

The public website could not be retrieved by the research browser; the local repository and its read-only catalog responses supplied the implementation audit.

The new storefront lives in `src/components/marketplace/` with styles in `src/styles/marketplace.css`. Existing Header and Footer imports use the redesigned shared components. The old homepage module remains available in source but is no longer loaded by the homepage.

| Destination | Implementation |
| --- | --- |
| `/` | Redesigned homepage |
| `/products` | Existing product browser restored, including search, filters and sorting |
| `/products/:slug` | Redirect to existing `/product/:slug` detail page |
| `/categories/:slug` | Redirect to the corresponding product category |
| `/brands/:slug` | Redirect to brand-filtered products |
| `/stores` | Existing directory; service, search and floor URL filters now initialize correctly |
| `/stores/:slug` | Existing store profiles |
| `/deals` | Published offers from the actual `home_offers.is_active` schema, with real empty/error states |
| `/compare` | Existing persistent comparison flow |
| `/wishlist` | Existing persistent saved products |
| `/cart` | New cart page using the existing cart context; header drawer retained |
| `/checkout` | Existing authenticated checkout |
| `/exchange` | Existing exchange flow |
| `/repairs` | Existing repair hub and booking/tracking routes |
| `/pre-book` | Validated availability inquiry using existing `pre_bookings` |
| `/account` | Existing role-aware profile routing |
| `/orders` | Existing authenticated order history |
| `/blog`, `/blog/:slug` | Aliases to existing published articles |
| `/contact`, `/support` | Existing contact page |

Homepage product cards use backend listings and prices. When the catalog cannot be reached, browsing collections replace transactional cards without invented prices, stock, ratings or discounts. Offline reference products elsewhere are explicitly non-purchasable, have no invented rating or freshness timestamp, and carry a reference-price label. Product queries fetch live results immediately instead of treating seeded references as fresh data.

Pre-booking submits an **inquiry**, not a stock reservation. The form validates Nepal mobile numbers, asks for contact consent, handles server rejection, and shows a request reference only after a successful insert. Existing schema does not provide a customer-safe public booking-status lookup; the receipt directs customers to support with their reference. No payments or booking guarantees were added.

Newsletter signup uses the existing subscriber table, explicit consent, duplicate handling, and visible error/success states. Forms were tested with intercepted backend responses; no test subscriptions or bookings were written to production. Configured social links are preserved; unconfigured social accounts are omitted.

The hero, store-category photographs, service banners, and accessory/wearable category art are generated illustrations. They are category/campaign imagery, not photographs attributed to named registered stores. Named store links come from the existing directory. Product artwork is sourced from the existing GSMArena catalog and Apple’s MacBook Air M3 imagery; editorial photographs come from Unsplash. Brand SVGs come from Simple Icons, with their viewboxes adjusted for legibility. Campaign and category assets are served locally from `public/marketplace/`, and generated campaign images are compressed WebP files. Dynamic product images retain their catalog URLs.

Validation commands:

```sh
npm run dev
npm run test:marketplace
npm run test:marketplace-pages
npm run test:marketplace-management
npm test
npm run check-routes
npm run build
```

`scripts/verify-marketplace.mjs` covers section rendering, device filters, persistent wishlist/comparison, cart dismissal, search, route aliases, consent, form validation, rejected/successful submissions, offline fallback, responsive overflow, and mobile drawer focus. It intercepts all Supabase traffic and creates no production records. Chrome is used when installed, with Playwright Chromium as a fallback.

The browser checks cover 320, 375, 414, 768, 1024 and 1440px. Automated WCAG A/AA scans of the redesigned page at 375px and 1440px found no violations; this is automated evidence, not a claim of complete accessibility certification. Live catalog rendering was also visually reviewed in Chrome. Full-repository semantic TypeScript checking reports hundreds of integration errors; the Vite build and targeted ESLint checks are separate evidence. See [marketplace-lifecycle.md](marketplace-lifecycle.md) for the operational changes and release blockers.

Local test evidence and desktop/mobile screenshots are saved under `.tmp/marketplace-validation/` and `.tmp/marketplace-preview/`. These generated review artifacts are ignored by Git.

No deployment, remote database migration, production data edit, payment, or external message was performed. Checkout, subscriptions, repairs, exchanges and store administration now include additional local implementation and isolated database checks, documented in [marketplace-lifecycle.md](marketplace-lifecycle.md).
