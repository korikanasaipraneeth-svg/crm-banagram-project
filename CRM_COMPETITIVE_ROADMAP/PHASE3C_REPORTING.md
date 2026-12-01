# Phase 3C — Advanced CRM Reporting

## 1. Pivot & Aggregation Engine (`backend/src/reporting/reportingService.ts`)

- **Strict Allowlist Security:** Never accepts raw SQL from clients. Grouping is restricted to `DEAL_GROUP_EXPRESSIONS` and `LEAD_GROUP_EXPRESSIONS` covering all 9 dimensions: `pipeline_stage`, `salesperson`, `sales_team`, `lead_source`, `creation_month`, `closing_month`, `lost_reason`, `deal_status`, and `revenue_range`. Non-allowlisted values return `400 INVALID_GROUP_BY`.
- **PostgreSQL Aggregation:** Computes `recordCount`, `totalRevenue`, `weightedRevenue`, `avgRevenue`, and grand totals directly from `deals`, `deal_pipeline_metadata`, `pipeline_stages`, `lost_reasons`, and `leads` with pagination (`page`, `limit`, `totalRows`, `totalPages`).
- **Exports:** Server-side CSV export (`POST /api/v1/reports/export/csv`) with formula-injection sanitization (`sanitizeCsvCell`) and `X-Content-Type-Options: nosniff`, plus client-side XLSX export (`exportToExcel`).

## 2. Saved & Shared Reports (`database/migrations/010_saved_reports.up.sql`)

- `saved_reports` table protected by `ENABLE` and `FORCE ROW LEVEL SECURITY`.
- Tenant-wide sharing (`is_shared: true`) restricted to `Team Lead+` (`403 FORBIDDEN` for `Sales Executive`); deletion restricted to report owner or `Sales Manager+`.

## 3. Frontend (`frontend/src/components/analytics/PivotReportingPanel.tsx`)

Integrated into [SalesReportsPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/sales/SalesReportsPage.tsx) under the **Pivot & Saved Reports** tab.
