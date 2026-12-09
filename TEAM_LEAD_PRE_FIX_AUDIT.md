# TEAM LEAD PRE-FIX AUDIT REPORT

**Date:** 2026-12-09  
**Project:** TENANTHRX CRM (`arsp-crm-monorepo`)  
**Branch:** `fix/regional-manager-errors-2` (tracking `origin/fix/regional-manager-errors-2`)  
**Latest Commit:** `1499ea8` (`fix(sales-manager): resolve all reported Sales Manager, WhatsApp, Email Marketing, Performance, and Documents issues`)  
**Remote:** `origin` -> `https://github.com/korikanasaipraneeth-svg/crm-banagram-project.git`

## 1. Existing Architecture
- **Monorepo:** npm workspaces (`frontend`, `backend`).
- **Frontend:** React 19.3, TypeScript 7, Vite 8, Tailwind CSS 3.4, React Router DOM 7, Recharts 3, Lucide React.
- **Backend:** Express 4, TypeScript 5.9, PostgreSQL (`pg`), Zod 4, Helmet, Express Rate Limit, Nodemailer, Twilio.
- **Auth / RBAC / PBAC / Tenant Isolation:** JWT/session middleware in `backend/src/middleware`, role-based & permission-based access control, multi-tenant `tenant_id` scoping.
- **Baseline Typecheck:** `npm run typecheck` (both `backend` and `frontend`) passes with exit code `0`.
- **Uncommitted Changes:** Untracked `docs/latency-audit/` directory (preserved).

## 2. Identified Affected Files & Root-Cause Hypotheses

| Issue | Route | Primary Frontend File | Root-Cause Hypothesis |
|---|---|---|---|
| 1 | `/app/team/overview` | `frontend/src/pages/team/TeamOverviewPage.tsx` | "Review Deals For Escalation" button uses hardcoded dark background/text classes without `dark:` / light-theme adaptive classes. |
| 2 | `/app/team/tasks` | `frontend/src/pages/team/TeamTasksPage.tsx` | Selecting `Pending` filter includes `overdue` tasks or frontend/backend status filter conflates `pending` and `overdue`. |
| 3 | `/app/team/leads` | `frontend/src/pages/team/TeamLeadsOppsPage.tsx` | "Confirm Transfer" handler or backend transfer endpoint fails to validate/persist `owner_id` or payload mismatch. |
| 4 | `/app/team/performance` | `frontend/src/pages/team/TeamPerformancePage.tsx` | Right-arrow (`>`) button/icon has `opacity-0 group-hover:opacity-100` (or similar hover-only visibility). |
| 5 | `/app/team/reports` | `frontend/src/pages/team/TeamReportsPage.tsx` | Date range dropdown (`Today's Pacing`, `This Week`, `This Month`, `This Quarter`) does not trigger re-fetch/re-calculation or API ignores range param. |
| 6 | `/app/team/notifications` | `frontend/src/pages/team/TeamNotificationsPage.tsx` | `View Details` buttons use hardcoded dark/navy background without light/dark theme adaptation. |
| 7 | `/app/pipeline` | `frontend/src/pages/modules/PipelinePage.tsx` | "Update Just Now" button does not trigger a fresh API fetch or fails to update timestamp/state properly. |
| 8 | `/app/inventory` | `frontend/src/pages/modules/InventoryPage.tsx` | `+10` button renders both a `<Plus />` icon and `"+10"` text (duplicate `+`), and stock adjustment API/handler fails. |
| 9 | `/app/calendar` | `frontend/src/pages/modules/CalendarPage.tsx` | "Complete" button triggers an API call that fails validation, status transition, or payload format ("Update failed."). |
| 10 | `/app/documents` | `frontend/src/pages/modules/DocumentsPage.tsx` | PDF viewer fails to load document due to missing/incorrect file retrieval endpoint, headers, auth token, or storage path handling. |

## 3. Potential Regression Risks
- Modifying shared UI or API endpoints could affect other roles (Sales Manager, Regional Manager, Department Manager, Platform Admin).
- All backend changes must preserve `tenant_id` isolation, RBAC/PBAC checks, and existing API contracts.
