# 04 — Security Audit (OWASP Top 10 2025 & Source-First Trust Boundary Review)

**Methodologies:** `security-testing` + `security-audit` skills.  
**Note:** No destructive tests were executed; no secrets or tokens are printed in this report.

---

## 1. Confirmed Security Findings

### [CRITICAL] DEF-002 — PostgreSQL RLS Bypass Risk & Unprotected Tables
- **Trust Boundary:** Authenticated DB connection / Multi-tenant data isolation.
- **Evidence (`QA_AUDIT_REPORT/evidence/database_audit.json`):**
  - Only `12` of `36` tables have `relrowsecurity = true` (`contacts`, `customers`, `deals`, `invoices`, `leads`, `opportunities`, `orders`, `products`, `quotations`, `tasks`, `tickets`, `timeline_events`).
  - **All `12` RLS tables have `relforcerowsecurity = false` (`rls_forced: false`)** and are owned by `postgres`. Any connection using the `postgres` superuser (as configured in `.env.example` and `docker-compose.yml`) **completely bypasses RLS**.
  - **24 tables have no RLS enabled**, including `users`, `sessions`, `password_resets`, `documents`, `calendar_events`, `department_tasks`, `platform_audit_logs`, `team_notifications`, `forwarding_records`, `hitl_tasks`, and `ai_audit_logs`.

### [HIGH] DEF-004 — Unauthenticated Exposure of Internal Observability & API Metadata
- **OWASP Mapping:** A01:2025 Broken Access Control / A02:2025 Security Misconfiguration.
- **Evidence:** `GET /metrics`, `GET /api/v1/observability/alerts`, `GET /api/v1/observability/cache`, `GET /api/docs`, and `GET /api/docs/openapi.json` all return `200 OK` without an `Authorization` header.

### [HIGH] DEF-006 — Vulnerable Dependencies (`npm audit`)
- **OWASP Mapping:** A03:2025 Software Supply Chain Failures.
- **Evidence (`QA_AUDIT_REPORT/evidence/npm_audit_summary.json`):** `12` vulnerabilities (`6` high, `6` moderate, `0` critical):
  - **High:** `react-router-dom` / `react-router` (DoS via unbounded route-manifest path expansion; Prototype Pollution via `turbo-stream` deserializer), `body-parser` (DoS via trailing bytes after compressed body), `follow-redirects` (cross-realm `sensitiveHeaders` discarded), `vite` (`launch-editor` Windows command/flag issues, dev-only).
  - **Moderate:** `nodemailer` (direct dependency — `addressparser` recipient parsing bugs), `qs`, `minimatch`, `ip-address`, `postcss-selector-parser`, `@ts-morph/common`.

### [MEDIUM] DEF-009 — JWT Stored in `localStorage` Instead of `HttpOnly` Cookie
- **OWASP Mapping:** A07:2025 Authentication Failures / A04:2025 Cryptographic Failures.
- **Evidence:** `frontend/src/services/authApi.ts` lines `23-24` store the bearer JWT under `localStorage` key `arsp_auth_token` and user profile under `arsp_auth_user`, exposing session tokens to any future XSS vector.

---

## 2. Verified Security Controls (Passed)

| Check | Result | Evidence |
|---|---|---|
| JWT `alg: none` Rejection | **PASS** | Returned `401` |
| JWT Tampered Signature Rejection | **PASS** | Returned `401` |
| Session Revocation on Logout | **PASS** | Token replayed after `POST /api/v1/auth/logout` returned `401` |
| RBAC Cross-Role Enforcement | **PASS (9/10)** | `Customer` blocked (`403`) from leads, deals, tasks, org-admin, platform-admin; `Sales Executive` blocked (`403`) from org-admin & platform-admin. |
| `x-tenant-id` Header Spoofing | **PASS** | `Sales Executive` sending `x-tenant-id: tenant-globex` received zero `tenant-globex` records. |
| SQL Injection Probe (`/api/v1/search`) | **PASS** | Payload `' OR '1'='1` returned `200` with no SQL error leakage. |
| XSS Payload on Lead Create | **PASS** | `<script>alert("xss")</script>` was sanitized/not stored raw in response (`storedRawScript: false`). |
| Security Headers (Helmet) | **PASS** | `nosniff`, `DENY`, `HSTS`, `CSP` present; `X-Powered-By` removed. |
