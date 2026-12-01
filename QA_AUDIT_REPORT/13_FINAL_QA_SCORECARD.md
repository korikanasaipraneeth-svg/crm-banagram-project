# 13 — Final QA Scorecard & Scoring Methodology

## 1. Scoring Methodology
Scores reflect **observed evidence only** from this audit pass, weighted by defect severity (`Critical = -20`, `High = -10`, `Medium = -5`, `Low = -2`) and **coverage completeness** (untested areas cap maximum achievable score; no category receives 100% without full automated + manual verification).

---

## 2. Category Scorecard

| QA Category | Score | Status | Rationale & Untested Areas |
|---|---|---|---|
| **Functional Testing** | **52 / 100** | **FAIL** | API CRUD & 9-role login work (`14/14`), **but** browser login & mutations are blocked (`403` origin mismatch, `DEF-001`), `/platform-admin/tenants` returns `404` (`DEF-005`), and 16/28 existing suites fail (`DEF-003`). Only 5 UI routes walked in browser. |
| **API Testing** | **68 / 100** | **NEEDS WORK** | Core auth, logout revocation, malformed JSON, and Leads CRUD pass; penalized for `404` on `/platform-admin/tenants` (`DEF-005`) and unauthenticated observability/docs routes (`DEF-004`). 86+ handlers discovered; subset exercised live. |
| **Security Testing** | **55 / 100** | **FAIL** | Strong JWT validation (`alg:none`, tampered sig, logout revocation), Helmet headers, and SQLi/XSS resistance; **heavily penalized** for RLS bypass risk + 24 unprotected tables (`DEF-002`), unauthenticated `/metrics` & `/observability/*` (`DEF-004`), 12 `npm audit` vulns (`DEF-006`), and `localStorage` JWT (`DEF-009`). |
| **Performance Testing** | **62 / 100** | **NEEDS WORK** | Healthy backend readiness (`17.78 ms` DB latency) and `0` CLS; penalized for `3x` duplicate API calls on dashboard (`DEF-008`), `3132 ms` dev FCP (`DEF-010`), and `582–796 ms` admin login (`DEF-013`). Production bundle (`vite build`) and k6 load test not run in this audit. |
| **Database Testing** | **60 / 100** | **NEEDS WORK** | `0` orphans, `0` duplicate emails, 54 indexes, clean schema; penalized for missing `FORCE ROW LEVEL SECURITY` & 24 tables without RLS (`DEF-002`), missing `pgvector` (`DEF-007`), and 16 empty tables (`DEF-014`). |
| **UI/UX Testing** | **70 / 100** | **PARTIAL PASS** | Clean layout, clear error banner on `/login`, and `0` horizontal overflow on tested Desktop/Mobile views; capped due to `DEF-001` blocking interactive UI flows and 137 uninspected pages. |
| **Accessibility Testing** | **58 / 100** | **NEEDS WORK** | `html[lang="en"]`, `h1` structure, input labels, button names, and image `alt`s passed on tested pages; penalized for missing `<main>`/`<nav>` landmarks (`DEF-011`) and missing skip link (`DEF-012`). `@axe-core/playwright` & screen-reader passes not executed. |
| **Visual Testing** | **75 / 100** | **PARTIAL PASS** | Desktop (`1280x720`) and Mobile (`375x667`) screenshots on `/`, `/login`, `/app/dashboard`, `/app/leads`, `/app/pipeline` show clean alignment and zero overflow; capped because only 5 of 255 unique routes were visually captured. |
| **Integration Testing** | **48 / 100** | **FAIL** | Critical Vite-to-Backend `ALLOWED_ORIGINS` break (`DEF-001`) breaks browser auth and SSE `/realtime/ticket` across all views, and `pgvector` is absent (`DEF-007`). |
| **Automation Coverage** | **45 / 100** | **FAIL** | `tsc --noEmit` passes (`0` errors), **but** `npm run test:remediation` passes only `12 / 28` suites (`42.9%` suite pass rate) due to lockouts and hardcoded DB credentials (`DEF-003`), and no Playwright E2E/axe/k6 suite is wired into the repo. |

**Weighted Overall Readiness Score:** **59.3 / 100 — NOT READY FOR PRODUCTION**
