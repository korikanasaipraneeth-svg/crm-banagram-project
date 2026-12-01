-- Migration 006: Rollback Email OTP Two-Factor Authentication (2FA) Challenges

DROP INDEX IF EXISTS idx_email_otp_expires_at;
DROP INDEX IF EXISTS idx_email_otp_email_created;
DROP INDEX IF EXISTS idx_email_otp_user_created;
DROP INDEX IF EXISTS uq_email_otp_active_user_purpose;
DROP TABLE IF EXISTS email_otp_challenges;
