# 11 — Bug & Defect Register

All 14 defects below are **confirmed** from direct execution evidence during this audit.

---

### DEF-001 — Frontend-to-Backend CSRF Origin Mismatch Blocks Browser Login & All Mutations
- **Affected Module:** Cross-Module (Vite Dev Server ↔ Backend Origin Guard)
- **Affected Page / Route:** `/login`, `/app/dashboard` (`POST /api/v1/auth/login`, `POST /api/v1/realtime/ticket`)
- **Category:** Integration / Functional
- **Severity:** **Critical** | **Priority:** **P0**
- **Description:** `frontend/vite.config.ts` sets `server.port: 3000` (falling back to `3003` if busy), while `.env.example` only sets `ALLOWED_ORIGINS="http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173"`. Backend CSRF origin validation rejects all state-mutating requests from `http://localhost:3000`–`3003`.
- **Steps to Reproduce:** 1. Copy `.env.example` to `.env`. 2. Run `npm run dev`. 3. Open `http://localhost:3003/login` and submit valid credentials.
- **Expected Behavior:** User logs in (`200 OK`) and connects to SSE `/api/v1/realtime/ticket`.
- **Actual Behavior:** `POST /api/v1/auth/login` and `POST /api/v1/realtime/ticket` return `403 Forbidden`: *"Cross-origin state mutation is prohibited from untrusted origin."*
- **Evidence:** Playwright network log (`488. [POST] http://localhost:3003/api/v1/auth/login => [403] Forbidden`), `screenshots/login_desktop.png`.
- **Root Cause:** Configuration mismatch across `frontend/vite.config.ts` (`port: 3000`), `README.md` (`5173`), and `.env.example` (`ALLOWED_ORIGINS`).
- **Technical / Business Impact:** Complete inability to log in or mutate any CRM data from the browser in default local dev setup.
- **Recommended Resolution:** Align `vite.config.ts`, `README.md`, and `.env.example` `ALLOWED_ORIGINS` (e.g., include `http://localhost:3000,http://127.0.0.1:3000` and document port alignment).
- **Suggested Testing:** Playwright E2E login + lead creation + SSE connection test after config alignment.

---

### DEF-002 — PostgreSQL RLS Bypass Risk (`FORCE ROW LEVEL SECURITY` Disabled) & 24 Unprotected Tables
- **Affected Module:** Database / Multi-Tenant Security
- **Affected Page / Route:** Database tier (`arsp_crm`)
- **Category:** Security / Database
- **Severity:** **Critical** | **Priority:** **P0**
- **Description:** Only 12 of 36 tables have RLS enabled, none have `FORCE ROW LEVEL SECURITY`, and all are owned by `postgres`. Default `.env.example` and `docker-compose.yml` connect as `postgres` (superuser), bypassing all RLS policies. 24 tables (`users`, `sessions`, `password_resets`, `documents`, `platform_audit_logs`, `hitl_tasks`, `ai_audit_logs`, etc.) have no RLS at all.
- **Steps to Reproduce:** Query `pg_class` for `relrowsecurity` and `relforcerowsecurity` on `public` tables (`QA_AUDIT_REPORT/scripts/audit_database.cjs`).
- **Expected Behavior:** Application connects as a non-superuser role with `FORCE ROW LEVEL SECURITY` enabled on all tenant-scoped tables.
- **Actual Behavior:** `rls_forced: false` on all 12 RLS tables; 24 tables have `rls_enabled: false`.
- **Evidence:** `QA_AUDIT_REPORT/evidence/database_audit.json`.
- **Root Cause:** `database/init.sql` omits `FORCE ROW LEVEL SECURITY`, omits RLS on 24 tables, and `.env.example` / `docker-compose.yml` default to superuser `postgres`.
- **Technical / Business Impact:** Any SQL query bug or missing `WHERE tenant_id` clause can leak cross-tenant data when connected as `postgres`.
- **Recommended Resolution:** Use a dedicated non-superuser DB role for the application pool, add `ALTER TABLE ... FORCE ROW LEVEL SECURITY`, and extend RLS policies to all tenant-scoped tables.
- **Suggested Testing:** Negative multi-tenant isolation test connecting as app role without `app.current_tenant_id` set.

---

### DEF-003 — 16 of 28 Existing Remediation Test Suites Fail
- **Affected Module:** Automated Test Infrastructure (`scripts/`)
- **Affected Page / Route:** `npm run test:remediation`
- **Category:** Reliability / Automation
- **Severity:** **High** | **Priority:** **P1**
- **Description:** Running the master test runner results in `12 / 28 suites passed (16 failed)`.
- **Steps to Reproduce:** Run `npm run test:remediation`.
- **Expected Behavior:** All 28 verification suites pass cleanly against a freshly seeded environment.
- **Actual Behavior:** 16 suites fail due to account lockouts on `test.user.123@example.com` (`Phase 5`, `Phase 7`), hardcoded `postgres:postgres` DB credentials (`Phase C`), and assertion failures (`Phase 8`, `9`, `10`, `15`, `H`, `J`, etc.).
- **Evidence:** `QA_AUDIT_REPORT/evidence/remediation_summary.json`.
- **Root Cause:** Shared test accounts triggering auth rate-limit/lockout across sequential suites, plus hardcoded DB credentials in test scripts.
- **Technical / Business Impact:** CI/CD quality gates cannot trust the regression suite.
- **Recommended Resolution:** Refactor test scripts to read `DATABASE_URL` from `.env`, isolate test user accounts per suite, and fix failing assertions.
- **Suggested Testing:** Re-run `npm run test:remediation` and verify `28 / 28` pass.

---

### DEF-004 — Unauthenticated Exposure of `/metrics`, `/api/v1/observability/*`, and `/api/docs`
- **Affected Module:** Backend Observability & Docs (`backend/src/index.ts`)
- **Affected Page / Route:** `/metrics`, `/api/v1/observability/alerts`, `/api/v1/observability/cache`, `/api/docs`, `/api/docs/openapi.json`
- **Category:** Security
- **Severity:** **High** | **Priority:** **P1**
- **Description:** Observability telemetry, alert rules, cache stats, and full OpenAPI specifications return `200 OK` without authentication.
- **Steps to Reproduce:** Send unauthenticated `GET` requests to `/metrics`, `/api/v1/observability/alerts`, `/api/v1/observability/cache`, `/api/docs/openapi.json`.
- **Expected Behavior:** Protected by `authenticateToken` + admin role check (or restricted to internal network).
- **Actual Behavior:** All return `200 OK` publicly.
- **Evidence:** `QA_AUDIT_REPORT/evidence/api_security_audit.json` (`unauthenticatedExposure`).
- **Root Cause:** Routes are mounted in `backend/src/index.ts` (lines 388–432) *before* `app.use('/api', authenticateToken)` at line 470.
- **Technical / Business Impact:** Information disclosure of internal API surface, alert thresholds, and runtime telemetry.
- **Recommended Resolution:** Require Platform Admin auth or internal-only network/bearer token on observability and docs endpoints in production.
- **Suggested Testing:** Unauthenticated `GET` returns `401`; non-admin returns `403`.

---

### DEF-005 — `GET /api/v1/platform-admin/tenants` Returns `404 Not Found` for Platform Admin
- **Affected Module:** Platform Admin API (`backend/src/platform/platformRoutes.ts`)
- **Affected Page / Route:** `GET /api/v1/platform-admin/tenants`
- **Category:** API / Functional
- **Severity:** **High** | **Priority:** **P1**
- **Description:** Authenticated `Platform Admin` (`diana.vance@arsp.internal`) receives `404` on `/api/v1/platform-admin/tenants`.
- **Steps to Reproduce:** Log in as `Platform Admin` and `GET /api/v1/platform-admin/tenants`.
- **Expected Behavior:** `200 OK` with tenant list.
- **Actual Behavior:** `404 Not Found`.
- **Evidence:** `QA_AUDIT_REPORT/evidence/api_security_audit.json` (`rbacMatrix`).
- **Root Cause:** Route path `/tenants` is missing or named differently under `platformRouter`.
- **Technical / Business Impact:** Platform Admin tenant listing contract fails.
- **Recommended Resolution:** Verify and align `platformRoutes.ts` and `openapi.json` tenant endpoint paths.
- **Suggested Testing:** API contract test for `GET /api/v1/platform-admin/tenants` (`200` for Platform Admin, `403` for others).

---

### DEF-006 — 12 Known Dependency Vulnerabilities (`6` High, `6` Moderate)
- **Affected Module:** Dependencies (`package-lock.json`)
- **Affected Page / Route:** Monorepo-wide (`react-router-dom`, `body-parser`, `follow-redirects`, `vite`, `nodemailer`, etc.)
- **Category:** Security (OWASP A03:2025 Supply Chain)
- **Severity:** **High** | **Priority:** **P1**
- **Description:** `npm audit` reports 6 high and 6 moderate advisories, including direct dependencies `react-router-dom`, `vite`, and `nodemailer`.
- **Steps to Reproduce:** Run `npm audit --json`.
- **Expected Behavior:** Zero high/critical vulnerabilities in production dependencies.
- **Actual Behavior:** 6 high, 6 moderate vulnerabilities.
- **Evidence:** `QA_AUDIT_REPORT/evidence/npm_audit_summary.json`.
- **Root Cause:** Outdated package versions in lockfile.
- **Technical / Business Impact:** Exposure to DoS (`body-parser`, `react-router`), prototype pollution (`react-router`), and email address-parsing issues (`nodemailer`).
- **Recommended Resolution:** Upgrade `react-router-dom`, `nodemailer`, `vite`, and run `npm audit fix` with regression testing.
- **Suggested Testing:** Re-run `npm audit` and full E2E/API suite after upgrades.

---

### DEF-007 — `pgvector` Extension Missing in Local PostgreSQL Skips Vector/RAG Initialization
- **Affected Module:** Database / AI RAG Engine
- **Affected Page / Route:** `database/init.sql`, `/app/rag-knowledge`
- **Category:** Database / Integration
- **Severity:** **High** | **Priority:** **P1**
- **Description:** `database/init.sql` catches missing `vector` extension and skips `pgvector` initialization (`NOTICE: Vector extension not installed, skipping pgvector initialization.`).
- **Steps to Reproduce:** Initialize `arsp_crm` on PostgreSQL without `pgvector` installed; inspect `pg_extension`.
- **Expected Behavior:** `pgvector` installed or documented fallback behavior verified.
- **Actual Behavior:** Only `plpgsql` and `uuid-ossp` are installed.
- **Evidence:** `QA_AUDIT_REPORT/evidence/database_audit.json`.
- **Root Cause:** Local WSL PostgreSQL 18 lacks `postgresql-18-pgvector` package.
- **Technical / Business Impact:** Vector similarity search / RAG features cannot use `pgvector` natively in this environment.
- **Recommended Resolution:** Install `pgvector` for PostgreSQL or use `docker-compose.yml` (`pgvector/pgvector:pg16`).
- **Suggested Testing:** Verify `SELECT * FROM pg_extension WHERE extname = 'vector'` and test RAG endpoints.

---

### DEF-008 — Dashboard Fires 2x–3x Duplicate API Requests on Mount
- **Affected Module:** Frontend Data Fetching (`AuthContext` / `CRMDataContext` / Dashboard)
- **Affected Page / Route:** `/app/dashboard`
- **Category:** Performance
- **Severity:** **Medium** | **Priority:** **P2**
- **Description:** Navigating to `/app/dashboard` fires 3 identical `GET` requests each for `/leads`, `/deals`, `/products`, `/orders`, `/invoices`, `/tickets`, `/customer-account/accounts`, and 2 each for `/notifications`, `/reports`, and `/overview`.
- **Steps to Reproduce:** Open DevTools/Playwright network log and navigate to `/app/dashboard`.
- **Expected Behavior:** At most 1 request per resource on mount (or deduplicated via query cache / AbortController).
- **Actual Behavior:** 2x–3x duplicate requests fired concurrently.
- **Evidence:** Playwright network log (`737–769` in session log).
- **Probable Root Cause:** Multiple context providers/components calling fetch in `useEffect` without request deduplication or StrictMode cleanup.
- **Technical / Business Impact:** Triples backend DB load and slows dashboard startup.
- **Recommended Resolution:** Consolidate data fetching with deduplication/caching (e.g., TanStack Query or shared in-flight promise map) and `AbortController` cleanup.
- **Suggested Testing:** Assert `GET /api/v1/leads` count === `1` on `/app/dashboard` load in Playwright.

---

### DEF-009 — JWT Stored in `localStorage` Instead of `HttpOnly` Cookie
- **Affected Module:** Frontend Auth (`frontend/src/services/authApi.ts`)
- **Affected Page / Route:** Global (`arsp_auth_token`)
- **Category:** Security
- **Severity:** **Medium** | **Priority:** **P2**
- **Description:** Bearer JWT is stored in `localStorage` (`arsp_auth_token`), making it readable by any JavaScript executing in the origin.
- **Steps to Reproduce:** Inspect `frontend/src/services/authApi.ts` lines `23-24`.
- **Expected Behavior:** Session token stored in `HttpOnly; Secure; SameSite=Lax` cookie.
- **Actual Behavior:** Stored in `localStorage`.
- **Evidence:** `frontend/src/services/authApi.ts#L23-L24`.
- **Root Cause:** Stateless bearer-token client design.
- **Technical / Business Impact:** Any XSS flaw enables full session hijacking.
- **Recommended Resolution:** Migrate session transport to `HttpOnly` cookies with CSRF protection.
- **Suggested Testing:** Verify `document.cookie` and `localStorage` do not contain raw JWTs.

---

### DEF-010 — Slow Landing Page FCP (`3132 ms`) & `242` Static Requests in Dev Mode
- **Affected Module:** Frontend Landing Page
- **Affected Page / Route:** `/`
- **Category:** Performance
- **Severity:** **Medium** | **Priority:** **P2**
- **Description:** Landing page measured `FCP = 3132 ms` (threshold ≤ 1800 ms) and `DOMContentLoaded = 2157 ms` with 242 static module requests.
- **Steps to Reproduce:** Navigate to `http://localhost:3003/` and evaluate `performance.getEntriesByType('paint')`.
- **Expected Behavior:** FCP ≤ 1800 ms.
- **Actual Behavior:** `3132 ms` in Vite dev mode.
- **Evidence:** Playwright `browser_evaluate` telemetry.
- **Probable Root Cause:** Unbundled Vite dev ESM graph + heavy `LandingPage.tsx` (1800+ lines).
- **Technical / Business Impact:** Sluggish perceived first load in dev and potentially large initial chunk if not split.
- **Recommended Resolution:** Measure production `vite build` with Lighthouse CI and lazy-load below-the-fold sections.
- **Suggested Testing:** Run Lighthouse CI against `vite preview` and assert `FCP < 1800ms`, `LCP < 2500ms`.

---

### DEF-011 — Missing `<main>` Landmark on Landing/Login & Missing `<nav>` Landmark on Dashboard
- **Affected Module:** Frontend Layout / Semantic HTML
- **Affected Page / Route:** `/`, `/login`, `/app/dashboard`
- **Category:** Accessibility (WCAG 1.3.1)
- **Severity:** **Medium** | **Priority:** **P2**
- **Description:** `/` and `/login` have `0` `<main>` landmarks; `/app/dashboard` has `0` `<nav>` landmarks.
- **Steps to Reproduce:** Query `document.querySelectorAll('main, [role="main"]')` and `nav, [role="navigation"]`.
- **Expected Behavior:** Every page has one `<main>` landmark and navigation regions use `<nav>`.
- **Actual Behavior:** Missing landmarks (`0`).
- **Evidence:** Playwright `browser_evaluate` a11y telemetry.
- **Root Cause:** Generic `<div>` wrappers used instead of semantic HTML5 landmarks.
- **Technical / Business Impact:** Screen-reader landmark navigation is degraded.
- **Recommended Resolution:** Wrap primary page content in `<main id="main-content">` and sidebar/top navigation in `<nav aria-label="...">`.
- **Suggested Testing:** `@axe-core/playwright` landmark rules pass with 0 violations.

---

### DEF-012 — Missing Skip-to-Main-Content Link (WCAG 2.4.1)
- **Affected Module:** Frontend Global Navigation
- **Affected Page / Route:** `/`, `/login`, `/app/dashboard`
- **Category:** Accessibility (WCAG 2.4.1 Level A)
- **Severity:** **Medium** | **Priority:** **P2**
- **Description:** No skip link (`a[href="#main"]` / `a[href="#main-content"]`) is present.
- **Steps to Reproduce:** Inspect DOM on `/`, `/login`, `/app/dashboard` for skip links.
- **Expected Behavior:** First `Tab` press reveals a visible "Skip to main content" link.
- **Actual Behavior:** `skipLink: false`.
- **Evidence:** Playwright `browser_evaluate` a11y telemetry.
- **Root Cause:** Not implemented in layout shell.
- **Technical / Business Impact:** Keyboard-only users must tab through all header/sidebar links on every navigation.
- **Recommended Resolution:** Add an `sr-only focus:not-sr-only` skip link targeting `#main-content`.
- **Suggested Testing:** Playwright keyboard `Tab` test verifying focus moves to `#main-content`.

---

### DEF-013 — Elevated Platform Admin Login Latency (`582–796 ms`)
- **Affected Module:** Backend Auth (`POST /api/v1/auth/login`)
- **Affected Page / Route:** `POST /api/v1/auth/login`
- **Category:** Performance
- **Severity:** **Low** | **Priority:** **P3**
- **Description:** Platform Admin login took `795.79 ms` on first run and `582.08 ms` on second run (exceeding 500 ms API budget).
- **Steps to Reproduce:** Measure `POST /api/v1/auth/login` for `diana.vance@arsp.internal`.
- **Expected Behavior:** Response time ≤ 500 ms.
- **Actual Behavior:** `582.08 ms`–`795.79 ms`.
- **Evidence:** `QA_AUDIT_REPORT/evidence/api_security_audit.json`.
- **Probable Root Cause:** CPU-bound `scrypt` parameters + synchronous session/audit writes.
- **Technical / Business Impact:** Minor auth delay under concurrent logins.
- **Recommended Resolution:** Profile login handler and ensure async non-blocking audit logging.
- **Suggested Testing:** k6 auth load test asserting `p(95) < 500ms`.

---

### DEF-014 — Empty Seed Data (`0` Rows) in 16 Database Tables
- **Affected Module:** Database Seed (`database/init.sql`)
- **Affected Page / Route:** `products`, `quotations`, `permissions`, `role_permissions`, `hitl_tasks`, `ai_audit_logs`, etc.
- **Category:** Database / Functional
- **Severity:** **Low** | **Priority:** **P3**
- **Description:** 16 of 36 tables contain `0` rows after running `database/init.sql`.
- **Steps to Reproduce:** Run `audit_database.cjs` after seeding `database/init.sql`.
- **Expected Behavior:** Representative baseline records seeded for core modules (`products`, `quotations`, `permissions`, `hitl_tasks`).
- **Actual Behavior:** `0` rows in 16 tables.
- **Evidence:** `QA_AUDIT_REPORT/evidence/database_audit.json`.
- **Root Cause:** Incomplete seed script coverage in `database/init.sql`.
- **Technical / Business Impact:** Modules render empty states by default and automated tests must seed their own prerequisites.
- **Recommended Resolution:** Add deterministic, idempotent seed records for `products`, `quotations`, `permissions`, and `hitl_tasks`.
- **Suggested Testing:** Re-run DB audit and verify non-zero baseline counts.
