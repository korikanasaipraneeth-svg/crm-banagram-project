# SALES EXECUTIVE PHASE 1 DISCOVERY REPORT

**Date:** 2026-12-09  
**Project:** TENANTHRX CRM (`arsp-crm-monorepo`)  

## 1. Architecture & Relevant Files
- **Routing & Guards:** `frontend/src/App.tsx` (`RoleGuardLayout` for `/app/sales/*`, `/app/employees`, `/app/executive/*`, `/app/leads`, `/app/inventory`, `/app/documents`, `/app/pipeline`)
- **Apps Launcher:** `frontend/src/pages/modules/AppsLauncherPage.tsx`
- **AI Modal:** `frontend/src/components/ai/LeadScoreModal.tsx`
- **Executive Pages:** `frontend/src/pages/executive/ExecutivePipelinePage.tsx`, `ExecutiveCustomersPage.tsx`, `ExecutiveReportsPage.tsx`
- **Shared Components:** `frontend/src/components/common/ExportButtons.tsx`, `frontend/src/components/common/LiveUpdateBadge.tsx`
- **Core Modules:** `frontend/src/pages/modules/LeadsPage.tsx`, `InventoryPage.tsx`, `DocumentsPage.tsx`, `PipelinePage.tsx`
- **Backend:** `backend/src/index.ts` (`/api/v1/products/:id`, `/api/v1/documents/:id/download`), `backend/src/leads/` (lead conversion)

## 2. Initial Root-Cause Hypotheses
- **SE-01 (`/app/sales/dashboard`):** `RoleGuardLayout` restricts `/app/sales/*` to Sales Manager & above; Sales Executive's own dashboard is `/app/dashboard` / `/app/executive/*`.
- **SE-02 (`LeadScoreModal.tsx`):** Hardcoded `bg-[#0B1628] text-white` without light-theme classes.
- **SE-03 (`/app/executive/pipeline`):** `ExportButtons` missing `onDark` and `flex-nowrap` on dark hero.
- **SE-04 (`/app/executive/customers`):** `ExportButtons` missing `onDark` on blue/dark hero.
- **SE-05 (`/app/executive/reports`):** `<select>` dropdown uses dark background/text without readable option contrast.
- **SE-06 (`/app/pipeline`):** `LiveUpdateBadge` already updated in prior commit; verify `PipelinePage.tsx`.
- **SE-07 (`/app/leads`):** `handleBulkConvert` in `LeadsPage.tsx` — inspect `leadLifecycleApi.convertTransactional` and backend error handling.
- **SE-08 (`/app/inventory`):** `INVENTORY_STOCK_ROLES` in `backend/src/index.ts` does not include `UserRole.SALES_EXECUTIVE`.
- **SE-09 (`/app/documents`):** `backend/src/index.ts:3336` treats raw base64 PDF strings (without `data:application/pdf;base64,` prefix, e.g., `JVBERi0xLjQK...`) as `utf8` text!
- **SE-11 (`/app/employees`):** `RoleGuardLayout` restricts `/app/employees` to Team Lead & above, yet `AppsLauncherPage.tsx` shows the `Employees` tile to Sales Executive.
