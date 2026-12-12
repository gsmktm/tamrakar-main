# Security baseline

- Mandatory MFA for privileged newsroom accounts.
- Least-privilege RBAC.
- Confidential source identity separated from public evidence metadata.
- Validate uploads by MIME + extension + size; malware-scan before editorial access.
- Strip or redact sensitive metadata before public release.
- Rate-limit submission, login, search and write endpoints.
- Encrypt secrets and backups; TLS everywhere.
- Immutable-style audit logs for editorial and legal-status changes.
- Do not expose citizenship numbers, bank details, private phones/emails, private home addresses, or irrelevant family/minor information.
- Legal review required for criminal allegations, leaked private records and anonymous-source allegations.
