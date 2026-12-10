# DATABASE LATENCY REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

## Pool Configuration (`backend/src/db/client.ts:34-47`)
- `max`: `20` (`DB_POOL_MAX`)
- `min`: `4` (`DB_POOL_MIN`)
- `idleTimeoutMillis`: `30000`
- `connectionTimeoutMillis`: `5000`
- `statement_timeout`: `10000`
- `keepAlive`: `true` (`keepAliveInitialDelayMillis: 10000`)

## Top Database Bottlenecks
1. **Double Round-Trip on Every `pool.query()` (`backend/src/db/client.ts:56-65`):** `SELECT set_config('app.current_tenant_id', $1, false), set_config('app.tenant_id', $1, false)` runs as a separate query before every tenant-scoped SQL statement.
2. **Live `EXPLAIN ANALYZE`:** NOT MEASURED (no live PostgreSQL connection in offline audit).
