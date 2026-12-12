# Production checklist

1. Replace DEMO localStorage newsroom state with Prisma-backed repositories.
2. Add real authentication + MFA and enforce server-side RBAC.
3. Add private object storage for original evidence and separate redacted public derivatives.
4. Add malware scanning, MIME validation, file-size limits and upload rate limiting.
5. Add immutable audit log storage / append-only retention.
6. Add source archiving and SHA-256 content fingerprinting.
7. Implement exact BS/AD dates using verified stored dates or a tested calendar library; never present approximate conversion as authoritative.
8. Add legal-review gates for serious allegations and anonymous-source material.
9. Add structured ingestion connectors for official records only after each source's legal/technical access is reviewed.
10. Populate 1990–2026 real records only with source-level citations and outcome updates.
11. Add automated tests for publication guards, permissions, corrections, replies, search and citation integrity.
12. Add observability, backups, disaster recovery and incident-response procedures.
