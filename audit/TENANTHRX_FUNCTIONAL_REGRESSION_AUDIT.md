# TENANTHRX CRM — Functional & Regression Audit

- **TypeScript (`npm --prefix CRM run typecheck`)**: **PASS** (0 errors in `backend` & `frontend`).
- **Production Build (`npm --prefix CRM run build:all`)**: **PASS** (`tsc` + `vite build`, 2,134 modules, `6.18s`).
- **UI & Runtime Fixes Verified**:
  - `SalesDashboardPage.tsx` hook-order crash fixed.
  - Null-safety `.toLowerCase()` fixes across Regional, Department, Team, OrgAdmin, and Module pages.
  - Dark-header `Refresh` button contrast fixed on Sales & Regional dashboards.
  - Login & Signup pages updated with HRX logo, 6-digit OTP UI, and Google button removed.
  - Sidebar logo updated across all 9 role dashboards.
