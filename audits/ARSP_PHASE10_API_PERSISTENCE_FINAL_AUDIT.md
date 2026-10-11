# ARSP CRM - API PERSISTENCE AUDIT
## 1. Migrated APIs
- `POST /api/v1/executive/leads` - Backed by PostgreSQL (`leads` table).
- `PATCH /api/v1/executive/leads/:id` - Backed by PostgreSQL.
- `GET /api/v1/executive/leads` (Internal/UI) - Backed by PostgreSQL.

## 2. In-Memory APIs (CRITICAL FAILURE)
- `POST /api/v1/executive/tasks` - In-memory (`crmDataCore.ts`)
- `POST /api/v1/executive/quotations` - In-memory (`memoryExecQuotations`)
- `PATCH /api/v1/executive/deals/:id/stage` - In-memory (`crmDataCore.ts`)
