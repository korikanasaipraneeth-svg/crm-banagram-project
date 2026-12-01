-- Rollback 007: Inbound Email Tables
DROP FUNCTION IF EXISTS get_inbound_account_for_webhook(VARCHAR);
DROP TABLE IF EXISTS inbound_email_failures;
DROP TABLE IF EXISTS inbound_emails;
DROP TABLE IF EXISTS inbound_email_accounts;
