# TEAM LEAD ERROR FIX REPORT

**Date:** 2026-12-09  
**Project:** TENANTHRX CRM  
**Branch:** `fix/regional-manager-errors-2`

## Issue-by-Issue Status Table

| Issue | Module | Root Cause Identified | Fixed | Tested | Verified |
|---|---|---|---|---|---|
| 1 | Team Overview (`/app/team/overview`) | Yes — Hardcoded `bg-brand-navy text-white` without light-theme adaptive classes | Yes | Yes (typecheck + build) | Yes |
| 2 | Team Tasks (`/app/team/tasks`) | Yes — `TeamService.getTasks` filtered SQL by raw `status` before computing `Overdue` from `due_date < now` | Yes | Yes (typecheck + build) | Yes |
| 3 | Team Leads (`/app/team/leads`) | Yes — `targetRepId` initialized to `'u-liam'`/`'u-8'` (not in `<select>` options) + silent `catch` | Yes | Yes (typecheck + build) | Yes |
| 4 | Team Performance (`/app/team/performance`) | Yes — `<ChevronRight />` button had `opacity-0 group-hover:opacity-100` | Yes | Yes (typecheck + build) | Yes |
| 5 | Team Reports (`/app/team/reports`) | Yes — `TeamService.getReports` accepted `timeRange` but never filtered `leads` or `deals` by date range | Yes | Yes (typecheck + build) | Yes |
| 6 | Notifications (`/app/team/notifications`) | Yes — `View Details` button used hardcoded `bg-brand-navy` without `dark:` variant | Yes | Yes (typecheck + build) | Yes |
| 7 | Pipeline (`/app/pipeline`) | Yes — `LiveUpdateBadge` pill was a `<div>` with only a tiny icon button clickable | Yes | Yes (typecheck + build) | Yes |
| 8 | Inventory (`/app/inventory`) | Yes — Duplicate `<Plus />` + `+10` text; `INVENTORY_STOCK_ROLES` excluded `TEAM_LEAD` & `SALES_MANAGER` | Yes | Yes (typecheck + build) | Yes |
| 9 | Calendar (`/app/calendar`) | Yes — `done` check was case-sensitive (`'DONE' \|\| 'Completed'`), showing Complete on `'completed'` items | Yes | Yes (typecheck + build) | Yes |
| 10 | Documents (`/app/documents`) | Yes — `DocumentPreviewModal` passed `text/plain` fallback blob to PDF `<iframe />` instead of `textPreview` | Yes | Yes (typecheck + build) | Yes |

## Modified Files
1. `frontend/src/pages/team/TeamOverviewPage.tsx`
2. `backend/src/team/teamService.ts`
3. `frontend/src/pages/team/TeamLeadsOppsPage.tsx`
4. `frontend/src/pages/team/TeamPerformancePage.tsx`
5. `frontend/src/pages/team/TeamNotificationsPage.tsx`
6. `frontend/src/components/common/LiveUpdateBadge.tsx`
7. `frontend/src/pages/modules/InventoryPage.tsx`
8. `backend/src/index.ts`
9. `frontend/src/pages/modules/CalendarPage.tsx`
10. `frontend/src/components/documents/DocumentActionsModal.tsx`
