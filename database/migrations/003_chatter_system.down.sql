-- Rollback Migration 003
DROP POLICY IF EXISTS tenant_isolation_chatter_attachments ON chatter_attachments;
DROP POLICY IF EXISTS tenant_isolation_record_followers ON record_followers;
DROP POLICY IF EXISTS tenant_isolation_chatter_messages ON chatter_messages;
DROP TABLE IF EXISTS chatter_attachments;
DROP TABLE IF EXISTS record_followers;
DROP TABLE IF EXISTS chatter_messages;
