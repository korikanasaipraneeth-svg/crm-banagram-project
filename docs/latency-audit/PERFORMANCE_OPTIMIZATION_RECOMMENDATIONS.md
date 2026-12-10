# PERFORMANCE OPTIMIZATION RECOMMENDATIONS

**Mode:** STRICT READ-ONLY AUDIT (Recommendations Only — Not Applied)  
**Date:** 2026-12-09  

1. **Priority 1 (Critical):** Replace per-query `set_config` round-trip in `backend/src/db/client.ts` with a single-round-trip `SET LOCAL` inside transactions or connection-level pooling strategy. *(Estimated benefit: ~30–50% reduction in DB query overhead).*
2. **Priority 2 (High):** Move `ensureLatestModuleSchemas(pool)` out of Express request middleware (`backend/src/index.ts:206`) into server startup / migration step. *(Estimated benefit: eliminates cold-start request blocking).*
3. **Priority 3 (High):** Code-split `Customer360WorkspacePage` (147.9 KB), `CustomerPortal` (144.4 KB), `OrgAdminDashboard` (113.4 KB), and `crmStorage` (85.1 KB). *(Estimated benefit: faster initial parse & LCP).*
4. **Priority 4 (Medium):** Add `AbortController` timeouts to external `fetch()` calls (e.g., Meta Graph API in `marketingService.ts`) and add pagination to `/api/v1/sales/quotations` and `/api/v1/sales/notifications`.
