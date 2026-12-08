# DATABASE ROOT & CONNECTIVITY AUDIT REPORT

**Mode:** Strict Read-Only Audit  
**Repository:** `CRM` (`CRM/backend` + `CRM/frontend` + `CRM/database`)  
**Date:** 2026-12-05

---

## 1. Executive Summary
- The application uses a **single primary PostgreSQL database root** configured via `DATABASE_URL` and initialized in `CRM/backend/src/db/client.ts` using `pg.Pool`.
- A separate CLI migration pool is initialized in `CRM/backend/src/db/migrator.ts` using `DATABASE_URL` when running migrations.
- **No Supabase JS SDK (`@supabase/supabase-js` / `createClient`)** is used in either frontend or backend; if hosted on Supabase PostgreSQL, it is accessed purely as a standard PostgreSQL connection string (`DATABASE_URL`).
- **No source code, configuration, schema, or database data was modified.**

---

## 2. Database Root Inventory

| Root ID | Type | Config / Init File | Env Var | Pooling & Timeouts | SSL/TLS |
|---|---|---|---|---|---|
| `primary-postgres-pool` | PostgreSQL (`pg.Pool`) | `CRM/backend/src/db/client.ts` | `DATABASE_URL` | `max: 20` (`DB_POOL_MAX`), `min: 4` (`DB_POOL_MIN`), `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`, `statement_timeout: 10000`, `keepAlive: true` | Auto-enabled for remote/production or `DB_SSL=true` (`rejectUnauthorized` controlled by `DB_SSL_REJECT_UNAUTHORIZED`) |
| `migrator-postgres-pool` | PostgreSQL (`pg.Pool`) | `CRM/backend/src/db/migrator.ts` | `DATABASE_URL` | CLI-only one-shot pool | Mirrors SSL config |

---

## 3. Supabase & PostgreSQL Audit
- **Supabase Client**: None (`createClient(` / `SUPABASE_` not present in `CRM/frontend` or `CRM/backend`).
- **Frontend Direct DB Access**: None. All frontend data flows through authenticated REST/SSE endpoints (`/api/v1/*`, `/api/crm/*`).
- **Migrations**: 64 SQL migration files exist under `CRM/database/migrations/` (`.up.sql` / `.down.sql`).
- **Tenant Isolation**: `tenantRequestContext` (`AsyncLocalStorage<{ tenantId: string }>`) is wired in `CRM/backend/src/db/client.ts` alongside RLS policies in migrations (including `FORCE RLS` on HR/tenant tables).
- **Pool Error Handling**: `pool.on('error', ...)` is registered in `CRM/backend/src/db/client.ts` to prevent unhandled idle-client crashes.

---

## 4. Connection Verification Results

| Check | Status | Notes |
|---|---|---|
| Primary `pg.Pool` configuration (`client.ts`) | **VERIFIED (Static)** | Requires `DATABASE_URL`; fails fast on startup if missing |
| Migrator `pg.Pool` configuration (`migrator.ts`) | **VERIFIED (Static)** | Uses `DATABASE_URL` |
| Live production PostgreSQL connectivity | **BLOCKED / NOT VERIFIED** | Live `DATABASE_URL` credentials & production network not accessible from local workspace |
| Live RLS & query execution | **BLOCKED / NOT VERIFIED** | Requires live database connection |

---

## 5. Security & Confirmation
- **No secrets exposed**: No credentials, tokens, or connection strings are printed.
- **No modifications performed**: Zero changes were made to application code, configurations, migrations, or database records. Only this audit report (`CRM/DATABASE_ROOT_AND_CONNECTIVITY_AUDIT.md`) was created.
