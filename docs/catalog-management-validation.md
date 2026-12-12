# Catalog editing and super-admin management

Updated November 16, 2026. Preview: http://localhost:8080/suadmin/catalog?tab=products and http://localhost:8080/suadmin.

## Product management

- Platform products no longer disappear because of an inner store join. Store operators remain scoped to their memberships.
- Search, store/brand/stock filters, sorting, exact totals and pagination run in the database. A server page is no longer paginated a second time. All records remain visible instead of automatically hiding presumed duplicates.
- Create and edit share validation for positive NPR prices, structured specifications and safe media URLs. Invalid availability changes show an error rather than silently turning stock off. Ratings and review counts are read-only in the editor.
- Writes require returned records before reporting success. Updates include the loaded `updated_at` version to prevent overwriting another editor. A conflict preserves the draft and refreshes the list; close and reopen to load the current product before editing again.
- Creating a product uses a stable UUID for the open form. An ambiguous save cannot create a second product with a different ID on retry. A duplicate-ID/slug error directs the operator to check the catalog before creating anything again.
- Failed saves leave the form open. Closing a changed form asks before discarding it. Save/cancel controls remain outside the scrolling fields on mobile. Store assignment is available for permitted stores; store operators cannot transfer an existing product.
- Bulk writes verify affected IDs and returned availability flags. Import tools are grouped under maintenance and limited to super admins. The current-page export is explicitly labelled. Automatic duplicate-row deletion is removed from the toolbar.

## Administration and routes

Catalog, commerce and service routes open their own workspace directly. `/suadmin/operations` retains the combined entry point. Existing product aliases and `?tab=products` links remain supported; selecting Overview on `/suadmin/products` now keeps Overview selected. Repeated focus/click events cannot insert duplicate tab history entries.

The sidebar exposes Catalog & Products, Orders and Service Desk directly. Navigation search retains focus while typing. The dashboard presents real record counts and queues, with unavailable states for failed queries. Fabricated uptime, healthy-service indicators and zero-filled activity estimates have been removed. Queue queries use the actual `unlock_requests` table and `orders.order_status` column.

## Database migration

`supabase/migrations/20261114164952_product_management_integrity.sql` adds nullable `products.video_url`, product write authorization, validation and auditing. It uses existing platform action permissions and active store memberships; store staff require the products module. Store operators cannot move products to another store or to the platform.

The migration replaces the old trigger that silently changed stock flags, normalizes numeric prices server-side, maintains the update version, rejects non-object specifications and prevents deletion when foreign-key references exist—even where legacy references use cascading deletion. Mark a referenced product out of stock instead. The checks apply to direct table writes as well as the admin editor.

Customer review triggers can update only verified aggregate totals with other product fields unchanged; direct customer product writes remain blocked. Regression checks cover rating precision and nested-trigger forgery. The obsolete order-item trigger that treated review counts as stock is removed; checkout continues reserving store inventory once. Platform products may have a null store, while checkout still requires an active published seller.

The schema overlay in `src/integrations/supabase/schema.ts` reflects the new video field. Empty video fields are omitted on new saves, so ordinary edits do not require that column before rollout. Adding a video and the new database guards require the migration.

## Uploads and imports

Primary and gallery uploads use the same validated JPG/PNG/WebP path, a 5 MB limit, unique object names and `upsert: false`. Storage rejection preserves the previous primary image. A partial gallery failure retains successfully uploaded images. The product editor blocks save and close while either upload is pending. Primary uploads are also available before a new product has an image.

Removed the catalog's hardcoded EvoStore sync and random GSMArena import paths. The GadgetByte importer now verifies the token with Auth, checks the super-admin role, allows only GadgetByte HTTPS source URLs, rejects redirects, limits response size and source wait time, and reports confirmed saves. Updates require matching source ownership and the loaded update version; seller products, stock flags, featured state and creation timestamps are preserved. New imported references remain out of stock. Failed, malformed, empty and partial import results remain visible instead of being reported as full success. Each click invokes the importer once.

Read-only upstream check on November 16: the [configured sitemap](https://www.gadgetbytenepal.com/sitemaps/products.xml) and its first product page returned HTTP 200; the product contained Product JSON-LD with an NPR offer. This checks source availability, not a hosted import or catalog write. Storage access was reviewed against [Supabase's access-control documentation](https://supabase.com/docs/guides/storage/security/access-control).

## Validation and limits

- 48 focused tests across product editing (23), uploads (6), and import authorization/source validation (19): `npx vitest run src/lib/productEditor.test.ts src/lib/productCatalogNormalization.test.ts src/lib/imageUpload.test.ts src/test/gadgetbyteImport.test.ts`.
- 223 local SQL assertions: `npm run test:commerce-db`, including 32 new product assertions. This uses a disposable database on PostgreSQL port 55439 with a schema fixture, not a complete replay of the live schema. The product migration is exercised after the existing lifecycle fixtures to test legacy data.
- Seven mocked browser journeys: `npm run test:catalog-admin`. Covers platform rows, search beyond page one, counts, failed writes, stale versions, clean creation, tab aliases/back-forward, desktop/mobile layouts, dashboard failures, read-only staff, upload retry/partial failure/save protection and import rejection/partial success. All remote requests are intercepted; no live products are changed.
- Screenshots are in `.tmp/catalog-validation/`; check logs are `.tmp/catalog-*.log`.
- Passed `npm run typecheck:edge` (now includes the importer), `npm run typecheck`, `npm run build`, `npm run check-routes` and `npm run check:migrations`. Focused ESLint reports no errors and 15 existing Fast Refresh warnings in route/hub exports.

Live database access remains unavailable: the connected Supabase integration was rechecked on November 16 and still returned no projects and denied migration access to project `tvgmnjuexdgtgtqhrjok`. No alternate credentials or write path were used. Apply pending dependencies and this migration to an authorized staging project, inspect advisors/trigger compatibility, then validate the authenticated live flow before production rollout. The importer Edge Function has not been deployed, migrations have not been applied, and authenticated hosted uploads/imports cannot be verified until the Supabase connection has management access. No live test records or storage objects were created. Reconnect the Supabase app with an account authorized for this project before continuing deployment; do not substitute another credential path for the denied connection.
