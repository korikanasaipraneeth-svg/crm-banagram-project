# TENANTHRX CRM — Pre-Implementation Baseline

**Date:** 2026-12-01  
**Repository:** `C:\Users\korik\OneDrive\Desktop\love\CRM` (`main` branch)  
**Database:** PostgreSQL (`arsp_crm` on `localhost:5432`, migrations `001`–`010` applied)  

## 1. Architecture Summary
- **Frontend**: React 19.3 + Vite 8.3.1 + Tailwind CSS (`CRM/frontend`).
- **Backend**: Node.js v24.15.0 + Express 4.21 + TypeScript (`CRM/backend`).
- **Auth**: JWT (`HS256`), `scrypt` password hashing, `sessions` table, Email 2FA 6-digit OTP (`email_otp_challenges`), Nodemailer Gmail SMTP (`smtp.gmail.com:587`).
- **Baseline Issues Identified**:
  1. 11 secondary routers in `backend/src/index.ts` and `inboundEmailRoutes.ts` lacked `requireTenantIsolation`.
  2. Live SSE stream `/api/v1/realtime/stream` filtered by `tenantId` but did not restrict `Customer / Client` connections from receiving internal CRM events.
  3. `ROLE_HIERARCHY` in `authorizationPolicy.ts` had `Sales Executive` (3) and `BDE` (2), opposite to the rank table in `TENANTHRX_ROLE_TO_ROLE_ARCHITECTURE.md` (which is intentionally retained for backward compatibility with 7 backend services).
