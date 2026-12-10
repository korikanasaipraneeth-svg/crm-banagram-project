# ROLE-WISE LATENCY REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

| Role | Primary Dashboard Bundle | Measured Bundle Size (KB) | Notes |
|---|---|---|---|
| Platform Admin | `PlatformAdminDashboard` | 102.2 KB | Heavy multi-tenant admin tables |
| Organization Admin | `OrgAdminDashboard` | 113.4 KB | Heavy org-wide KPIs & billing panels |
| Regional Manager | `RegionalDashboardPage` | 26.7 KB | Lightweight relative to admin dashboards |
| Department Head | `DepartmentDashboardPage` | 35.1 KB | Moderate bundle |
| Sales Manager | `SalesDashboardPage` | 22.9 KB | Lightweight; shares `Sales*` subpages |
| Sales Executive | `SalesExecutiveDashboard` | 70.0 KB | Includes charts & inline widgets |
| Customer | `CustomerPortal` | 144.4 KB | Largest role-specific portal bundle |
