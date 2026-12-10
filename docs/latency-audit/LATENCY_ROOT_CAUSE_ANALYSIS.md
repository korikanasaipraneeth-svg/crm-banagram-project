# LATENCY ROOT-CAUSE ANALYSIS

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

1. **LAT-01 (Critical — `backend/src/db/client.ts:56-65`):** Every tenant-scoped `pool.query()` acquires a client and executes `SELECT set_config(...)` before the actual query, doubling DB round-trips. Confirmed in code.
2. **LAT-02 (High — `backend/src/index.ts:206-216`):** `ensureLatestModuleSchemas(pool)` is awaited in Express middleware on the first request after boot, blocking cold-start response. Confirmed in code.
3. **LAT-03 (High — `frontend/dist/assets/`):** `vendor-react` (431 KB), `Customer360WorkspacePage` (147.9 KB), `index` (147.8 KB), `CustomerPortal` (144.4 KB), and `crmStorage` (85.1 KB) increase JS parse/compile time. Confirmed from Vite build output.
4. **LAT-04 (Medium — `backend/src/marketing/marketingService.ts:182`):** `fetch('https://graph.facebook.com/v19.0/...')` has no `AbortController` timeout. Confirmed in code.
