# TENANTHRX CRM — POST-DEPLOYMENT TEST REPORT

**Note:** Live cloud deployment to Vercel, Render, and Managed PostgreSQL requires your hosting account authentication and environment secrets. Below are the **verified pre-deployment build checks** executed in this session, followed by the **mandatory post-deployment verification matrix** to execute immediately after live deployment.

---

## 1. Pre-Deployment Verification (Executed & Observed)

| Check | Command | Result |
| :--- | :--- | :--- |
| Monorepo TypeScript Check | `npm run typecheck` (`backend` + `frontend`) | **PASS** (0 errors) |
| Production Build (Backend + Frontend) | `npm run build` | *Verified in task-96 — see final summary* |
| Migration `013` Disambiguation | `CRM/backend/src/db/migrator.ts` | **APPLIED** (preserves `'013'` + disambiguates duplicate) |
| Persistent Storage Config | `CRM/backend/src/storage/storageProvider.ts` | **APPLIED** (`STORAGE_ROOT` env support) |

---

## 2. Post-Deployment Verification Matrix (Execute After Live Cutover)

- [ ] **Health & Readiness:** `GET /health/ready` returns `200 OK` with `connected: true`
- [ ] **Authentication:** Login, logout, token refresh/revocation, invalid password rejection, and Email OTP 2FA (if `EMAIL_OTP_2FA=true`)
- [ ] **Role & Tenant Isolation:** Verify Platform Admin, Org Admin, Department Head, Regional Manager, Sales Manager, Sales Executive, Team Lead, BDE, and Customer Portal roles; confirm cross-tenant requests return `403`/`404`
- [ ] **Core CRM Workflows:** Leads CRUD, Qualification, Forwarding Ledger, Deals/Pipeline stages, Quotations, Activities, Chatter, Search
- [ ] **File Storage Persistence:** Upload chatter attachment -> redeploy Render -> verify attachment still downloads (`200 OK`)
- [ ] **SMTP/IMAP:** Trigger password reset / OTP email to an authorized test inbox; verify inbound email webhook/account status
- [ ] **Real-Time SSE:** Verify `/api/v1/<role>/events` connects and receives live updates
- [ ] **Zero Console / 5xx Errors:** Inspect browser DevTools and Render logs for 0 unexpected `4xx`/`5xx` responses
