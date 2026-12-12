# ROLLBACK_PLAN.md — Rollback & Disaster Recovery

**Project:** TamrakarComplex.com  
**Generated:** 2026-12-09  
**Status:** Phase 0 - Planning

---

## ROLLBACK TRIGGERS

Automatic rollback if any of these occur post-deploy:
- Health check fails (3 consecutive)
- Error rate > 5% for 5 minutes
- Critical user journey broken (checkout, auth, payment)
- Database migration fails
- Security vulnerability exposed

Manual rollback decision by:
- On-call engineer
- Team lead
- Release manager

---

## ROLLBACK PROCEDURES BY PLATFORM

### Netlify / Vercel (Instant Rollback)
```bash
# Via CLI
netlify rollback [deploy-id]
vercel rollback [deployment-url]

# Via Dashboard
1. Go to Deploys
2. Click "..." on previous successful deploy
3. Click "Publish deploy"
```
**Time:** < 2 minutes  
**Data Loss:** None (static assets only)

### cPanel (Node.js App)
```bash
# 1. Stop current app
# In cPanel: Node.js Apps > Stop App

# 2. Restore previous dist/ from backup
# Backup location: /home/user/backups/tamrakar-YYYYMMDD-HHMMSS/
cp -r /home/user/backups/tamrakar-YYYYMMDD-HHMMSS/dist/* /home/user/public_html/

# 3. Restore environment variables if changed
# In cPanel: Node.js Apps > Edit > Environment Variables

# 4. Start app
# In cPanel: Node.js Apps > Start App

# 5. Verify health
curl -I https://tamrakarcomplex.com/health
```
**Time:** 5-10 minutes  
**Data Loss:** None (static assets only)

---

## DATABASE ROLLBACK

### Supabase Point-in-Time Recovery (PITR)
Supabase Pro+ includes PITR with 7-day retention.

```bash
# Via Supabase Dashboard
1. Go to Database > Backups
2. Select "Point-in-time recovery"
3. Choose timestamp before incident
4. Confirm restore (creates new project)
5. Update DNS/API endpoints to new project
```
**Time:** 15-60 minutes  
**Data Loss:** Transactions after restore point

### Manual Migration Rollback
```bash
# 1. Identify migration to rollback
# Check supabase/migrations/ for version

# 2. Create down migration
# File: supabase/migrations/YYYYMMDDHHMMSS_rollback_description.sql
-- DROP/ALTER statements to reverse the migration

# 3. Apply on staging first
npm run supabase:db push --linked

# 4. Verify data integrity
# Run check queries

# 5. Apply on production (Supabase Dashboard > SQL Editor)
```
**Time:** 30-60 minutes  
**Data Loss:** Depends on migration type

### Critical Tables - Backup Before Migration
Always backup these before schema changes:
```sql
-- Run in Supabase SQL Editor
CREATE TABLE profiles_backup_YYYYMMDD AS SELECT * FROM profiles;
CREATE TABLE stores_backup_YYYYMMDD AS SELECT * FROM stores;
CREATE TABLE orders_backup_YYYYMMDD AS SELECT * FROM orders;
CREATE TABLE products_backup_YYYYMMDD AS SELECT * FROM products;
CREATE TABLE sell_listings_backup_YYYYMMDD AS SELECT * FROM sell_listings;
```

---

## EDGE FUNCTIONS ROLLBACK

```bash
# Via Supabase CLI
supabase functions deploy <function-name> --project-ref <ref> --no-verify-jwt

# Or via Dashboard
1. Go to Edge Functions
2. Click function > "Deploy new version"
3. Select previous version from history
```
**Time:** < 5 minutes

---

## ENVIRONMENT VARIABLE ROLLBACK

### Netlify/Vercel
- Previous deploy includes previous env vars
- Automatic with deploy rollback

### cPanel
```bash
# Restore from backup
cp /home/user/backups/env-YYYYMMDD /home/user/tamrakar/.env

# Or manually in cPanel Node.js App settings
```

### Supabase Edge Functions
- Secrets versioned in Dashboard
- Dashboard > Edge Functions > Secrets > History

---

## VERIFICATION CHECKLIST (Post-Rollback)

- [ ] Health check passes: `curl /health`
- [ ] Critical routes load: `/`, `/cat/mobiles`, `/auth`, `/checkout`
- [ ] Authentication works (login, register, logout)
- [ ] Database connections healthy (check Supabase dashboard)
- [ ] Payment webhooks responding (test with sandbox)
- [ ] No console errors on critical pages
- [ ] Analytics/tracking firing
- [ ] Search/filters functional
- [ ] Admin dashboards accessible (if applicable)

---

## DISASTER RECOVERY SCENARIOS

### Scenario 1: Complete Supabase Outage
**Impact:** All data access down
**Recovery:**
1. Switch to read-only cached pages (if implemented)
2. Display maintenance page
3. Contact Supabase support
4. Restore from latest backup when available
**RTO:** Depends on Supabase (hours)
**RPO:** Last backup (daily)

### Scenario 2: cPanel Server Failure
**Impact:** Production site down
**Recovery:**
1. Deploy to Netlify/Vercel as emergency production
2. Update DNS to Netlify/Vercel (TTL 5 min)
3. Restore cPanel from backup when server recovered
**RTO:** 15 minutes (DNS propagation)
**RPO:** None (static assets)

### Scenario 3: Malicious Code Deployed
**Impact:** Security breach
**Recovery:**
1. Immediate rollback to last known good deploy
2. Rotate ALL secrets (Supabase, payment, JWT)
3. Audit database for unauthorized changes
4. Force logout all users (revoke refresh tokens)
5. Security review before re-deploy
**RTO:** 30 minutes
**RPO:** None

### Scenario 4: Data Corruption (Bad Migration)
**Impact:** Wrong data in production
**Recovery:**
1. Stop all writes (maintenance mode)
2. Identify affected tables/rows
3. Restore from PITR or backup tables
4. Replay valid transactions from logs
5. Verify data integrity
**RTO:** 1-4 hours
**RPO:** Last valid state

---

## COMMUNICATION PLAN

### Internal
- Slack #incidents channel
- Page on-call engineer
- Status update every 15 min during SEV-1

### External (if user-facing)
- Status page update
- Social media acknowledgment
- Email to affected users (if data breach)

---

## POST-INCIDENT PROCESS

1. **Blameless Postmortem** (within 48 hours)
   - Timeline of events
   - Root cause analysis
   - Impact assessment
   - Action items with owners

2. **Action Item Tracking**
   - Prevent recurrence
   - Improve detection
   - Reduce impact

3. **Documentation Update**
   - Update this rollback plan
   - Update runbooks
   - Share learnings

---

## CONTACTS

| Role | Name | Contact | Backup |
|------|------|---------|--------|
| On-Call Engineer | — | — | — |
| Team Lead | — | — | — |
| Supabase Support | — | dashboard.supabase.com | — |
| cPanel Hosting | — | hosting provider | — |
| Payment Providers | eSewa/Khalti | APIs | — |

---

*Test rollback procedures quarterly. Update after each incident.*