DROP INDEX IF EXISTS idx_users_customer_id;
ALTER TABLE users DROP COLUMN IF EXISTS customer_id;
