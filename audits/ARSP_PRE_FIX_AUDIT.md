# ARSP CRM PRE-FIX AUDIT BASELINE

## Backend Route Inventory
- Total Backend Routes: 48
- Total Unique Backend APIs: 48

## Frontend API Inventory
- Total Frontend API Calls: 301
- Matched APIs: 48
- Missing Frontend APIs: 253

## Database Status
- PostgreSQL Connectivity: `getaddrinfo ENOTFOUND database` (Failure due to Docker hostname mismatch in Windows execution context)
- Mock Fallback: `crmDataCore.ts` (Handling 100% of CRM traffic)
- Existing Tables: None (Prior to fix)

## Middleware & Security
- Authentication Middleware: `authenticateToken` (100% coverage)
- RBAC Middleware: `requireRoles` (100% coverage)
- Tenant Middleware: `requireTenantIsolation` (100% router coverage, but `crmDataCore` leaks states)
- Validation Coverage: Partial (12 missing Zod schemas)
- Rate-limit Coverage: Implemented on Auth & AI routes
- SSE Routes: 8 operational endpoints

## Environment Configuration
- `DATABASE_URL` pointed to `database:5432` instead of `localhost:5432`.
- `ENABLE_DEMO_AUTH=true` enabled in `.env`.
