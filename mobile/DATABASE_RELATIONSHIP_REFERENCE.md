# Database Relationship Reference

- **Engine**: PostgreSQL 16 + `pgvector` (`CRM/database/migrations/001`–`032`), accessed exclusively by `CRM/backend/` via `pg.Pool` (no ORM).
- **Tenant Isolation**: `AsyncLocalStorage` (`tenantRequestContext`) + PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`).
- **Mobile Access**: `CRM/mobile/` never connects directly to PostgreSQL; all data flows through authenticated HTTPS REST APIs.
