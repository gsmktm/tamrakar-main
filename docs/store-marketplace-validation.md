# Store directory and marketplace validation

Updated November 17, 2026. Local previews: http://localhost:8080/stores and http://localhost:8080/marketplace.

## Real store references

The public directory no longer merges the old unverified store arrays or their invented paid packages, service lists and verification badges. It combines active, published database stores with these business-owned references, deduplicated by name/slug:

| Business | Published location/contact | Source checked November 16 |
| --- | --- | --- |
| Easy Mobile Care | Shop 55, 5th floor; 9801045143 | [Business contact page](https://easymobilecare.com/?page_id=39) |
| IMS Care – Samsung | Tamrakar Complex, New Road; 01-5367258 | [IMS Group service-centre page](https://imsgroup.com.np/venture/ims-care-samsung) |
| Evani Store | Ground floor, shop 1 KA; 01-4266363 | [Business website](https://evanistore.com/) |

IMS lists different service/head-office floors, so its reference profile asks customers to confirm the floor. No opening hours, ratings, inventory, paid subscription or platform-verification claim is inferred. Reference profiles provide call, website, map-search and source links; they do not pretend to accept online orders or bookings. These are local directory references, not newly created merchant accounts in the hosted database.

Directory search, service/floor/location filters, reference detail routes, and the complex map use the same directory service. Mobile filters collapse to keep shop results closer to the top. Counts and pagination apply after combining and filtering real records. Database failures show a reference-data notice. Drafts and known demo identifiers remain excluded, including on direct profile URLs.

## Marketplace flows

- Filters clear both URL and component state. Price commits and sorting reset pagination; legacy search/store aliases are removed when replaced. Invalid page and price parameters are normalized.
- Used phones filter mobile listings by used/like-new/refurbished/fair condition. Search values are quoted and literal wildcard characters escaped.
- Missing or unresolved store slugs produce an empty scoped result rather than showing every seller. Stale store lookup responses cannot replace the current selection.
- The public marketplace view is the listing source. Empty/error results no longer substitute fabricated fallback stock. Failures offer retry, and explicit marketplace/directory retries clear the client cooldown immediately.
- Listing routes reset their image/store state on navigation. Authenticated private-seller contacts are read from the active listing. Store stock uses the existing cart/checkout flow; nested cart buttons no longer trigger the card's keyboard navigation.

## Database change

`20261116152842_real_store_directory.sql` archives exact identities created by the repository's demo-store migrations. It keeps rows and linked history, clears demo verification/featured flags and sets publication to draft. The public marketplace view excludes inventory from inactive/unpublished sellers while retaining independent active listings. Private listings use their device category rather than the sale intent (`sell`); watch posts map to the marketplace smartwatch category.

This migration is local and unapplied. Supabase management access was previously denied for project `tvgmnjuexdgtgtqhrjok`; no alternative credentials were used. It requires authorized schema inspection and deployment before the hosted cleanup takes effect. Frontend demo exclusion already works in localhost.

## Checks

- 20 focused tests for public directory integrity, filter parsing, routes and submission contracts.
- 40 existing core-flow tests, with store fixtures updated to explicitly represent published, active subscriptions.
- 230 disposable PostgreSQL assertions, including seven checks for demo archival and public marketplace visibility. This is a fixture-based migration check, not a full replay of the hosted database.
- `npm run test:store-marketplace` exercises four mocked browser journeys: reference profiles/contact/filtering at 375/1440 px; directory outage/retry and demo routes; marketplace filtering/pagination/history; missing-store isolation, outage/retry, detail routing and cart.
- Build, TypeScript, focused lint, route and migration checks. Logs: `.tmp/stores-marketplace-*.log`; screenshots: `.tmp/store-marketplace-validation/`.

All browser backend requests are intercepted. These checks do not place real orders, create merchant accounts, contact businesses or apply live migrations.
