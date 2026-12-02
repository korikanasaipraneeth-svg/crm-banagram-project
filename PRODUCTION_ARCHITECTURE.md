# TENANTHRX CRM — PRODUCTION ARCHITECTURE

**Stack:** TypeScript Monorepo (`CRM/`)  
**Frontend:** Vercel (React 19 + Vite 8 SPA)  
**Backend:** Render Web Service (Node.js 22 LTS + Express 4 REST/SSE Gateway)  
**Database:** Managed PostgreSQL 16 + `pgvector` (Row-Level Security enabled)  
**Storage:** Render Persistent Disk (`/var/data/storage/chatter`)

---

## 1. High-Level Topology

```text
User Browser (HTTPS)
   │
   ▼
[Vercel Global Edge CDN] (CRM/frontend/vercel.json)
   ├── Static Assets (/assets/*, 1-year immutable cache)
   ├── SPA Fallback (/* -> /index.html)
   └── API & Health Proxy (/api/*, /health/* -> Render Backend)
          │
          ▼
[Render Web Service: tenanthrx-crm-backend] (CRM/render.yaml)
   ├── Runtime: Node.js 22 LTS (node backend/dist/index.js)
   ├── Port: 0.0.0.0:$PORT (default 5000), trust proxy = 1
   ├── Health Check: GET /health/ready
   ├── Persistent Disk: /var/data/storage (STORAGE_ROOT=/var/data/storage/chatter)
   ├── Outbound Email: Nodemailer SMTP Pool (existing SMTP_* config)
   └── Private TLS Connection (pg.Pool, max=20, min=4, statement_timeout=10s)
          │
          ▼
[Managed PostgreSQL 16 + pgvector]
   ├── Multi-Tenant Isolation: organization_id + PostgreSQL RLS (app.current_tenant_id)
   ├── Migrations: backend/src/db/migrator.ts (database/migrations/*.up.sql)
   └── Automated Daily Backups + Point-in-Time Recovery
```

---

## 2. Key Architectural Decisions & Preservation Guarantees

1. **Zero Business Logic / Schema Changes:** All 9 organizational roles, PBAC/ABAC policies, multi-tenant RLS isolation, CRM/HR/PMO/Payroll/AI workflows, and API routes (`/api/v1/*`) remain 100% intact.
2. **PostgreSQL 16 + `pgvector` Preserved:** No database engine migration was performed. All `pg` queries, `AsyncLocalStorage` tenant contexts, and `pgvector` embeddings remain native.
3. **Single-Instance Backend Scaling:** Because SSE event emitters, `crmCache`, `express-rate-limit` memory stores, and `tokenRevocation` sync caches live in process memory, the Render Web Service runs as 1 persistent instance. Horizontal scaling in the future will require Redis-backed pub/sub and rate-limiting.
4. **Persistent File Storage:** `LocalDiskStorageProvider` (`backend/src/storage/storageProvider.ts`) now honors `STORAGE_ROOT` so Render's Persistent Disk (`/var/data/storage/chatter`) preserves uploaded chatter and inbound email attachments across deploys.
