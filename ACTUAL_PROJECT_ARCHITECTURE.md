# TENANTHRX CRM — ACTUAL PROJECT ARCHITECTURE

**Discovered Stack:** TypeScript Monorepo (`npm workspaces`: `frontend`, `backend`)  
**Zero Assumptions:** Verified directly from `package.json`, `docker-compose.yml`, `backend/src/`, `frontend/src/`, and `database/`.

---

## 1. Frontend (`CRM/frontend/`)
- **Framework:** React `^19.3.0`, React Router DOM `^7.18.4`, Vite `^8.3.1`, TypeScript `^7.0.2`, Tailwind CSS `^3.4.19`, Recharts `^3.10.1`, Lucide React `^1.48.0`.
- **Architecture:** Client-side Single Page Application (SPA) with role-specific dashboards and modules (`Platform`, `OrgAdmin`, `Department`, `Regional`, `Sales`, `Team`, `Executive`, `Customer`).
- **API & Real-Time Layer:** Relative `/api/v1/...` `fetch` calls with `Authorization: Bearer <token>` (`localStorage` key `arsp_auth_token`) and `EventSource` (SSE) streams for real-time role updates.

## 2. Backend (`CRM/backend/`)
- **Runtime & Framework:** Node.js 22 LTS (`"type": "module"`), Express `^4.21.2`, TypeScript `^5.9.3`.
- **Modules Discovered:** `auth`, `platform`, `orgadmin`, `department`, `regional`, `sales`, `team`, `executive`, `customer`, `dynamic`, `search`, `chatter`, `activities`, `pipeline`, `leads`, `quotations`, `email`, `teams`, `reporting`, `forecasting`, `automation`, `customFields`, `ai` (lead/comm/sales intelligence + RAG), `observability`, `security`, `storage`.
- **Security & Middleware:** `helmet`, `cors` (strict allowlist in prod), `express-rate-limit`, `requestIdMiddleware`, `idempotencyMiddleware`, `AbacPolicyEngine`, `authenticateToken`, `requireTenantIsolation`.

## 3. Database (`CRM/database/`)
- **Engine:** **PostgreSQL 16 + `pgvector`** (`pgvector/pgvector:pg16`, `pg` `^8.13.3`).
- **Isolation:** Multi-tenant `organization_id` foreign keys + PostgreSQL Row-Level Security (`app.current_tenant_id` via `AsyncLocalStorage`).
- **Migrations:** `database/init.sql` + `database/migrations/*.up.sql` managed by `backend/src/db/migrator.ts`.

## 4. Storage, Email & Real-Time
- **File Storage:** `LocalDiskStorageProvider` (`backend/src/storage/storageProvider.ts`) with magic-byte validation and tenant-scoped directories.
- **Email:** `SmtpEmailProvider` (`nodemailer`) for outbound SMTP + OTP 2FA; `InboundEmailService` for HMAC webhooks and IMAP account configuration.
- **Real-Time:** Server-Sent Events (SSE) per role (`crmEventBus.ts` + `crm_event_outbox` table).
