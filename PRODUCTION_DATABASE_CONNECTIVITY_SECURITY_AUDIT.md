# PRODUCTION DATABASE CONNECTIVITY, ROOT, SECURITY & TENANT ISOLATION AUDIT

**PROJECT:** TENANTHRX CRM / ARSP CRM  
**REPOSITORY:** `CRM`  
**AUDIT DATE:** 05-12-2026  
**MODE:** STRICT READ-ONLY — ZERO MODIFICATIONS  

---

## 1. Executive Summary
- **Overall Readiness Classification:** **INSUFFICIENT EVIDENCE** (static architecture is sound, but live production database connectivity, RLS enforcement, and backup/recovery checks are **BLOCKED** due to unavailable live production credentials/network access).
- **Database Roots:** 2 PostgreSQL pools identified (`primary-postgres-pool` in `CRM/backend/src/db/client.ts` and `migrator-postgres-pool` in `CRM/backend/src/db/migrator.ts`), both driven by `DATABASE_URL`.
- **Supabase SDK:** None (`createClient(` / `SUPABASE_` not present in frontend or backend).
- **Migrations:** 64 `.sql` migration files in `CRM/database/migrations/`.

## 2. Audit Scope & 3. Safety Confirmation
- **Scope:** `CRM/frontend`, `CRM/backend`, `CRM/database`, and deployment configuration.
- **Read-Only Confirmation:** Zero source files, configurations, migrations, schemas, or database records were modified.

## 4. Repository & 5. Database Root Inventory
- **Primary Pool (`CRM/backend/src/db/client.ts:37-47`):** `pg.Pool` using `DATABASE_URL`, `max: 20` (`DB_POOL_MAX`), `min: 4` (`DB_POOL_MIN`), `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`, `statement_timeout: 10000`, `keepAlive: true`, `keepAliveInitialDelayMillis: 10000`.
- **Migrator Pool (`CRM/backend/src/db/migrator.ts:216`):** CLI-only `pg.Pool` using `DATABASE_URL`.
- **Frontend:** No direct database access; communicates via `/api/v1/*` and `/api/crm/*`.

## 6. Connection Architecture & 7–9. Deployment / Env Audit
- **Vercel / Render:** No `vercel.json` or `render.yaml` found at `CRM/` root; environment variables (`DATABASE_URL`, `DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED`, `DB_CA_CERT`, `DB_POOL_MAX`, `DB_POOL_MIN`) are managed via platform dashboards (**BLOCKED** for live inspection).
- **Public Exposure:** No `VITE_` or `NEXT_PUBLIC_` database credentials found in frontend.

## 10. Live Connectivity Verification
- **Status:** **BLOCKED** — Production `DATABASE_URL` credentials and network access are unavailable from this local workspace.

## 11. Migration Inventory & 12. Production Schema Verification
- **Repository Migrations:** 64 `.sql` files in `CRM/database/migrations/` (**VERIFIED STATIC**).
- **Production Applied History & Live Schema:** **BLOCKED** (requires live database connection).

## 13. Tenant Isolation & 14. RLS Policy Audit
- **Context Propagation (`CRM/backend/src/db/client.ts:6`):** `tenantRequestContext = new AsyncLocalStorage<{ tenantId: string }>()` (**VERIFIED STATIC**).
- **RLS Policies:** Defined in SQL migrations (including `FORCE ROW LEVEL SECURITY` on HR/tenant tables) (**VERIFIED STATIC**).
- **Live RLS Enforcement & Role `BYPASSRLS` Check:** **BLOCKED** — Controlled tenant isolation test required against live/staging DB with non-superuser role.

## 15. PostgreSQL Security & 16. SSL/TLS Verification
- **SSL/TLS (`CRM/backend/src/db/client.ts:17-32`):** Enforces TLS for remote/production connections (`rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'false' ? false : true`) (**VERIFIED STATIC**).
- **Error Handling (`CRM/backend/src/db/client.ts:50-52`):** `pool.on('error', ...)` logs `err.message` without exposing `DATABASE_URL` (**VERIFIED STATIC**).

## 17. Connection Pool & 18. Performance Risks
- **Pool Limits:** `max: 20` per backend instance; total connections = `Render instances × 20 + migrator CLI (when running)`.
- **Timeouts:** `statement_timeout: 10000` (10s) and `connectionTimeoutMillis: 5000` (5s) protect against hung queries.

## 19. API-to-Database Mapping (Key Modules)
| Module | API Route | Database Tables | Tenant Scoped | Status |
|---|---|---|---|---|
| Auth & Profile | `/api/v1/auth/*` | `users` | Yes (`organization_id`) | VERIFIED STATIC |
| Sales & Deals | `/api/v1/sales/*` | `leads`, `deals`, `customers` | Yes (`organization_id`/`tenant_id`) | VERIFIED STATIC |
| Team & Tasks | `/api/v1/team/*` | `tasks`, `team_members` | Yes (`tenant_id`/`organization_id`) | VERIFIED STATIC |
| Documents | `/api/v1/documents/*` | `documents` | Yes (`organization_id`) | VERIFIED STATIC |
| Notifications | `/api/v1/notifications`, `/api/crm/notifications` | `notifications` | Yes (`organization_id`) | VERIFIED STATIC |

## 20. Backup and Recovery Audit
- **Status:** **BLOCKED** — Hosting provider backup/PITR dashboard not accessible from local workspace.

## 21–25. Findings Summary
- **Critical / High / Medium / Low Confirmed Failures:** 0 confirmed in static inspection.
- **Blocked Checks:** Live PostgreSQL connectivity, applied migration history, live schema parity, live RLS/role privilege verification, and backup/PITR verification.

## 26. Final Production Readiness Scorecard

| Category | Status | Evidence | Risk |
|---|---|---|---|
| Database root | VERIFIED STATIC | `client.ts:37-47`, `migrator.ts:216` | Low |
| Frontend connectivity | VERIFIED STATIC | No direct DB/Supabase SDK in frontend | Low |
| Backend connectivity | BLOCKED | Live Render runtime not queried | Medium |
| PostgreSQL connectivity | BLOCKED | Live `DATABASE_URL` unavailable | High |
| Migration consistency | VERIFIED STATIC | 64 `.sql` files in `CRM/database/migrations/` | Medium |
| Schema consistency | BLOCKED | Live `information_schema` unavailable | High |
| Tenant isolation | VERIFIED STATIC | `AsyncLocalStorage` + tenant `WHERE` clauses | Medium |
| RLS enforcement | BLOCKED | Live non-superuser role test required | High |
| Database privileges | BLOCKED | Live `pg_roles` inspection unavailable | High |
| SSL/TLS | VERIFIED STATIC | `client.ts:19-32` (`rejectUnauthorized` default `true`) | Low |
| Connection pooling | VERIFIED STATIC | `max: 20`, `min: 4`, `statement_timeout: 10000` | Low |
| Query performance | BLOCKED | Live `EXPLAIN ANALYZE` / APM unavailable | Medium |
| Backup and recovery | BLOCKED | Provider backup status unavailable | High |
| API database integration | VERIFIED STATIC | Express routers → Services → `pool.query` | Low |

**Overall Readiness:** **INSUFFICIENT EVIDENCE** (pending live production DB & RLS verification).
