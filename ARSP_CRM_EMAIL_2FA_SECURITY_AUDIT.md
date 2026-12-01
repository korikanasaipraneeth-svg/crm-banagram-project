# ARSP CRM — Email OTP Two-Factor Authentication (2FA) Security Audit

**Date:** 2026-12-01  
**Status:** PASS (All security controls verified against PostgreSQL and AuthService)

| Security Control | Implementation | Verification Result |
| :--- | :--- | :--- |
| **OTP Length & Generation** | `crypto.randomInt(100000, 1000000)` (6 digits, no `Math.random()`) | **PASS** |
| **OTP Storage** | HMAC-SHA256 (`challengeId:userId:purpose:otp` keyed by `JWT_SECRET`), 64-char hex | **PASS** |
| **Constant-Time Verification** | `crypto.timingSafeEqual` | **PASS** |
| **OTP Expiration** | 5 minutes (`300s`), enforced in PostgreSQL (`expires_at <= CURRENT_TIMESTAMP`) | **PASS** |
| **Attempt Limit** | Max 5 attempts; 5th wrong attempt commits `status = 'LOCKED'` (`429`) | **PASS** |
| **Resend Cooldown** | 60 seconds (`last_sent_at`), enforces `429 OTP_RESEND_COOLDOWN` | **PASS** |
| **Previous OTP Invalidation** | `UPDATE ... SET status = 'SUPERSEDED'` on resend/re-issue | **PASS** |
| **Single-Use & Concurrency** | Atomic `SELECT ... FOR UPDATE` inside `withTransaction`; marks `CONSUMED` | **PASS** |
| **Session Creation Guard** | Zero `sessions` rows or JWT tokens issued before OTP verification | **PASS** |
| **API Response Redaction** | OTP never included in `/login` or `/otp/resend` JSON responses | **PASS** |
| **DB-Backed Rate Limiting** | Max 10 challenges per email per 15 minutes in `email_otp_challenges` | **PASS** |
| **Fail-Closed SMTP** | Delivery failure marks `DELIVERY_FAILED` and throws `503` without session | **PASS** |
