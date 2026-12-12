# Repair and unlocking service desk — October 29, 2026

Local preview: http://localhost:8080/repair and http://localhost:8080/unlocking.

## Implemented

- Navy, orange and white repair landing page with device categories, optional issue selection, paginated server search, exact database counts, empty/error recovery and manual model entry.
- Mac/laptop and tablet/iPad filters include category and model-name aliases. Out-of-stock catalog entries remain available for identifying an older device. A listing is not a promise of repair compatibility, parts availability or price.
- Product UUID, issue and eligible store selections reach the repair form. Brand/model remain editable; changing them prevents stale catalog references. Linked repair guides are retained only when they match the chosen repair device.
- Contact, preferred date and consent validation; canonical booking RPC; tracking confirmation; errors preserve entered details. Ambiguous repair responses block another submission until the customer checks with support, because the existing repair RPC has no idempotency key. No direct table-write fallback.
- Carrier unlock eligibility and official account recovery enquiries replace the static unlocking price/tool list. Authenticated submissions require ownership and data-sharing consent. The browser cannot set price, payment, operator status or customer identity.
- Unlock retries retain the same request key and payload. The SQL function validates input, records consent, rate-limits intake and returns the same saved record for a matching retry.
- Customers see their own requests and service notes. Authorized operators can assign an eligible store, move pending → processing → completed/cancelled, and record service notes. Closed inquiries cannot be edited or reassigned. SQL permissions, restrictive reads and audit logging protect the workflow.
- Fixed a product-image overflow that covered repair links, category changes that did not update the query, legacy shop-field names, unread-message query and reveal-animation class handling found during verification.

## Verification

- Production Vite build and full application TypeScript check passed.
- Focused lint passed. Route check: 268 routes; migration safety: 13 pending migrations passed.
- Isolated PostgreSQL 16: 173 assertions passed, including 27 unlock checks for identity, consent, retry, assignment, permission revocation and terminal states. Uses a disposable schema fixture, not a complete historical migration replay.
- Browser checks: three customer journeys and one admin journey passed with intercepted fixtures, no external writes. Repair selection → booking → tracking; catalog failure/recovery; unlock failure/retry → own history; admin assignment → resolution → customer-visible note.
- Responsive checks passed at 320, 375 and 1440px; nine screenshots in `.tmp/repair-validation`.
- Full unit suite: 228 tests across 31 files passed. Log: `.tmp/repair-unit-final.log`.
- Read-only live catalog query returned 4,590 records, 112 Mac/laptop matches and 22 tablet/iPad matches. These are observed counts, not hardcoded totals or independent verification of catalog specifications/prices.

## Live rollout remains separate

`20261029090000_unlock_inquiry_integrity.sql` depends on the earlier authorization, store membership and repair lifecycle migrations. It has been tested locally; this session did not apply remote SQL or deploy the app. A previous remote SQL permission denial remains respected. New enquiry/assignment functions will fail until the pending migrations are applied through the authorized deployment process.

No real customer booking, payment, carrier unlock, email or SMS was performed in tests. The wider marketplace's payment/provider and staging release requirements still apply. Disk capacity was exhausted during the final rerun; only generated project caches and older test screenshots were removed to allow verification to continue.

## Product guidance sources

- [Apple: unlock iPhone for another carrier](https://support.apple.com/en-us/109316): carrier approval is required.
- [Apple: remove Activation Lock](https://support.apple.com/en-us/108934): linked account, organization administrator or proof-of-purchase support route.
- [Google: recover an account](https://support.google.com/accounts/answer/7682439): official recovery flow; do not share passwords or verification codes.
