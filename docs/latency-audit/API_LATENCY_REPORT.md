# API LATENCY REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

> **Note:** Live HTTP response times are **NOT MEASURED** in this offline workspace. Below are the architectural API latency bottlenecks identified from `backend/src/`.

## Key API Bottlenecks
1. **All Tenant-Scoped Endpoints (`backend/src/db/client.ts:56-65`):** Every `pool.query()` call with `tenantRequestContext` executes `rawPoolConnect()` + `SELECT set_config(...)` + actual query + `release()`, doubling DB round-trips.
2. **First Request After Cold Start (`backend/src/index.ts:206-216`):** `ensureLatestModuleSchemas(pool)` blocks the first incoming API request.
3. **Unpaginated List Endpoints:** `SalesService.getQuotations` (`backend/src/sales/salesService.ts:2325`) and `SalesService.getNotifications` (`backend/src/sales/salesService.ts:2676`) return full arrays without `limit`/`offset` pagination.
4. **External Meta Graph API Calls (`backend/src/marketing/marketingService.ts:182`):** `saveWhatsAppConfig` synchronously awaits `fetch('https://graph.facebook.com/v19.0/...')` with no explicit `AbortController` timeout.
