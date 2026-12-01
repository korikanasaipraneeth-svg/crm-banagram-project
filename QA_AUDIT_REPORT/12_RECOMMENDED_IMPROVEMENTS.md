# 12 — Recommended Improvements & Remediation Roadmap

*Note: This roadmap is for planning a separate improvement phase. No application changes were made during this audit.*

---

## Phase A — Critical Fixes (P0 — Immediate)
1. **Align Frontend Port & Backend `ALLOWED_ORIGINS` (`DEF-001`):**
   - *Action:* Standardize Vite port (`5173` or `3000`) across `vite.config.ts`, `README.md`, and `.env.example` `ALLOWED_ORIGINS`.
   - *Complexity:* Low | *Risk:* Low | *Validation:* Playwright browser login + lead creation + SSE `/realtime/ticket` returns `200`.
2. **Harden PostgreSQL RLS & App DB Role (`DEF-002`):**
   - *Action:* Configure `.env.example` / `docker-compose.yml` to use a non-superuser app role, add `FORCE ROW LEVEL SECURITY` to all 12 RLS tables, and add RLS policies to the remaining 24 tenant-scoped tables.
   - *Complexity:* Medium | *Risk:* Medium (requires testing all queries with `app.current_tenant_id` set) | *Validation:* Cross-tenant negative DB & API tests.

## Phase B — Core Functionality & Security (P1 — Pre-Release)
3. **Lock Down Unauthenticated Observability & Docs Endpoints (`DEF-004`):**
   - *Action:* Move `/metrics`, `/api/v1/observability/*`, and `/api/docs*` behind authentication/RBAC (or internal-only network policy) in production.
   - *Complexity:* Low | *Validation:* Unauthenticated `GET` returns `401`.
4. **Fix Missing `/api/v1/platform-admin/tenants` Route (`DEF-005`):**
   - *Action:* Implement or alias `GET /tenants` in `platformRoutes.ts` to match API contract.
   - *Complexity:* Low | *Validation:* `200 OK` for Platform Admin, `403` for all other roles.
5. **Remediate `npm audit` Vulnerabilities (`DEF-006`):**
   - *Action:* Upgrade `react-router-dom`, `nodemailer`, `vite`, and transitive `body-parser`/`follow-redirects`.
   - *Complexity:* Medium | *Risk:* Medium (router major/minor check) | *Validation:* `npm audit --audit-level=high` exits `0` + full typecheck & E2E pass.
6. **Provision `pgvector` in Dev/CI (`DEF-007`):**
   - *Action:* Use `pgvector/pgvector:pg16` Docker container or install `postgresql-18-pgvector` in WSL.
   - *Complexity:* Low | *Validation:* `vector` extension active in `pg_extension` + RAG endpoint tests pass.
7. **Fix Failing Remediation Test Suites (`DEF-003`):**
   - *Action:* Read `DATABASE_URL` from `.env` in `scripts/test_phase_c_*.cjs`, isolate test accounts to avoid rate-limit lockouts, and resolve assertion mismatches in the 16 failing suites.
   - *Complexity:* Medium | *Validation:* `npm run test:remediation` exits `0` (`28/28` passed).

## Phase C — Performance (P2/P3)
8. **Eliminate Duplicate Dashboard API Calls (`DEF-008`):**
   - *Action:* Introduce request deduplication/caching (e.g., TanStack Query) and `AbortController` cleanup in `useEffect` hooks.
   - *Complexity:* Medium | *Validation:* Playwright network count per resource === `1` on `/app/dashboard` load.
9. **Optimize Production Bundle & Login Latency (`DEF-010`, `DEF-013`):**
   - *Action:* Add Lighthouse CI gate on `vite preview` (`FCP < 1800ms`, `LCP < 2500ms`) and profile `POST /api/v1/auth/login`.
   - *Complexity:* Low–Medium.

## Phase D — UI/UX & Accessibility (P2)
10. **Add Semantic Landmarks & Skip Link (`DEF-011`, `DEF-012`):**
    - *Action:* Add `<main id="main-content">`, `<nav aria-label="...">`, and a keyboard-accessible skip link across public, auth, and app layouts.
    - *Complexity:* Low | *Validation:* `@axe-core/playwright` WCAG 2.2 AA scan passes with `0` violations.
11. **Migrate JWT Storage to `HttpOnly` Cookies (`DEF-009`):**
    - *Action:* Issue `HttpOnly; SameSite=Lax` auth cookies instead of `localStorage` tokens.
    - *Complexity:* High | *Validation:* `localStorage.getItem('arsp_auth_token')` is `null`; auth & logout revocation still pass.

## Phase E — Quality & Reliability
12. **Seed Baseline Data for All Modules (`DEF-014`) & Add CI Playwright + Axe + k6 Gates.**
