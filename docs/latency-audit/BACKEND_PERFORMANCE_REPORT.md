# BACKEND PERFORMANCE REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

## Express Middleware Stack (`backend/src/index.ts`)
- `requestIdMiddleware`, `ensureLatestModuleSchemas(pool)` (cold-start blocking), `cors()`, `express.json()`, `express.urlencoded()`, `ObservabilityService.telemetryMiddleware`, `idempotencyMiddleware`, and 3 `createRateLimiter()` instances (`/api/v1/auth`, `/api/v1/ai`, `/api`).
- **Node.js Event Loop / GC:** NOT MEASURED (no live profiler attached).
- **Primary Backend Bottleneck:** Cold-start `await schemaEnsurePromise` in `backend/src/index.ts:214` and per-query `set_config` round-trips in `backend/src/db/client.ts:63`.
