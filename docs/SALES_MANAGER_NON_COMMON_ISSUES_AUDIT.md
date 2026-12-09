# SALES MANAGER — NON-COMMON ISSUES ROOT CAUSE AUDIT

**Branch:** `fix/sales-manager-reported-issues`  
**Baseline Commit:** `e32eb06`  
**Date:** 2026-12-09  

| # | Route | Reported Problem | Root Cause | Status |
|---|---|---|---|---|
| 1 | `/app/whatsapp` | Country code disappears when updating phone number | Inline edit form in `WhatsAppPage.tsx` omitted `<select value={bizPhoneCountryCode}>` | PASS |
| 2 | `/app/whatsapp` | Invalid OAuth access token warning | Meta Graph API rejects invalid/placeholder token | BLOCKED (requires valid Meta token) |
| 3 | `/app/whatsapp` | Meta access token visibility & permissions | Browser autofill & password field behavior | PASS |
| 4 | `/app/whatsapp` | Webhook URL verification failure | Direct browser GET without `hub.mode=subscribe&hub.verify_token&hub.challenge` | NOT REPRODUCED (standard Meta contract) |
| 5 | `/app/whatsapp` | Gmail ID saved instead of Phone Number ID | Browser autofill populated email into `Phone Number ID *` | PASS |
| 6 | `/app/whatsapp` | Broadcast shows `1 sent, 0 failed` | 1 recipient entered (`9381378426`), so 1 sent / 0 failed is accurate | NOT REPRODUCED |
| 7 | `/app/email-marketing` | Missing combined Customers & Clients audience | `EmailMarketingPage.tsx` & `marketingService.ts` only had `ALL_LEADS` and `CUSTOMERS` | PASS |
| 8 | `/app/performance` | Completed events not updating dashboard | `PerformancePage.tsx` read only `crmStorage` instead of `/api/v1/activities?status=COMPLETED` | PASS |
| 9 | `/app/sales/audit` | `"Not showing the w"` | Incomplete report description | NEEDS CLARIFICATION |
| 10 | `/app/apps` | Previously logged-in account opens without login | Browser session persistence when not logged out | NOT REPRODUCED |
| 11 | `/app/sales/audit` | Profile before user in sidebar | `ACTIVE SCOPE` sidebar badge uses initial avatar (`L`) | NOT REPRODUCED |
| 12–15 | `/app/sales/notifications`, `/app/sales/escalations` | Overdue follow-ups & escalations missing in notifications | `SalesService.getNotifications` did not synthesize overdue/completed follow-ups or open escalations | PASS |
| 18 | `/app/sales/deals` | Numeric input shows `0` before entry (`0100`) | `Number("")` coerced empty input to `0` | PASS |
| 20 | `/app/sales/customers` | Customer 360 Purchase section clarity | `SalesCustomersPage.tsx` only read camelCase fields | PASS |
| 23 | `/app/sales/quotations` | Edited quotation reverts on refresh | `updateQuotationDiscount` only mutated `memoryQuotations` | PASS |
| 25 | `/app/sales/reports` | Prev/Next pagination broken | `PivotReportingPanel` didn't reset `page`, backend used ungrouped `totalRows` | PASS |
| 28 | `/app/dashboard` | Dark theme card inconsistency | `AIInsightCard.tsx` hardcoded dark gradient | PASS |
| 29 | `/app/sales/leads` | Employee assignment leaks across companies | Backend `assignLead` already scoped to `id` + `tenant_id` | NOT REPRODUCED |
| 30 | `/app/sales/pipeline` | Pipeline error banner | Intentional `bottlenecks` warning banner | NOT REPRODUCED |
| 31 | `/app/sales/teams` | Workload capacity rebalance doesn't save | `workloadScore` was not sent or updated in `updateRepAvailability` | PASS |
| 32 | `/app/sales/followups` | Completed follow-up remains in list | Hardcoded `if (followupId === 'flw-01')` early return in `completeFollowup` | PASS |
| 33 | `/app/documents` | PDF viewer `Failed to load PDF document.` | Non-PDF `file_data` served with `application/pdf` | PASS |
