# TENANTHRX CRM — Latency & Performance Audit

- **Frontend Code-Splitting (`App.tsx`)**: Lazy-loaded 90+ role/module/public pages; entry JS gzip `14.55 kB` → `12.05 kB`, build time `17.87s` → `6.18s`.
- **Backend Gzip (`index.ts`)**: `node:zlib` compression for JSON >= 1 KB; `/api/v1/leads` `19,346 B` → `1,752 B` (**-90.9%**), `/api/v1/deals` `28,496 B` → `2,817 B` (**-90.1%**).
- **Query Parallelization (`index.ts`)**: `Promise.all` for `COUNT(*)` + `SELECT *` on `/api/v1/leads` and `/api/v1/deals`.
- **PostgreSQL `EXPLAIN ANALYZE` (`customers`)**: `Seq Scan` (`0.774 ms`) → `Index Scan using idx_customers_tenant_created_at` (`0.288 ms`, **-62.8%**).
