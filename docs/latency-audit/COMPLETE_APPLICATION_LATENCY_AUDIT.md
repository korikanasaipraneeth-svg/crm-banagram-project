# COMPLETE APPLICATION LATENCY AUDIT

**Project:** ARSP CRM / TENANTHRX CRM  
**Mode:** STRICT READ-ONLY AUDIT (Zero Application Modifications)  
**Date:** 2026-12-09  

## Executive Summary
This audit covers the frontend (`React 19 + Vite 8 + Tailwind`), backend (`Node.js + Express 4 + TypeScript`), database (`PostgreSQL 16` via `pg` Pool), and deployment infrastructure (`Vercel` frontend + `Render` backend/DB in `oregon`).

## Consolidated Summary Table

| ID | Module | Page / API | Problem | Measured Latency | Root Cause | Severity | Recommended Fix |
|---|---|---|---|---|---|---|---|
| LAT-01 | Database Layer | All tenant-scoped `pool.query()` calls | Every query runs an extra `SELECT set_config(...)` round-trip | NOT MEASURED (live DB); 2x DB round-trips per query | `backend/src/db/client.ts:56-65` wraps `pool.query` with `rawPoolConnect()` + `set_config` | Critical | Batch `set_config` + query in a single round-trip or use transaction-scoped `SET LOCAL` |
| LAT-02 | Backend Cold Start | First HTTP request after boot | `ensureLatestModuleSchemas(pool)` blocks first request | NOT MEASURED (live Render) | `backend/src/index.ts:206-216` awaits schema ensure middleware on incoming request | High | Move schema verification to startup/migrator before `app.listen` |
| LAT-03 | Frontend Bundles | Initial load & large pages | Heavy JS chunks (`vendor-react` 431 KB, `Customer360WorkspacePage` 147.9 KB, `index` 147.8 KB, `CustomerPortal` 144.4 KB) | Build output: 431 KB + 147.9 KB + 147.8 KB (uncompressed) | Large monolithic page components and `crmStorage.ts` (85.1 KB) | High | Split `Customer360WorkspacePage`, `CustomerPortal`, and `crmStorage` into smaller lazy chunks |
| LAT-04 | Frontend Data | `/app/performance` | Fetches `/api/v1/activities?status=COMPLETED` on mount without pagination | NOT MEASURED (live) | `frontend/src/pages/modules/PerformancePage.tsx` | Medium | Add server-side aggregation endpoint `/api/v1/activities/summary` |
| LAT-05 | Backend / Sales | `/app/sales/quotations` | In-memory filtering + optional DB update; no pagination on `getQuotations` | NOT MEASURED (live) | `backend/src/sales/salesService.ts:2325` | Medium | Add cursor/offset pagination and DB-backed indexed queries |
| LAT-06 | Infrastructure | Vercel <-> Render (`oregon`) | Cross-region network RTT + Render cold-start/idle spin-down if not on always-on plan | NOT MEASURED (live) | `render.yaml:18` (`region: oregon`) | Medium | Co-locate Vercel Edge/Functions with Render `oregon` (`pdx1`) |
