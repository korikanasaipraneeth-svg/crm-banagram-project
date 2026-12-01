# 02 — Functional QA Audit

## 1. Functional Areas Tested

| Functional Flow | Method | Result | Notes / Evidence |
|---|---|---|---|
| Landing Page Render & Navigation | Playwright UI | **PASS** | Renders cleanly at `http://localhost:3003/` with 0 console errors. |
| Browser Login Form (`POST /api/v1/auth/login`) | Playwright UI | **FAIL (BLOCKED)** | Returns `403 Forbidden`: *"Cross-origin state mutation is prohibited from untrusted origin."* when Vite runs on port `3003` (`ALLOWED_ORIGINS` only lists `5173`, `8080`). |
| Multi-Role API Login (9 Roles) | API (`audit_api_security.cjs`) | **PASS (9/9)** | Platform Admin, Org Admin, Dept Head, Regional Mgr, Sales Mgr, Sales Exec, Team Lead, BDE, and Customer (`rachel.green@vertextech.com`) all return `200 OK` with valid JWTs. |
| Invalid Password Handling | API | **PASS** | Returns `401` with generic error message. |
| Logout & Session Revocation | API | **PASS** | `POST /api/v1/auth/logout` returns `200`; replaying the revoked token on `GET /api/v1/auth/me` returns `401`. |
| Leads Full CRUD Lifecycle | API | **PASS** | `POST /api/v1/leads` (`201`) → `GET` (`200`) → `PATCH` (`200`) → `DELETE` (`200`) → `GET` (`404`). |
| Authenticated Dashboard Render | Playwright UI (seeded token) | **PARTIAL FAIL** | Renders KPIs and tables (`200` on REST data), but `POST /api/v1/realtime/ticket` fails with `403`, disabling real-time SSE updates. |
| Authenticated Leads & Pipeline Views | Playwright UI (seeded token) | **PARTIAL FAIL** | Pages render, but each navigation logs 2 console `403` errors from the realtime ticket call. |
| Existing 28-Suite Remediation Runner | `npm run test:remediation` | **FAIL (12/28 passed, 16 failed)** | See `10_AUTOMATED_TEST_RESULTS.md` for suite-by-suite breakdown. |

---

## 2. Key Functional Defects Observed

1. **Broken Out-of-the-Box Browser Login & Mutations (`DEF-001`):**
   - `frontend/vite.config.ts` binds to port `3000` (falling back to `3003` when busy), whereas `.env.example` only allows `5173` and `8080` in `ALLOWED_ORIGINS`. Every browser `POST`/`PATCH`/`DELETE` request via the Vite proxy fails with `403 Forbidden`.
2. **Existing Test Suite & Seed Mismatches (`DEF-003`, `DEF-014`):**
   - Running `scripts/test_phase5_documents_and_alerts.cjs` and `scripts/test_phase7_leads_customers_crud.cjs` fails on `test.user.123@example.com` due to rate-limit/lockout (`"Too many failed login attempts. Please try again in 15 minutes."`).
   - `scripts/test_phase_c_business_workflows.cjs` fails with `password authentication failed for user "postgres"` because it hardcodes default credentials instead of reading `DATABASE_URL` from `.env`.
   - Several modules have `0` seeded rows (`products`, `quotations`, `permissions`, `role_permissions`, `hitl_tasks`, `ai_audit_logs`), leaving empty-state UIs as the default.

---

## 3. Untested Functional Areas (Scope Limitation)
Due to the audit-only constraint and the `403` origin block on browser mutations, interactive UI form submissions (creating/editing leads, deals, tasks, quotations, file uploads, and export downloads through the browser UI) were not executed end-to-end in Playwright; CRUD was verified at the REST API layer instead.
