# Dealflow

Confidential workspace for off-market real estate transactions (B2B SaaS).

| Path | What |
|---|---|
| `docs/00-fundacion.md` | Strategy, PRD, MVP spec, architecture, security, design system, roadmap, budget (Spanish) |
| `supabase/migrations/` | PostgreSQL schema + Row Level Security (Supabase) |
| `supabase/tests/` | Security test suite (tenant isolation, roles, approvals, plan limits) |
| `scripts/test-db.sh` | Runs migrations + tests on a throwaway local PostgreSQL |
| `web/` | Next.js 16 app (currently: bilingual landing page `/en`, `/es` + demo-request API) |

## Run locally
```bash
cd web && npm install && npm run dev   # http://localhost:3000
```
Database tests (needs local PostgreSQL 15+): `sudo -u postgres ./scripts/test-db.sh`

## Environment variables (server only — never prefix secrets with NEXT_PUBLIC_)
See `web/.env.example`.

## Status
- [x] Phase 0 — foundation docs, schema, 41/41 security tests, landing page
- [ ] Phase 1 — Supabase project, auth, organizations, app shell
