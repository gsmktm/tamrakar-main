# Architecture

## Trust chain
Source → Claim → Evidence → Case → Legal Status

## Public layer
Pages are read-only research views. Demo data is in `lib/data.ts` and clearly labeled.

## Editorial layer
The `/admin` workflow demonstrates Draft → Research → Fact Check → Legal Review → Editor Approval → Published → Updated → Archived. A publish guard blocks items with serious factual claims and zero sources.

## Production database
Use PostgreSQL + Prisma. Source identity should be separated from public evidence metadata. Confidential contact data belongs in restricted tables/storage with stricter permissions than public case metadata.

## Expansion
Nepal is the first jurisdiction. Add jurisdiction records and source adapters rather than hard-coding country-specific legal outcomes into UI components.
