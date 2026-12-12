# IMEI checks and unlocking: implementation and provider research

Updated November 13, 2026. Local preview: http://localhost:8080/unlocking.

## What now works locally

- Responsive navy/orange IMEI panel, local checksum validation, explicit permission before a provider request, report history, and transfer of a returned device name into the service form.
- Mac and Wi-Fi-only iPad guidance uses serial-number support rather than requiring an IMEI.
- Server-side IMEICheck.net adapter, disabled by default. Missing provider fields remain unknown; a provider report never establishes ownership or Nepal registration.
- Super-admin service configuration and attempted-call limits; staff can inspect reports but cannot enable paid services.
- Owner/admin row-level access, server-only reservations, masked identifiers, keyed hashes for duplicate detection, and an audit entry for configuration changes.
- A repeated request key cannot start another provider call. A new key for the same account/device/service reuses the report within 24 hours, including when the daily budget is exhausted. No automatic provider retries.

## Where device information comes from

The IMEI checksum detects some typing errors. Its first eight digits, the TAC, identify a device type through a database. Warranty, carrier lock and blacklist status require other records; they cannot be calculated from the digits. See the [GSMA IMEI database](https://www.gsma.com/get-involved/working-groups/terminal-steering-group/imei-database/).

| Provider | Verified public information | Integration decision |
| --- | --- | --- |
| [IMEICheck.com TAC API](https://imeicheck.com/imei-tac-database-info/) | The page updated November 10 documents a free key issued by email, JSON responses and 30 requests/minute. It identifies brand/model, not lock, blacklist or warranty status. | Candidate for basic model identification. No key supplied; not connected. This supersedes the earlier 60/minute research note. |
| [IMEICheck.net developer API](https://imeicheck.net/promo-api) | Official single-check example uses POST to `https://api.imeicheck.net/v1/checks`, bearer authentication, `deviceId` and `serviceId`. | Prepared adapter. This is a separate provider from IMEICheck.com. Confirm the account's service ID, price, supported fields and customer-display permissions before enabling. |
| [SICKW](https://sickw.com/) | Offers IMEI services. Its [terms](https://sickw.com/agreement.php?doc=terms) cover account/API responsibilities and restrictions on redistribution. | Account documentation and applicable permission needed before implementing an adapter. |
| [UnlockBase](https://www.unlockbase.com/features/) | Advertises developer API features. | Obtain current authenticated API documentation; do not implement from old blog examples alone. |
| [UnlockRiver](https://unlockriver.com/), [GSMFather](https://www.gsmfather.com/), [iPhoneUnlockingStore](https://www.iphoneunlockingstore.com/), [GSMDBT](https://old.gsmdbtserver.com/) | Earlier checks did not yield a publicly verifiable request/response contract; GSMDBT returned access denied. | No guessed endpoints or integrations. Account documentation is needed. |
| [NTA MDMS](https://mdms.nta.gov.np/public) | Official Nepal registration-check form. No documented public developer API was found. | Link directly to NTA without transferring the customer's identifier. Do not scrape or infer registration from another report. |

IMEICheck.com's currently documented endpoint is `https://alpha.imeicheck.com/api/free_with_key/modelBrandName`, with `key`, `imei` and `format=json` query parameters. Its success value is spelled `succes`; its structured `object` contains brand/name/model. A future adapter must use that contract, keep keys server-side and avoid logging request URLs. It is not interchangeable with the implemented .net adapter.

Carrier unlocking and account recovery remain separate services. Apple says the [carrier handles iPhone unlocking](https://support.apple.com/en-us/109316); [Activation Lock support](https://support.apple.com/en-us/108934) follows the account/ownership recovery process. This implementation provides checks and service inquiries, not automatic lock removal.

## Deployment prerequisites and limits

1. Restore authorized Supabase access for project `tvgmnjuexdgtgtqhrjok`. The connected integration previously returned no projects and denied migration access. No alternate credential path was used.
2. Review and apply pending migrations in staging, including `20261030015907_imei_device_checks.sql`, after their existing authorization dependencies. Local assertions use an isolated PostgreSQL fixture, not a full production-schema replay.
3. Set `IMEICHECK_NET_API_KEY`, a stable random `IMEI_HASH_SECRET` of at least 32 characters, and production `ALLOWED_ORIGINS` as Edge Function secrets. Never use frontend environment variables for these secrets.
4. Deploy `imei-check`. Public capability discovery is allowed; actual reports verify the bearer token inside the handler. Configure the exact service and limits in the super-admin unlocking screen after confirming provider terms.
5. Run an explicitly authorized provider smoke check and inspect billing/results before enabling customer access. No real provider checks or customer charges were made during development.

Timeouts, pending responses and unsupported schemas remain unconfirmed. The service desk must review them in the provider account; asynchronous polling/webhooks and automated reconciliation are not implemented. The 24-hour duplicate guard is not a lifetime block. Keep the hash secret stable to retain duplicate detection. Account deletion removes the locally stored reports; other retention requirements need an explicit policy before launch.

## Reproducible validation

- `npm test`, `npm run typecheck`, `npm run typecheck:edge`, `npm run build`.
- `npm run test:commerce-db`: isolated PostgreSQL port 55439; exercises owner privacy, role restrictions, reservations, duplicate protection and budgets.
- `npm run test:imei-experience`: mocked customer/admin journeys, consent, retry identity, unknown fields, model transfer, and widths 320/375/1440. No provider or live database writes.
- Browser screenshots: `.tmp/imei-validation/`. Local logs: `.tmp/imei-*.log`.

November 13 checks: 243 tests passed in the full unit run; the focused IMEI suite then passed all 16 tests after an additional identifier-redaction regression case. All 191 database assertions and three mocked IMEI browser journeys passed. The production build, full application and Edge Function type checks, focused lint, route consistency and the changed-migration safety check also passed. The route check exposed two empty About-page device links, which now point to the catalog; TypeScript exposed a price-filter callback typo, which was corrected.

Live database rollout, function deployment and provider credentials remain pending; localhost does not mean the live service is enabled.
