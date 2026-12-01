# ARSP CRM — Email OTP 2FA Database Migration Report

**Date:** 2026-12-01  
**Database:** PostgreSQL (`arsp_crm` on `localhost:5432`)  
**Migration:** `010_email_otp_challenges`  
**Status:** Applied & Verified

## 1. Migration Files
- **UP**: `database/migrations/010_email_otp_challenges.up.sql`
- **DOWN**: `database/migrations/010_email_otp_challenges.down.sql`

## 2. Schema Summary (`email_otp_challenges`)
- `id VARCHAR(128) PRIMARY KEY`
- `user_id VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `organization_id VARCHAR(128) NOT NULL`
- `email VARCHAR(255) NOT NULL`
- `purpose VARCHAR(40) NOT NULL DEFAULT 'LOGIN_2FA'` (`CHECK (purpose IN ('LOGIN_2FA', 'OAUTH_2FA'))`)
- `otp_hash VARCHAR(128) NOT NULL`
- `status VARCHAR(24) NOT NULL DEFAULT 'PENDING'` (`CHECK (status IN ('PENDING', 'CONSUMED', 'LOCKED', 'EXPIRED', 'SUPERSEDED', 'DELIVERY_FAILED'))`)
- `attempts INTEGER NOT NULL DEFAULT 0` (`CHECK (attempts >= 0 AND attempts <= 10)`)
- `max_attempts INTEGER NOT NULL DEFAULT 5`
- `resend_count INTEGER NOT NULL DEFAULT 0`
- `last_sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`
- `expires_at TIMESTAMPTZ NOT NULL`
- `consumed_at TIMESTAMPTZ`
- `ip_address VARCHAR(64)`, `user_agent TEXT`, `created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`

## 3. Indexes & Constraints
- `uq_email_otp_active_user_purpose`: Partial unique index on `(user_id, purpose) WHERE status = 'PENDING'` (prevents duplicate active challenges).
- `idx_email_otp_user_created`: `(user_id, created_at DESC)`.
- `idx_email_otp_email_created`: `(LOWER(email), created_at DESC)` (DB-backed rate-limit queries).
- `idx_email_otp_expires_at`: `(expires_at) WHERE status = 'PENDING'`.

## 4. Integrity
- No existing tables were dropped or modified.
- All existing `users`, `sessions`, and `schema_migrations` records were preserved.
