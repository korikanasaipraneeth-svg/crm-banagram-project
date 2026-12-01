# 09 — Cross-Module Integration Audit

## 1. Frontend ↔ Backend Integration

### [CRITICAL] DEF-001 — Vite Port vs Backend `ALLOWED_ORIGINS` CSRF Mismatch
- **Affected Integration:** Frontend Vite Dev Proxy (`frontend/vite.config.ts`) ↔ Backend Origin/CSRF Guard (`backend/src/index.ts`).
- **Observed Behavior:** `vite.config.ts` configures `port: 3000` (falling back to `3003` when `3000`–`3002` are busy), whereas `.env.example` only lists `http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173` in `ALLOWED_ORIGINS` and `README.md` documents `http://localhost:5173`.
- **Impact:** Every state-mutating browser request (`POST /api/v1/auth/login`, `POST /api/v1/realtime/ticket`, and all `POST`/`PATCH`/`DELETE` CRM actions) is rejected with `403 Forbidden: Cross-origin state mutation is prohibited from untrusted origin.`

### [HIGH] Realtime SSE Integration Failure
- **Observed Behavior:** On every authenticated page load (`/app/dashboard`, `/app/leads`, `/app/pipeline`), the frontend calls `POST /api/v1/realtime/ticket` twice and receives `403 Forbidden` due to `DEF-001`, preventing real-time SSE event streaming from connecting.

---

## 2. Backend ↔ Database & Test Suite Integration

- **Platform Admin Tenants Endpoint (`DEF-005`):** `GET /api/v1/platform-admin/tenants` returned `404 Not Found` for an authenticated `Platform Admin`, indicating a route-path mismatch between expected client/test routes and mounted `platformRouter` handlers.
- **Test Harness Credential Coupling (`DEF-003`):** Integration scripts such as `scripts/test_phase_c_business_workflows.cjs` hardcode `postgres:postgres` instead of reading `DATABASE_URL` from `.env`, causing immediate `auth_failed` errors on environments using non-default DB credentials.
- **Commercial Cascade (API Layer):** Existing Phase 8 output (`scripts/test_phase8_opportunities_pipeline.cjs`) verified that transitioning a deal to `Closed Won` cascaded to customer orders and invoices (`count: 3`) and incremented `wonDealsCount` (`0 -> 1`) and `wonRevenue` (`$0 -> $75000`).
