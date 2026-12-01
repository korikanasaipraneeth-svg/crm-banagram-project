# TENANTHRX CRM — Phase 2 Initial Inspection Report

**Date:** 2026-12-01  
**Project Path:** `C:\Users\korik\OneDrive\Desktop\love\CRM`  
**Environment:** Node.js v24.15.0, PostgreSQL (`arsp_crm` on `localhost:5432`), Vite 8.3.1, React 19.3  

## 1. Verified Architecture Inventory
- **Frontend**: `CRM/frontend/src/App.tsx` with `React.lazy` code splitting across 9 role portals (`/app/platform-admin`, `/app/org/dashboard`, `/app/regional/dashboard`, `/app/department/dashboard`, `/app/sales/dashboard`, `/app/team/dashboard`, `/app/executive/dashboard`, `/app/bde/dashboard`, `/app/customer/portal`).
- **Backend**: `CRM/backend/src/index.ts` + 22 mounted routers (`auth`, `platform-admin`, `organization-admin`, `department`, `regional`, `sales`, `team`, `executive`, `customer`, `dynamic`, `search`, `chatter`, `activities`, `pipeline`, `leads`, `quotations`, `email`, `sales-teams`, `lead-scoring`, `reports`, `forecasting`, `automation`).
- **Authentication**: `scryptSync` + `timingSafeEqual` (`backend/src/auth/crypto.ts`), HMAC-SHA256 JWT, `sessions` table revocation, 6-digit Email 2FA OTP (`emailOtpService.ts` + `email_otp_challenges`), Gmail SMTP (`smtp.gmail.com:587`), IMAP (`inboundEmailService.ts`).

## 2. Newly Discovered Defects (Phase 2 Inspection)
| ID | Severity | Location | Finding |
| :--- | :--- | :--- | :--- |
| **PBAC-P2-01** | **High** | `backend/src/index.ts:1293` (`POST /api/v1/deals`) | `Customer / Client` role is NOT blocked from creating internal deals (`POST /api/v1/deals` returned `201 Created`). |
| **PBAC-P2-02** | **High** | `backend/src/index.ts:601` (`GET /api/v1/core/sync-status`) | `Customer / Client` can access `/api/v1/core/sync-status` (`200 OK`) and read global cross-tenant counts/revenue (`totalLeads`, `pipelineValue`, `wonRevenue`); also executes 11 sequential `await` queries instead of `Promise.all`. |
| **AUTH-P2-01** | **Info** | `backend/src/auth/crypto.ts` | Password hashing uses `crypto.scryptSync` + `crypto.timingSafeEqual` (not Argon2id). Existing hashes in PostgreSQL are `scrypt` `salt:key` format and must be preserved for compatibility. |
