-- Migration 031: Add phone column to users for mobile-number login and WhatsApp linking

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(64);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone);
