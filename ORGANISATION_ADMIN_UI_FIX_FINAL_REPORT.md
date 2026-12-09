# ORGANISATION ADMIN UI FIX FINAL REPORT

**Date:** 2026-12-09  
**Project:** TENANTHRX CRM  
**Branch:** `main`  

## A. Initial Audit
- **Shared Components Inspected:** `frontend/src/components/navigation/TopNavbar.tsx`, `frontend/src/components/common/ExportButtons.tsx`
- **Organisation Admin Pages Audited:** All 13 pages in `frontend/src/pages/orgadmin/`
- **Root Causes Identified:**
  1. `TopNavbar.tsx`: `#global-search-trigger` had `min-w-[140px]` inside a flex container squeezed by `shrink-0` right-hand controls, causing it to overflow and be overlapped by the `Live` badge.
  2. `ExportButtons.tsx`: Non-compact mode used `flex-wrap` (causing `CSV` and `Export PDF` to stack vertically inside dark hero headers); `compact` mode ignored `onDark` (rendering dark-slate `CSV` and `rose-600` `PDF` on dark navy backgrounds).
  3. Six `orgadmin` dark-hero pages (`OrgCustomerDashboardPage`, `OrgOrdersPurchasesPage`, `OrgProfitCommissionPage`, `OrgRealtimeActivityPage`, `OrgTasksWorkflowPage`, `OrgWorkforcePage`) omitted the `onDark` prop on `<ExportButtons />`.

## B. Eight Reported Issues

| Issue | Page | Root Cause | Fix Implemented | Verified |
|---|---|---|---|---|
| 1 | Organisation Dashboard | `#global-search-trigger` `min-w-[140px]` overflowed into `Live` badge | Changed to `min-w-0` in `TopNavbar.tsx` | Yes |
| 2 | Employees & Timesheets | `ExportButtons` wrapped vertically and lacked `onDark` | Changed `flex-wrap` to `flex-nowrap shrink-0` in `ExportButtons.tsx`; added `onDark` in `OrgWorkforcePage.tsx` | Yes |
| 3 | Customer Dashboard | `compact` mode in `ExportButtons` ignored `onDark` | Added `onDark` styling to `compact` mode in `ExportButtons.tsx`; added `onDark` in `OrgCustomerDashboardPage.tsx` | Yes |
| 4 | Tasks & Workflows | `ExportButtons` wrapped vertically and lacked `onDark` | Fixed `flex-nowrap shrink-0` in `ExportButtons.tsx`; added `onDark` in `OrgTasksWorkflowPage.tsx` | Yes |
| 5 | Orders & Purchases | `ExportButtons` lacked `onDark` on dark hero | Added `onDark` in `OrgOrdersPurchasesPage.tsx` | Yes |
| 6 | Billing & Finance | `ExportButtons` `flex-wrap` / card contrast | Standardized `flex-nowrap shrink-0` in `ExportButtons.tsx` | Yes |
| 7 | Profit & Commissions | `ExportButtons` wrapped vertically and lacked `onDark` | Fixed `flex-nowrap shrink-0` in `ExportButtons.tsx`; added `onDark` in `OrgProfitCommissionPage.tsx` | Yes |
| 8 | Real Time & Activity | `ExportButtons` wrapped vertically and lacked `onDark` | Fixed `flex-nowrap shrink-0` in `ExportButtons.tsx`; added `onDark` in `OrgRealtimeActivityPage.tsx` | Yes |

## C. Build & Test Results
- `npm run typecheck:frontend`: **PASSED** (exit code `0`)
- `npm run build:frontend`: **PASSED** (exit code `0`, 2170 modules built)
- Backend, database, authentication, and RBAC/PBAC were not modified.
