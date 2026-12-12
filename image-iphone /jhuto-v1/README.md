# Jhuto.com V1

Evidence-first public accountability and political-history research platform for Nepal.

**Core rule:** SOURCE → CLAIM → EVIDENCE → CASE → LEGAL STATUS.

This package intentionally ships with fictional DEMO records only. It does **not** fabricate allegations about real politicians. Real 1990–2026 records should be added only through a source-driven research workflow.

## What works in DEMO mode
- Public homepage and navigation
- Case index/detail pages with verified/alleged/disputed separation
- People and party profiles
- Search and filters
- Timeline/research-batch view
- Court/CIAA/Audit/Procurement tracker views
- Documents, elections, promises and assets sections
- Evidence submission, right-of-reply and correction forms
- Newsroom/admin workflow demo with publish guard and audit trail
- Local browser persistence for demo submissions/workflow
- Bilingual Nepali/English content structure
- Responsive dark newsroom design

## Production layer included
`prisma/schema.prisma` defines a PostgreSQL data model for users/roles, people, parties, organizations, cases, claims, sources, evidence, court events, timelines, submissions, corrections, replies and audit logs.

## Run
1. Copy `.env.example` to `.env` and set `DATABASE_URL` when connecting PostgreSQL.
2. `npm install`
3. `npm run prisma:generate`
4. `npm run dev`

For a shared production newsroom, replace DEMO/localStorage persistence with the provided Prisma models and real authentication/RBAC before publishing sensitive investigations.

## Publication rule
Never publish a serious factual accusation without a cited source and a correctly separated legal status. Charge sheet ≠ conviction. Acquittal/dismissal/correction must be displayed as prominently as the earlier allegation.
