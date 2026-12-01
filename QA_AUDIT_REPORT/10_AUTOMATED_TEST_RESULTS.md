# 10 — Automated Test Results

## 1. TypeScript Compilation (`npm run typecheck`)
- **Backend (`tsc --noEmit`):** **PASSED** (exit code `0`)
- **Frontend (`tsc --noEmit`):** **PASSED** (exit code `0`)

---

## 2. Existing Remediation Test Suite (`npm run test:remediation`)
**Overall Result:** **12 / 28 suites PASSED, 16 suites FAILED** (exit code `1`).  
**Evidence:** `QA_AUDIT_REPORT/evidence/existing_remediation_tests.log`, `QA_AUDIT_REPORT/evidence/remediation_summary.json`.

| Suite | Status | Observed Failure / Notes |
|---|---|---|
| Phase 1: Authentication & Roles | **PASSED** | — |
| Phase 2: Multi-Tenancy & RLS | **PASSED** | — |
| Phase 3: Real Database Data Fallbacks | **PASSED** | — |
| Phase 4: Dashboard & Role Routes | **PASSED** | — |
| Phase 5: Documents & Real Alerts | **FAILED** | `test.user.123@example.com` locked out (`"Too many failed login attempts. Please try again in 15 minutes."`) |
| Phase 6: Errors, Forms & Idempotency | **PASSED** | — |
| Phase 7: Leads & Customer CRUD | **FAILED** | `test.user.123@example.com` locked out (`Too many failed login attempts`) |
| Phase 8: Opportunities & Pipeline | **FAILED** | `52 PASSED, 7 FAILED` |
| Phase 9: Tasks & Follow-ups | **FAILED** | `35 PASSED, 7 FAILED` |
| Phase 10: Reports & Analytics Exports | **FAILED** | `72 PASSED, 4 FAILED` |
| Phase 11: Real-time Sync & Notifications | **PASSED** | — |
| Phase 12: Search, Filters & Pagination | **FAILED** | Exit non-zero |
| Phase 13: UI/UX & Responsive Layout | **PASSED** | — |
| Phase 14: Performance & Redaction | **FAILED** | Exit non-zero |
| Phase 15: Final Regression & Audit | **FAILED** | `10 / 11 passed (1 failed)` |
| Customer Accounts Verification | **FAILED** | `28 PASSED, 1 FAILED` |
| Enterprise Architecture Verification | **PASSED** | — |
| Cross-Dashboard Sync Verification | **PASSED** | — |
| Phase B: Enterprise Data Integrity (M1 - M6) | **PASSED** | — |
| Phase C: Enterprise Business Workflows (M7 - M12) | **FAILED** | `password authentication failed for user "postgres"` (hardcoded DB credentials) |
| Phase D: Enterprise API & App Security (A1 - A10) | **PASSED** | — |
| Phase E: Enterprise Realtime & Notifications (R1 - R2) | **PASSED** | — |
| Phase F: Enterprise Frontend & Global Search (R3 - R10) | **FAILED** | Exit non-zero |
| Phase G: Enterprise AI Services & Documents (AI1 - AI8) | **FAILED** | Exit non-zero |
| Phase H: Enterprise Build, Environment & Deps (B1 - B8) | **FAILED** | `40 PASSED, 3 FAILED` |
| Phase I: Enterprise Documentation & Maintainability (D1 - D8) | **FAILED** | Exit non-zero |
| Phase J: Enterprise Observability & Performance (O1 - O8) | **FAILED** | `75 PASSED, 1 FAILED` |
| Phase K: Golden Baseline Final Enterprise Verification | **FAILED** | Exit non-zero |

---

## 3. Custom QA Audit Scripts (Executed in `QA_AUDIT_REPORT/scripts/`)

| Script | Scope | Result | Evidence File |
|---|---|---|---|
| `discover_inventory.cjs` | Frontend routes & page files | **329** routes (**255** unique), **142** page files | `evidence/discovery_inventory.json` |
| `analyze_discovery.cjs` | `npm audit` + backend routes | **12** npm vulns (`6` high, `6` mod); **86** primary route handlers | `evidence/npm_audit_summary.json` |
| `audit_database.cjs` | PostgreSQL schema, RLS, indexes, orphans | **36** tables, **12** RLS (0 forced), **0** orphans, **0** duplicates | `evidence/database_audit.json` |
| `audit_api_security.cjs` | Auth (9 roles), JWT, RBAC, CRUD, headers | **14/14** Auth, **10/11** RBAC (`404` on `/platform-admin/tenants`), **1/1** CRUD | `evidence/api_security_audit.json` |
| Playwright MCP Browser Checks | `/`, `/login`, `/app/dashboard`, `/app/leads`, `/app/pipeline` | Browser login & SSE ticket blocked (`403` origin); `0` horizontal overflow | `screenshots/*.png` |
