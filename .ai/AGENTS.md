# AGENTS.md — Tamrakar Complex engineering operating model

## Execution model (disclosed limitation)

This environment has **no separate multi-agent runtime**. The "Master Orchestration Agent"
(MASTER-00) executes every specialist responsibility **sequentially in one process** and
records each phase in `.ai/`. Task ownership is therefore *logical*, not concurrent. Any
claim of parallel agent execution would be false.

## Roles (logical agents)

| Agent | Responsibility | Primary artefacts |
| --- | --- | --- |
| MASTER-00 | Orchestration, registry, integration, release gate | `.ai/PROJECT_STATUS.md`, `.ai/MASTER_PLAN.md` |
| 01 Architecture | Repo map, dependency + code-quality audit, build/type health | `.ai/SYSTEM_ARCHITECTURE.md` |
| 02 Frontend | Routes, pages, navigation, states, responsiveness | `.ai/ROUTE_REGISTRY.md` |
| 03 Backend/API | Supabase access layer, edge functions, validation | `.ai/API_REGISTRY.md` |
| 04 Database | Schema, migrations, integrity, RLS | `.ai/DATABASE_SCHEMA.md` |
| 05 Security | Authn/authz, secrets, headers, least privilege | `.ai/SECURITY_REPORT.md` |
| 06–07 Admin/Store | Super admin, staff, retailer dashboards | `.ai/PERMISSION_MATRIX.md` |
| 08 Customer | Buyer journeys, checkout, account | `.ai/TEST_MATRIX.md` |
| 09–10 Commerce/services | Catalog, valuation, repair, unlocking, EMI, delivery | `.ai/TEST_MATRIX.md` |
| 11 UI/UX | Design system, tokens, link/shape consistency, a11y | `.ai/DESIGN_SYSTEM.md` |
| 12 Search/AI | Search, recommendations, chatbot safety | `.ai/API_REGISTRY.md` |
| 13 Finance | Payments, refunds, settlements | `.ai/TEST_MATRIX.md` |
| 14 Performance/SEO | Bundles, CWV, metadata, sitemap | `.ai/PERFORMANCE_REPORT.md` |
| 15 DevOps | Build, CI, deploy, rollback | `.ai/DEPLOYMENT_GUIDE.md`, `.ai/ROLLBACK_PLAN.md` |
| 16 QA | Independent verification of every fix | `.ai/audits/*.json`, `.ai/BUG_REGISTRY.md` |

## Operating rules actually enforced here

1. Read the repository before changing architecture.
2. Preserve business logic and customer data.
3. No destructive database operations; price/data writes require valid credentials + backup.
4. Never fabricate test results; every status in `.ai/` is backed by a command log.
5. Never weaken security to make a test pass.
6. Fixes must be verified by a *different* check than the one used to implement them
   (e.g. unit test → E2E/route audit).

## Toolchain commands

```bash
npm run dev            # Vite on :8080
npm run build          # production build (must stay green)
npm run typecheck      # tsc --noEmit (tsconfig.app.json)
npm run lint           # eslint
npm test               # vitest run
npm run test:marketplace          # Playwright E2E (needs dev server)
node scripts/audit-routes.mjs     # route + UI crawl → .ai/audits/
node scripts/sync-mobile-price-list.mjs           # price sync dry run
```
