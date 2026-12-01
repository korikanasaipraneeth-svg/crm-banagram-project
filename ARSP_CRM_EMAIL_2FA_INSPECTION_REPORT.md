# ARSP CRM (TENANTHRX) — Email OTP Two-Factor Authentication (2FA) Inspection Report

**Date:** 2026-12-01  
**Phase:** Phase 1 — Complete Project Inspection (Pre-Implementation)  
**Database:** PostgreSQL (`arsp_crm` on `localhost:5432`)  

---

## 1. Existing Project Architecture
- **Monorepo Layout**: `CRM/` with workspaces `frontend/` (React 19 + TypeScript + Vite 8.3.1 + Tailwind CSS) and `backend/` (Node.js v24 + Express 4 + TypeScript).
- **Database Layer**: PostgreSQL via `pg` connection pool (`backend/src/db/client.ts`) with SQL migrations managed by `backend/src/db/migrator.ts` (`database/migrations/001`–`005` applied).
- **Security & Middleware**: Helmet headers, CORS + CSRF Origin validation, 2 MB body limits, per-endpoint rate limiters (`payloadMiddleware.ts`), RBAC/ABAC (`security/authorizationPolicy.ts`), and JWT revocation (`auth/tokenRevocation.ts`).

---

## 2. Authentication Flow & Existing Login Implementation
- **Backend Routes (`backend/src/auth/authRoutes.ts`)**:
  - `POST /register`: User & organization registration.
  - `POST /login`: Calls `AuthService.login(...)`.
  - `POST /google`: Calls `AuthService.oauthLogin('google', ...)`.
  - `POST /forgot-password` & `POST /reset-password`: Password recovery via `password_resets` table.
  - `POST /logout`: Revokes JWT and marks `sessions.is_revoked = TRUE`.
- **Password Security (`backend/src/auth/crypto.ts`)**:
  - Uses `crypto.scryptSync` with 16-byte random salt (`salt:derivedKeyHex`) and `crypto.timingSafeEqual`.
- **Session Management (`backend/src/auth/authService.ts`)**:
  - Generates HMAC-SHA256 JWT (`iss: 'arsp-crm-auth-server'`, `aud: 'arsp-crm-api'`, 7-day expiry).
  - Persists SHA-256 `token_hash` in PostgreSQL `sessions` table and enforces max 5 concurrent sessions.
- **Frontend Auth (`frontend/src/context/AuthContext.tsx`, `services/authApi.ts`, `pages/auth/LoginPage.tsx`)**:
  - `LoginPage.tsx` calls `useAuth().login(email, password)`, which stores `token` and `user` in `localStorage` and navigates to `/app/dashboard`.

---

## 3. SMTP, IMAP & Nodemailer Status
- **Nodemailer (`backend/src/providers/email/SmtpEmailProvider.ts`)**:
  - Implemented using `nodemailer.createTransport({ host, port, secure, auth: { user, pass } })`.
  - Wrapped by `EmailService` (`backend/src/providers/email/EmailService.ts`).
  - **Current Configuration Status**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL` are **not configured** (commented out in `backend/.env`), so `EmailService` currently initializes `MissingEmailProvider` (`NOT_CONFIGURED`).
  - **Optimization Needed**: Add Nodemailer pooling (`pool: true`) and explicit socket/connection timeouts to `SmtpEmailProvider.ts` so OTP delivery cannot hang Express workers.
- **IMAP (`backend/src/email/inboundEmailService.ts`)**:
  - Separate inbound mailbox sync service using `imap_host`, `imap_port`, `imap_username`, `imap_use_tls`.
  - **Preservation**: Completely untouched; OTP delivery uses SMTP/Nodemailer only.

---

## 4. PostgreSQL Structure & Existing OTP Status
- **Existing Auth Tables**: `users`, `organizations`, `tenants`, `roles`, `permissions`, `role_permissions`, `sessions`, `password_resets`, `platform_audit_logs`, `platform_security_events`.
- **Existing OTP Tables**: **None**. No `email_otp_challenges` or `otp` table exists.

---

## 5. Security Gaps & Missing Functionality
1. `POST /api/v1/auth/login` immediately issues a full JWT and inserts an active `sessions` row after password verification without a second factor.
2. No `email_otp_challenges` PostgreSQL table exists to store hashed 6-digit OTPs, expiration, attempt counters, or resend cooldowns.
3. No `/api/v1/auth/otp/verify` or `/api/v1/auth/otp/resend` endpoints exist.
4. `LoginPage.tsx` has no 6-digit OTP verification step, countdown timer, or resend UI.

---

## 6. Files Requiring Modification / Creation
- **New Migration**: `database/migrations/006_email_otp_challenges.sql` (reversible up/down).
- **New Backend Module**: `backend/src/auth/emailOtpService.ts` (cryptographic 6-digit OTP generation, HMAC-SHA256 hashing, atomic PostgreSQL verification, resend cooldown, DB-backed rate limiting, branded email template).
- **Modified Backend Files**:
  - `backend/src/providers/email/SmtpEmailProvider.ts` (pooling & timeouts).
  - `backend/src/auth/authService.ts` (`login` initiates OTP challenge; `verifyLoginOtp` & `resendLoginOtp` issue session only after OTP verification; `oauthLogin` supports 2FA policy).
  - `backend/src/auth/authRoutes.ts` (add `POST /otp/verify` and `POST /otp/resend`).
- **Modified Frontend Files**:
  - `frontend/src/services/authApi.ts` (handle `requiresOtp`, `verifyLoginOtp`, `resendLoginOtp`).
  - `frontend/src/context/AuthContext.tsx` (propagate `requiresOtp` challenge without setting `currentUser` until OTP verified).
  - `frontend/src/pages/auth/LoginPage.tsx` (6-digit OTP verification UI with auto-advance, paste, backspace, 5-min expiry, 60s resend cooldown, and error handling).

---

## 7. Compatibility Risks & Testing Strategy
- **Risk**: Existing login callers expecting immediate `{ token, user }` from `/api/v1/auth/login` will now receive `{ success: true, requiresOtp: true, challengeId, ... }` until OTP is verified. This is intentional and required to enforce 2FA.
- **Risk**: Without `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM_EMAIL` configured in `backend/.env`, live SMTP delivery will return `EMAIL_DELIVERY_FAILED` (`503`) and refuse to grant a session (fail-closed).
- **Testing Strategy**: Execute automated tests covering all 30 security, functional, concurrency, DB, and SMTP failure scenarios against the live PostgreSQL database and backend server.
