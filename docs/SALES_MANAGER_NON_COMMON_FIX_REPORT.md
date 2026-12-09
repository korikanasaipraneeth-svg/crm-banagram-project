# SALES MANAGER — NON-COMMON FIX REPORT

**Branch:** `fix/sales-manager-reported-issues`  
**Date:** 2026-12-09  

## Files Modified
1. `frontend/src/components/cards/AIInsightCard.tsx` — Added light/dark theme support.
2. `frontend/src/pages/sales/SalesDealsPage.tsx` — Removed duplicate `+ `, fixed numeric `0` input coercion.
3. `frontend/src/pages/sales/SalesFollowupsPage.tsx` — Removed duplicate `+ `.
4. `frontend/src/pages/sales/SalesTeamsPage.tsx` — Added `workloadScore` validation and API forwarding.
5. `frontend/src/services/salesApi.ts` — Added `workloadScore` parameter to `updateRepAvailability`.
6. `frontend/src/pages/sales/SalesAIInsightsPage.tsx` — Mapped `nba.type`/`relatedRecord` to target routes.
7. `frontend/src/components/analytics/PivotReportingPanel.tsx` — Reset `page` to `1` on filter change.
8. `frontend/src/pages/modules/WhatsAppPage.tsx` — Added country code `<select>` to inline phone edit; added `autoComplete="off"` and numeric pattern to `Phone Number ID *`; added `autoComplete="new-password"` to `Meta Access Token *`.
9. `frontend/src/pages/modules/EmailMarketingPage.tsx` — Added `CUSTOMERS_AND_CLIENTS` audience option.
10. `frontend/src/pages/modules/PerformancePage.tsx` — Integrated live `/api/v1/activities?status=COMPLETED` counts.
11. `frontend/src/pages/sales/SalesCustomersPage.tsx` — Normalized snake_case/camelCase fields in Customer 360 Purchases tab.
12. `backend/src/sales/salesRoutes.ts` — Forwarded `workloadScore` to `updateRepAvailability`.
13. `backend/src/sales/salesService.ts` — Persisted `updateQuotationDiscount` to `crm_quotations`; updated `workloadScore`; removed `flw-01` early return in `completeFollowup`; added dynamic overdue/completed follow-up and escalation notifications in `getNotifications`.
14. `backend/src/reporting/reportingService.ts` — Computed `totalPages` from `groups.length`.
15. `backend/src/marketing/marketingService.ts` — Added numeric `phoneNumberId` validation; added `CUSTOMERS_AND_CLIENTS` distinct email count.
16. `backend/src/index.ts` — Added `%PDF-` magic-byte check in `/api/v1/documents/:id/download`.
