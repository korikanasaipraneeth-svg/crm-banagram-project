# Phase 3B — Test Results

## 1. Builds & Migrations

| Check | Command | Result |
|---|---|---|
| Backend TypeScript build | `npm run build --workspace=backend` | **PASS** (exit 0) |
| Migrations `007`–`009` | `node --env-file=backend/.env backend/dist/db/migrator.js up` | **PASS** (`001`–`009` applied) |
| Frontend TypeScript check | `npm run typecheck:frontend` | **PASS** (exit 0) |
| Frontend Vite production build | `npm run build:frontend` | **PASS** (2128 modules built) |

## 2. Phase 3B Module Test Suites

| Suite | Result | Verified Coverage |
|---|---|---|
| `backend/tests/phase3b_email.test.cjs` | **PASS (8/8)** | `FORCE RLS` on 3 email tables, RBAC `403`, masked secret, HMAC `401` rejection, signed webhook Lead+Chatter+Attachment creation, duplicate `providerMessageId` idempotency, `In-Reply-To`/`References` threading, `422` failure queue & admin retry |
| `backend/tests/phase3b_teams.test.cjs` | **PASS (7/7)** | `FORCE RLS` on 5 team/assignment tables, Customer/Exec `403` RBAC, team & member creation, concurrent assignment race (`200` + `409`), concurrent round-robin distribution, manual override & history |
| `backend/tests/phase3b_scoring.test.cjs` | **PASS (6/6)** | `FORCE RLS` on 3 scoring tables, `arsp_user` cross-tenant `SELECT/UPDATE/DELETE` blocked, seeded config/rules, custom rule RBAC, deterministic score (`80 HIGH`) & explainable breakdown, manual override & history |

## 3. Regression & Playwright Verification

| Suite / Check | Result |
|---|---|
| `backend/tests/phase1_revalidation.test.cjs` | **PASS (4/4)** |
| `backend/tests/phase1_safety.test.cjs` | **PASS (8/8)** |
| `backend/tests/phase2a_acceptance.test.cjs` | **PASS (8/8)** |
| `backend/tests/phase2a_parity.test.cjs` | **PASS (7/7 groups)** |
| `backend/tests/phase2b_realtime_sse.test.cjs` | **PASS (6/6)** |
| `backend/tests/phase3a_acceptance.test.cjs` | **PASS (16/16)** |
| Playwright `/app/communications` (`1280x720`) | **PASS** (`overflowX: false`, `Inbound Email & Ingestion` rendered) |
| Playwright `/app/sales/teams` (`1280x720`) | **PASS** (`overflowX: false`, `Teams, Rules & Unassigned` rendered) |
| Playwright `/app/leads` (`375x667`) | **PASS** (`overflowX: false`) |
