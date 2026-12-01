# TENANTHRX CRM — Architecture Reconciliation

**Reference Document:** `TENANTHRX_ROLE_TO_ROLE_ARCHITECTURE.md`  
**Status:** Reconciled with Source Code

| Component | Documented Claim | Actual Source Verification | Status |
| :--- | :--- | :--- | :--- |
| **Frontend Stack** | React 19 + Vite + Tailwind | `frontend/package.json` (`react@^19.3.0`, `vite@^8.3.1`, `tailwindcss@^3.4.19`) | **VERIFIED** |
| **Backend Gateway** | Express + REST + SSE | `backend/src/index.ts` (Express 4.21, `/api/v1/realtime/stream`) | **VERIFIED** |
| **PostgreSQL** | `arsp_crm` | `backend/src/db/client.ts` connected to `arsp_crm` | **VERIFIED** |
| **Email 2FA OTP** | 6-digit OTP + Gmail SMTP | `backend/src/auth/emailOtpService.ts` + `SmtpEmailProvider.ts` | **VERIFIED** |
| **Role Hierarchy** | Rank 3 BDE / Rank 2 Sales Exec | `authorizationPolicy.ts` has `SALES_EXECUTIVE: 3`, `BDE: 2` — **Retained** because 7 backend services (`automationService`, `forecastingService`, `leadScoringService`, `reportingService`, `salesTeamService`, `quotationService`, `inboundEmailService`) use `< ROLE_HIERARCHY[UserRole.BDE]` to exclude Customers. | **RECONCILED** |
| **Tenant Isolation** | All routers tenant-isolated | 11 secondary routers + `inboundEmailRoutes.ts` were missing `requireTenantIsolation` — **Fixed** in `index.ts` & `inboundEmailRoutes.ts`. | **FIXED** |
