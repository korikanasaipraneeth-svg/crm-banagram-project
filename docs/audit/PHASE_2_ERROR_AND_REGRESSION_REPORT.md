# TENANTHRX CRM — Phase 2 Error & Regression Report

**Date:** 2026-12-01  

- **TypeScript (`npm --prefix CRM run typecheck`)**: **PASS** (`0` errors in `backend` and `frontend`).
- **Production Build (`npm --prefix CRM run build:all`)**: **PASS** (`tsc` + `vite build`, 2,134 modules, `4.04s`).
- **Runtime Errors Resolved**:
  - `SalesDashboardPage.tsx`: Hook-order violation fixed (`useMemo` moved above early returns).
  - Null-safety `.toLowerCase()` guards added across Regional, Department, Team, OrgAdmin, and Module pages.
  - Dark-header `Refresh` button contrast fixed on `SalesDashboardPage.tsx` and `RegionalDashboardPage.tsx`.
- **Regression**:
  - Regional Manager APIs (14/14 active endpoints): `200 OK`.
  - Sales Manager APIs (21/21 endpoints): `200 OK`.
  - Gmail SMTP (`smtp.gmail.com:587`): `HEALTHY` (`EmailService.verifyConnection() === true`).
