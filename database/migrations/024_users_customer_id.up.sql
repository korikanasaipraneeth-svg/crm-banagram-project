-- Migration 024: Add customer_id column to users for Customer / Client account linking
ALTER TABLE users ADD COLUMN IF NOT EXISTS customer_id VARCHAR(64);
CREATE INDEX IF NOT EXISTS idx_users_customer_id ON users(customer_id) WHERE customer_id IS NOT NULL;
