# TENANTHRX CRM — Authentication Security Audit

- **Password Security**: `scryptSync` + `timingSafeEqual` (`backend/src/auth/crypto.ts`).
- **Email 2FA OTP**: `backend/src/auth/emailOtpService.ts` + `email_otp_challenges` table:
  - `crypto.randomInt(100000, 1000000)` 6-digit OTP
  - HMAC-SHA256 hash stored (`otp_hash`), never plaintext
  - 5-minute expiration, max 5 attempts (`LOCKED`), 60-second resend cooldown, previous challenge `SUPERSEDED`
  - Atomic `SELECT ... FOR UPDATE` inside `withTransaction`
  - Zero JWT or `sessions` row issued before OTP verification
- **SMTP**: Gmail SMTP (`smtp.gmail.com:587`) verified `HEALTHY` via `EmailService.verifyConnection()`.
