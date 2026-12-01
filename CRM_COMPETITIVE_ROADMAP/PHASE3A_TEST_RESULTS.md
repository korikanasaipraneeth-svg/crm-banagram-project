# Phase 3A — Test Results

## 1. Build, Typecheck & Migration Verification

| Check | Command | Result |
|---|---|---|
| Backend TypeScript build | `npm run build --workspace=backend` | **PASS** (exit 0) |
| Migration `006_quotations_proposals` | `node --env-file=backend/.env backend/dist/db/migrator.js up` | **PASS** (`001`–`006` applied) |
| Frontend TypeScript check | `npm run typecheck:frontend` | **PASS** (exit 0) |
| Frontend Vite production build | `npm run build:frontend` | **PASS** (2124 modules built) |

## 2. Phase 3A Acceptance Suite (`backend/tests/phase3a_acceptance.test.cjs`)

Executed against live PostgreSQL (`arsp_user`) and backend (`http://localhost:5000`): **16/16 PASS**.

1. `[PASS]` RLS & FORCE RLS on all 4 Phase 3A quotation tables (`crm_quotations`, `crm_quotation_items`, `crm_proposals`, `crm_quotation_audit_history`) — 4/4 verified
2. `[PASS]` Cross-tenant `SELECT/INSERT/UPDATE/DELETE` isolation (`arsp_user`, `tenant-globex` probing `tenant-acme`) — All 4 operations blocked
3. `[PASS]` Multipart attachment upload (PDF + PNG + path traversal sanitize)
4. `[PASS]` Link uploaded attachments to Chatter message
5. `[PASS]` Authenticated attachment download + byte integrity + `X-Content-Type-Options: nosniff`
6. `[PASS]` Unauthenticated attachment download blocked (`401`)
7. `[PASS]` Customer RBAC blocked from internal lead attachment (`403`)
8. `[PASS]` MIME spoofing detection (`MZ` header disguised as `application/pdf` -> `400 MIME_SPOOFING_DETECTED`)
9. `[PASS]` Oversized attachment upload rejected (`413`)
10. `[PASS]` Attachment deletion + disk removal (subsequent download -> `404`)
11. `[PASS]` Quotation ABAC discount limit enforced (`Sales Executive` 15% -> `403 ABAC_DISCOUNT_LIMIT_EXCEEDED`)
12. `[PASS]` Quotation CRUD create + server-side math (`subtotal=2000`, `discountAmount=300`, `taxAmount=306`, `finalAmount=2006`)
13. `[PASS]` Quotation `PATCH` + audit history tracking (`2` audit entries)
14. `[PASS]` Quotation transaction rollback on invalid line item (`quantity: -5` -> `400`, 0 partial rows persisted)
15. `[PASS]` Proposals create + Legacy `localStorage` import endpoint (`imported: 1`)
16. `[PASS]` Quotation `DELETE` endpoint

## 3. Regression & Playwright Verification

| Suite / Check | Result |
|---|---|
| `backend/tests/phase1_revalidation.test.cjs` | **PASS (4/4)** |
| `backend/tests/phase1_safety.test.cjs` | **PASS (8/8)** |
| `backend/tests/phase2a_acceptance.test.cjs` | **PASS (8/8)** |
| `backend/tests/phase2a_parity.test.cjs` | **PASS (7/7 groups)** |
| `backend/tests/phase2b_realtime_sse.test.cjs` | **PASS (6/6)** |
| Playwright `/app/quotations` (`1280x720`) | **PASS** (0 console errors, `overflowX: false`, headings rendered) |
| Playwright `/app/quotations` (`375x667`) | **PASS** (`overflowX: false`) |
