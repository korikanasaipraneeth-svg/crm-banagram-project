# TENANTHRX CRM — DEPLOYMENT READINESS REPORT (PHASE 1)

**Date:** 2026-12-02  
**Repository:** `https://github.com/LokeshAshapu/CRM.git`  
**Inspected Branch:** `audit/role-wise-pbac-verification` (clean working tree, commit `4de2b7a`)  
**Phase Status:** PHASE 1 COMPLETE — AWAITING ARCHITECTURE & BLOCKER APPROVAL BEFORE ANY CODE CHANGES OR DEPLOYMENT

---

## 1. Executive Summary & Critical Architecture Finding

> [!IMPORTANT]
> **Database & Stack Discovery:**
> Contrary to the initial prompt assumption of a Flask/Jinja2 + MySQL stack, complete repository inspection confirms that **TENANTHRX CRM is a TypeScript monorepo** consisting of:
> 1. **Frontend:** Independently deployable **React 19 + Vite 8 + TypeScript + Tailwind CSS** Single Page Application (`CRM/frontend/`).
> 2. **Backend:** **Node.js 22 LTS + Express 4 + TypeScript** REST & SSE API Gateway (`CRM/backend/`).
> 3. **Database:** **PostgreSQL 16 with `pgvector`** (`pgvector/pgvector:pg16`, `pg` `^8.13.3`) utilizing Row-Level Security (RLS) for multi-tenant isolation. **Zero MySQL code or dependencies exist in the repository.**

Because the frontend is a standalone React + Vite SPA and the backend is a standalone Node.js + Express API, **the preferred Vercel (Frontend) + Render (Backend) architecture IS technically compatible**, provided the deployment blockers documented in Section 8 are resolved and a **managed PostgreSQL 16 + `pgvector`** provider is used (not MySQL).

---

## 2. Existing Application Architecture

### 2.1 Frontend (`CRM/frontend/`)
- **Framework & Build:** React `^19.3.0`, React Router DOM `^7.18.4`, Vite `^8.3.1`, TypeScript `^7.0.2`, Tailwind CSS `^3.4.19`, Recharts `^3.10.1`, Lucide React `^1.48.0`.
- **Entry & Output:** `frontend/index.html` → `npm run build --workspace=frontend` (`tsc && vite build`) → static bundle in `frontend/dist/`.
- **API Communication:**
  - All service modules (`frontend/src/services/*.ts`, e.g., `salesApi.ts`, `authApi.ts`, `analyticsService.ts`) use **relative `/api/v1/...` paths**.
  - Real-time updates use **Server-Sent Events (`EventSource`)** on `/api/v1/<role>/events` (no WebSocket server; `vite.config.ts` only proxies `/api` and `/health`).
  - Authentication uses **JWT Bearer tokens** stored in `localStorage` (`arsp_auth_token`) and passed in `Authorization: Bearer <token>` headers (with `EventSource` passing token/ticket via query string).
- **Local/Docker Routing:**
  - Local dev: `vite.config.ts` proxies `/api` and `/health` to `http://127.0.0.1:5000`.
  - Docker: `frontend/nginx.conf` serves `dist/` on port `8080`, handles HTML5 SPA fallback (`try_files $uri $uri/ /index.html`), and proxies `/api/` to `http://backend:5000/api/`.

### 2.2 Backend (`CRM/backend/`)
- **Runtime & Framework:** Node.js 22 LTS (`node:22-alpine` in `backend/Dockerfile`; local `v24.15.0`), Express `^4.21.2`, TypeScript `^5.9.3` (`"type": "module"`).
- **Entrypoint & Build:** `backend/src/index.ts` → `npm run build --workspace=backend` (`tsc`) → `backend/dist/index.js`.
- **Startup Command:** `node backend/dist/index.js` (binds to `0.0.0.0:${PORT}`, coalescing `BACKEND_PORT || PORT || 5000`).
- **Health Checks:**
  - `GET /health` (and `/api/health`, `/api/v1/health`)
  - `GET /health/live` (and `/api/health/live`, `/api/v1/health/live`)
  - `GET /health/ready` (and `/api/health/ready`, `/api/v1/health/ready`)
- **Graceful Shutdown:** Handles `SIGTERM` and `SIGINT`, sets `isSystemShuttingDown = true` (returning `503` for non-health routes), closes HTTP server, and drains `pool.end()` with a 10-second timeout.
- **Process / Cluster Config:** `ecosystem.config.cjs` defines PM2 cluster mode, while `backend/Dockerfile` runs a single `node backend/dist/index.js` process.
- **Background Timers & In-Memory State:**
  - `setInterval` heartbeats on SSE routes, rate-limiter cleanup (`payloadMiddleware.ts`), idempotency cache cleanup (`idempotency.ts`), observability metrics (`observabilityService.ts`), and SSE ticket cleanup (`authorizationPolicy.ts`).
  - **Note:** `crmCache`, `express-rate-limit` stores, and SSE event emitters are **in-memory per process**.

### 2.3 Database (`CRM/database/`)
- **Engine:** **PostgreSQL 16 + `pgvector`** (`pgvector/pgvector:pg16` in `docker-compose.yml`).
- **Connection & Pooling:** `backend/src/db/client.ts` uses `pg.Pool` (`max: DB_POOL_MAX || 20`, `min: DB_POOL_MIN || 4`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`, `statement_timeout: 10000`). TLS is auto-enabled in `NODE_ENV=production` for non-localhost `DATABASE_URL`s (`DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED`, `DB_CA_CERT`).
- **Tenant Isolation:** Enforced via `organization_id` / `tenant_id` columns **and** PostgreSQL Row-Level Security (RLS) using `AsyncLocalStorage` (`tenantRequestContext`) executing `set_config('app.current_tenant_id', ...)` / `set_config('app.tenant_id', ...)` (`backend/src/db/client.ts`).
- **Migrations:** Custom SQL migrator (`backend/src/db/migrator.ts`) reading `CRM/database/migrations/*.up.sql` and tracking `version` + `sha256` checksum in `schema_migrations`.

### 2.4 File Storage, Email & Real-Time
- **File Storage:** `LocalDiskStorageProvider` (`backend/src/storage/storageProvider.ts`) stores attachments on local disk at `backend/storage/chatter/<tenantId>/<uuid>-<safeName>` with magic-byte validation (`ALLOWED_UPLOAD_MIMES`, default 10 MB limit).
- **Outbound Email (SMTP):** `SmtpEmailProvider` (`backend/src/providers/email/SmtpEmailProvider.ts`) using `nodemailer` with connection pooling (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`) and `EMAIL_OTP_2FA`.
- **Inbound Email (Webhook / IMAP Metadata):** `InboundEmailService` (`backend/src/email/inboundEmailService.ts`) supports HMAC-SHA256 verified webhooks and stores IMAP account configuration (`imap_host`, `imap_port`, `imap_username`, `imap_use_tls`) in `inbound_email_accounts`.
- **SMS (Optional):** `twilio` (`^6.1.2`) configured via `TWILIO_*` env vars.

### 2.5 Existing Tests & Build Verification
- **Monorepo Typecheck:** Executed `npm run typecheck` (`tsc --noEmit` on `backend` and `frontend`) during Phase 1 — **PASSED (exit code 0)**.
- **Test Suites Present:** `backend/tests/*.test.cjs` (18 test suites) and `scripts/run_all_remediation_tests.cjs` (not executed yet; requires running database/server).
- **CI/CD:** No `.github/workflows/` directory currently exists.

---

## 3. Infrastructure Requirements

| Tier | Runtime / Engine | Compute / Storage Requirements |
| :--- | :--- | :--- |
| **Frontend (Vercel)** | Static Edge CDN (Vite SPA) | Node 22 build environment (`npm run build --workspace=frontend`), `dist/` output |
| **Backend (Render)** | Node.js 22 LTS Web Service | Persistent single-instance (or sticky-session) Node service, `PORT` binding, `/health/ready` health check, **Persistent Disk** mounted for `backend/storage/chatter` (or S3-compatible object storage) |
| **Database** | **PostgreSQL 16 + `pgvector`** | Managed PostgreSQL 16 with `pgvector` extension enabled, TLS, automated daily backups, private/restricted networking, minimum 20–50 connections |

---

## 4. Compatibility Issues & Deployment Blockers

### Critical Blockers (Must Be Resolved / Approved Before Staging & Production)

1. **BLOCKER 1 — Database Engine Mismatch in Prompt vs. Codebase:**
   - **Finding:** The codebase is 100% PostgreSQL 16 + `pgvector` (using `pg` driver, `set_config` RLS, `pgvector` embeddings in migration `014_enable_pgvector.up.sql`). It cannot connect to MySQL without rewriting the entire data layer (prohibited).
   - **Resolution:** Provision a managed **PostgreSQL 16 + `pgvector`** database (e.g., Render Managed PostgreSQL, Neon, Supabase, or AWS RDS PostgreSQL with `pgvector`) and preserve the existing PostgreSQL schema.

2. **BLOCKER 2 — Duplicate Migration Version `013`:**
   - **Finding:** `CRM/database/migrations/` contains two files starting with `013_`:
     - `013_email_otp_challenges.up.sql`
     - `013_event_outbox_and_performance_indexes.up.sql`
   - `migrator.ts` extracts `version = f.split('_')[0]` (`'013'`) and inserts it as `PRIMARY KEY` in `schema_migrations`. Running `npm run migrate:up` on a fresh database will fail on primary key conflict / checksum mismatch.
   - **Resolution:** Requires approval to renumber one of the `013_*` migration pairs (or update `migrator.ts` to key by full migration filename/version) before running migrations on Staging/Production.

3. **BLOCKER 3 — Ephemeral Filesystem on Render vs. Local Disk Storage:**
   - **Finding:** `LocalDiskStorageProvider` writes chatter and inbound email attachments to `backend/storage/chatter/`. Render's default container filesystem is ephemeral and wiped on every deploy or restart.
   - **Resolution:** Attach a **Render Persistent Disk** (e.g., mounted at `/app/backend/storage`) and ensure `LocalDiskStorageProvider` resolves to it, OR implement an S3/R2 adapter (with approval).

4. **BLOCKER 4 — Vercel Frontend Routing & API Proxy for `/api/...` + SSE:**
   - **Finding:** Frontend services hardcode relative `/api/v1/...` URLs and `EventSource` connections, and there is no `vercel.json`. On Vercel, `/api/...` requests will return `404` unless routed to Render.
   - **Caveat:** Using Vercel `rewrites` to proxy `/api/(.*)` to Render works for REST calls, **but Vercel Edge/Serverless proxies enforce execution/streaming timeouts** that will periodically drop long-lived `EventSource` (SSE) connections (causing frequent client reconnects). Alternatively, configuring `VITE_API_BASE_URL` in the frontend API helper + `ALLOWED_ORIGINS` on Render avoids Vercel proxy timeouts.
   - **Resolution:** Decide between (A) `vercel.json` SPA + `/api` rewrite (zero frontend code changes, SSE auto-reconnects) or (B) minimal `VITE_API_BASE_URL` env prefix in frontend services (zero proxy timeout).

5. **BLOCKER 5 — Production `verifyPublicCaptcha` on `/api/v1/auth/register`:**
   - **Finding:** `backend/src/auth/authRoutes.ts` enforces `captchaToken` (string length >= 8) when `NODE_ENV === 'production'` unless `CAPTCHA_BYPASS === 'true'`.
   - **Risk:** If the frontend registration page does not send `captchaToken`, public organization registration will fail with `400 CAPTCHA_REQUIRED` in production.

---

## 5. Security Risks Identified

1. **Default Secrets in `docker-compose.yml` & `.env`:** `docker-compose.yml` has fallback `JWT_SECRET` and `ENCRYPTION_SALT` defaults, though `env.ts` correctly blocks startup in `NODE_ENV=production` if those exact sample values are used. Production must use cryptographically random 32+ char secrets configured only in Render/Vercel dashboards.
2. **Local `.env` Files Present in Workspace:** Both `CRM/.env` and `CRM/backend/.env` exist locally (ignored by `.gitignore` — verify `.gitignore` before any git push). Never commit `.env` files.
3. **CORS & CSRF Enforcement:** `backend/src/index.ts` enforces `ALLOWED_ORIGINS` in production (`ENABLE_PERMISSIVE_CORS` is disabled in prod) and blocks state-mutating requests from untrusted `Origin` headers. `ALLOWED_ORIGINS` must include the exact Vercel production URL, preview URLs (if used), and custom domain(s).
4. **JWT in `localStorage`:** Frontend stores JWTs in `localStorage` (`arsp_auth_token`). Helmet CSP (`scriptSrc: ["'self'"]`) mitigates XSS, and `vercel.json` should mirror strict security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
5. **Single-Instance In-Memory Rate Limiter & Cache:** `express-rate-limit` and `crmCache` are in-memory. Keep Render scaled to 1 instance initially, or add Redis if horizontal scaling is needed later.

---

## 6. Required Environment Variables

### Backend (Render Web Service)
- **Core:** `NODE_ENV=production`, `PORT=5000` (or Render-injected `PORT`), `TRUST_PROXY=true`, `GLOBAL_BODY_LIMIT=2mb`
- **Database:** `DATABASE_URL` (PostgreSQL 16 + pgvector URI), `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true` (or `DB_CA_CERT` if custom CA), `DB_POOL_MAX=20`, `DB_POOL_MIN=4`
- **Security & Auth:** `JWT_SECRET` (32+ chars), `ENCRYPTION_SALT` (16+ chars), `ENABLE_DEMO_AUTH=false`, `ENABLE_PERMISSIVE_CORS=false`, `ALLOWED_ORIGINS` (comma-separated Vercel & custom domain URLs), `CAPTCHA_BYPASS` (only if frontend has no captcha widget yet)
- **OAuth (if enabled):** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_API_KEY`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_TENANT_ID`, `MICROSOFT_CLIENT_SECRET`
- **Email / 2FA (SMTP):** `EMAIL_OTP_2FA`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`
- **SMS (Optional):** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- **Storage (Optional):** `CHATTER_MAX_FILE_BYTES`

### Frontend (Vercel)
- `VITE_APP_NAME="TENANTHRX CRM"`
- `VITE_APP_VERSION="1.0.0"`
- `VITE_GOOGLE_CLIENT_ID` (if Google OAuth is enabled)
- `VITE_MICROSOFT_CLIENT_ID` (if Microsoft OAuth is enabled)

---

## 7. Database Deployment Strategy

Since the application requires **PostgreSQL 16 + `pgvector`**:
- **Option A (Recommended):** **Render Managed PostgreSQL** (supports `pgvector`, private internal networking with Render Web Service, automated daily backups, point-in-time recovery on paid tiers, TLS).
- **Option B:** **Supabase or Neon Managed PostgreSQL 16** (native `pgvector` support, connection pooling, automated backups, TLS).
- **Not Applicable:** MySQL is incompatible with the existing `pg` driver, `set_config` RLS policies, and `pgvector` schema.

---

## 8. Recommended Deployment Architecture

```text
[Custom Domain / HTTPS]
   ├── Frontend (Vercel Static CDN)
   │      ├── Serves React 19 + Vite SPA (CRM/frontend/dist)
   │      ├── SPA Fallback: /* -> /index.html
   │      └── /api/* -> Proxied to Render (or direct via VITE_API_BASE_URL)
   │
   └── Backend (Render Web Service - Node.js 22)
          ├── Express 4 + TypeScript (CRM/backend/dist/index.js)
          ├── Health Check: /health/ready
          ├── Persistent Disk: /app/backend/storage (chatter & email attachments)
          ├── Outbound SMTP: Existing SMTP provider (Nodemailer)
          └── Private TLS Connection -> Managed PostgreSQL 16 + pgvector
```

---

## 9. Next Phase & Required Approvals

**Phase 1 is complete. No code changes or deployments have been made.**

Before proceeding to **Phase 2 (Production Readiness Audit & Preparation)**, please confirm/approve:
1. **Database Confirmation:** Confirm that we should provision/connect a **PostgreSQL 16 + `pgvector`** database (matching the actual codebase) rather than MySQL.
2. **Migration `013` Fix:** Approve resolving the duplicate `013_*` migration version prefix in `CRM/database/migrations/` (or `migrator.ts`) so migrations execute cleanly.
3. **Frontend API Routing on Vercel:** Choose between:
   - **Option 1:** Add `vercel.json` with `/api/(.*)` rewrite to Render (zero source-code edits to frontend services; SSE auto-reconnects on proxy timeout).
   - **Option 2:** Add `VITE_API_BASE_URL` support in frontend API/SSE clients so browser connects directly to Render (best for long-lived SSE).
4. **File Storage on Render:** Confirm whether to use a **Render Persistent Disk** for `backend/storage/chatter` (zero storage code changes).
