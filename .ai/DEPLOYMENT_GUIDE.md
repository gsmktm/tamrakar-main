# DEPLOYMENT_GUIDE.md — Deployment & Operations Guide

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Environments:** Development, Staging, Production

---

## DEPLOYMENT TARGETS

| Target | URL | Purpose | Config |
|--------|-----|---------|--------|
| Netlify | `https://tamrakarcomplex.netlify.app` | Preview/Staging | `netlify.toml` |
| Vercel | `https://tamrakarcomplex.vercel.app` | Preview/Edge | `vercel.json` |
| cPanel | `https://tamrakarcomplex.com` | Production | `server.cjs` + `scripts/prepare-cpanel.cjs` |

---

## ENVIRONMENT CONFIGURATION

### Required Environment Variables

#### Frontend (Vite)
```bash
# .env (development)
VITE_SUPABASE_URL=https://tvgmnjuexdgtgtqhrjok.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_REQUIRE_SUBSCRIPTION=false

# .env.production
VITE_SUPABASE_URL=https://tvgmnjuexdgtgtqhrjok.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_REQUIRE_SUBSCRIPTION=true
```

#### Backend (Express / Edge Functions)
```bash
# Set in Supabase Dashboard > Edge Functions > Secrets
SUPABASE_SERVICE_ROLE_KEY=...
ESEWA_MERCHANT_ID=...
ESEWA_SECRET_KEY=...
KHALTI_SECRET_KEY=...
SITE_URL=https://tamrakarcomplex.com
ALLOWED_ORIGINS=https://tamrakarcomplex.com
NODE_ENV=production
PORT=3000
```

---

## BUILD PROCESS

### Local Development
```bash
npm install
npm run dev          # Vite on :8080
npm run typecheck    # TypeScript check
npm run lint         # ESLint
npm test             # Vitest
```

### Production Build
```bash
npm run build        # Output to dist/
# OR for cPanel:
npm run deploy:cpanel  # Build + prepare-cpanel.cjs
```

### Build Output
```
dist/
├── index.html
├── assets/
│   ├── index-[hash].js
│   ├── index-[hash].css
│   └── vendor-[hash].js
├── sitemap.xml (generated at runtime)
└── sw.js (service worker)
```

---

## DEPLOYMENT COMMANDS

### Netlify (Auto-deploy on push)
- Connected to main branch
- Build command: `npm run build`
- Publish directory: `dist`
- SPA redirect configured in `netlify.toml`

### Vercel (Auto-deploy on push)
- Connected to main branch
- Build command: `npm run build`
- Output directory: `dist`
- Sitemap via Edge Function in `vercel.json`

### cPanel (Manual/Scripted)
```bash
# 1. Build
npm run build

# 2. Prepare for cPanel (creates deployment package)
node scripts/prepare-cpanel.cjs

# 3. Upload dist/ to cPanel document root
# 4. Configure Node.js app in cPanel:
#    - App root: /home/user/tamrakar
#    - Startup file: server.cjs
#    - Environment variables set in cPanel
```

---

## DATABASE MIGRATIONS

### Supabase CLI (Local/Staging)
```bash
# Start local Supabase
npm run supabase:start

# Apply migrations
npm run supabase:reset

# Check migration status
npm run check:migrations
```

### Production Migrations
1. **NEVER** run migrations directly on production
2. Test on staging first: `npm run supabase:db push --linked`
3. Create migration backup: `pg_dump --schema-only`
4. Apply via Supabase Dashboard > SQL Editor
5. Verify with `npm run check:migrations`

### Seed Data
```bash
# Apply seeds (staging only)
psql -f supabase/seeds/*.sql
```

---

## HEALTH CHECKS

### Automated
- `/health` endpoint (Express) - cPanel monitoring
- Netlify/Vercel build status
- Supabase project health

### Manual Verification
```bash
# Check production build
curl -I https://tamrakarcomplex.com/health

# Check sitemap
curl https://tamrakarcomplex.com/sitemap.xml

# Check critical routes
curl -I https://tamrakarcomplex.com/
curl -I https://tamrakarcomplex.com/cat/mobiles
curl -I https://tamrakarcomplex.com/auth
```

---

## MONITORING & ALERTING

### Key Metrics
| Metric | Tool | Alert Threshold |
|--------|------|-----------------|
| Uptime | cPanel/Netlify | < 99.9% |
| Build Time | CI/CD | > 10 min |
| Error Rate | Supabase Logs | > 1% |
| DB Connections | Supabase | > 80% limit |
| Edge Function Errors | Supabase | Any 5xx |

### Logs
- Express: `stdout` / cPanel logs
- Supabase: Dashboard > Logs
- Edge Functions: Dashboard > Edge Functions > Logs
- Client: Browser console (errors reported to Supabase)

---

## SSL/TLS

- Netlify/Vercel: Automatic Let's Encrypt
- cPanel: AutoSSL (Let's Encrypt) or custom cert
- HSTS enabled in Express (1 year, preload)

---

## BACKUP STRATEGY

| Asset | Frequency | Retention | Location |
|-------|-----------|-----------|----------|
| Database | Daily (Supabase) | 7 days | Supabase |
| Database | Weekly (manual) | 4 weeks | S3/Drive |
| Code | Every commit | Forever | GitHub |
| Build Artifacts | Every deploy | 30 days | Netlify/Vercel |
| Environment Config | On change | Forever | 1Password/Secrets Manager |

---

## INCIDENT RESPONSE

### Severity Levels
| Level | Description | Response Time |
|-------|-------------|---------------|
| SEV-1 | Site down, data loss, payment failure | 15 min |
| SEV-2 | Major feature broken | 1 hour |
| SEV-3 | Minor issue, workaround exists | 4 hours |
| SEV-4 | Enhancement, cosmetic | Next sprint |

### Escalation
1. On-call engineer investigates
2. If SEV-1/2: Page team lead
3. If unresolved in 1 hour: Escalate to management
4. Post-incident: Blameless postmortem within 48 hours

---

*Update when deployment process changes.*