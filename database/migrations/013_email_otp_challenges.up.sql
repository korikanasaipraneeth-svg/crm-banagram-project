-- Migration 006: Enterprise Email OTP Two-Factor Authentication (2FA) Challenges
-- Reversible UP migration

CREATE TABLE IF NOT EXISTS email_otp_challenges (
    id VARCHAR(128) PRIMARY KEY,
    user_id VARCHAR(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id VARCHAR(128) NOT NULL,
    email VARCHAR(255) NOT NULL,
    purpose VARCHAR(40) NOT NULL DEFAULT 'LOGIN_2FA'
        CHECK (purpose IN ('LOGIN_2FA', 'OAUTH_2FA')),
    otp_hash VARCHAR(128) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'CONSUMED', 'LOCKED', 'EXPIRED', 'SUPERSEDED', 'DELIVERY_FAILED')),
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 10),
    max_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_attempts > 0),
    resend_count INTEGER NOT NULL DEFAULT 0 CHECK (resend_count >= 0),
    last_sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    ip_address VARCHAR(64),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Enforce at most one active PENDING challenge per user + purpose
CREATE UNIQUE INDEX IF NOT EXISTS uq_email_otp_active_user_purpose
    ON email_otp_challenges (user_id, purpose)
    WHERE status = 'PENDING';

-- Fast lookup, rate-limit windowing, and expired challenge cleanup
CREATE INDEX IF NOT EXISTS idx_email_otp_user_created
    ON email_otp_challenges (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_otp_email_created
    ON email_otp_challenges (LOWER(email), created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_otp_expires_at
    ON email_otp_challenges (expires_at)
    WHERE status = 'PENDING';
