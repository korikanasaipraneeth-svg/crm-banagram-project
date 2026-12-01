# ARSP CRM — Email OTP Two-Factor Authentication (2FA) Test Report

**Date:** 2026-12-01  
**Test Suite:** `CRM/scripts/test_email_2fa_suite.mjs`  
**Execution Command:** `node --env-file=CRM/backend/.env CRM/scripts/test_email_2fa_suite.mjs`

## Automated Test Results (12/12 PASSED)

| # | Test Case | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | SMTP unconfigured fail-closed | `503 SMTP_NOT_CONFIGURED`, no session | `503 SMTP_NOT_CONFIGURED` | **PASS** |
| 2 | Login returns `requiresOtp=true` without JWT | `requiresOtp: true`, valid `challengeId`, no `token` | `challengeId=otp_b811f060...` | **PASS** |
| 3 | OTP never exposed in API response | 6-digit OTP absent from JSON response | Confirmed absent | **PASS** |
| 4 | OTP stored hashed only in PostgreSQL | 64-char hex HMAC-SHA256 | `hashLen=64` | **PASS** |
| 5 | Concurrent OTP verification (5 parallel) | Exactly 1 succeeds, 4 fail | `fulfilled=1, rejected=4` | **PASS** |
| 6 | Reused OTP rejected | `OTP_ALREADY_USED` | `OTP_ALREADY_USED` | **PASS** |
| 7 | 5 wrong attempts lock challenge & 6th blocked | `OTP_MAX_ATTEMPTS` on 5th & 6th | `5th=OTP_MAX_ATTEMPTS, 6th=OTP_MAX_ATTEMPTS` | **PASS** |
| 8 | Resend before 60s cooldown | `OTP_RESEND_COOLDOWN` | `OTP_RESEND_COOLDOWN` | **PASS** |
| 9 | Resend after cooldown supersedes old OTP | Old returns `OTP_SUPERSEDED`, new succeeds | `old=OTP_SUPERSEDED, newToken=true` | **PASS** |
| 10 | Expired OTP rejected | `OTP_EXPIRED` | `OTP_EXPIRED` | **PASS** |
| 11 | Manipulated `challengeId` rejected | `INVALID_CHALLENGE` | `INVALID_CHALLENGE` | **PASS** |
| 12 | Forgot password compatibility | Returns generic `200` instructions | `success: true` | **PASS** |

## Note on Live External SMTP Delivery
- External SMTP delivery was **not** tested against an external mail server because `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL` are not configured in `CRM/backend/.env`. Email delivery was verified via `EmailService.setProviderOverride` test capture transport, and unconfigured SMTP fail-closed behavior (`503 SMTP_NOT_CONFIGURED`) was verified.
