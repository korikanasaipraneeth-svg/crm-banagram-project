-- Migration 003: Record Chatter System (Messages, Followers, Attachments) with Tenant RLS

CREATE TABLE IF NOT EXISTS chatter_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation')),
    entity_id VARCHAR(64) NOT NULL,
    author_id VARCHAR(64) NOT NULL,
    author_name VARCHAR(255) NOT NULL,
    author_role VARCHAR(64) NOT NULL,
    message_type VARCHAR(32) NOT NULL DEFAULT 'note' CHECK (message_type IN ('note', 'email', 'comment', 'system', 'activity_log')),
    visibility VARCHAR(32) NOT NULL DEFAULT 'internal' CHECK (visibility IN ('internal', 'public')),
    body TEXT NOT NULL,
    mentions JSONB NOT NULL DEFAULT '[]'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    edit_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS record_followers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation')),
    entity_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    subscribed_events JSONB NOT NULL DEFAULT '["all"]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, entity_type, entity_id, user_id)
);

CREATE TABLE IF NOT EXISTS chatter_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    message_id UUID REFERENCES chatter_messages(id) ON DELETE CASCADE,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation')),
    entity_id VARCHAR(64) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(128) NOT NULL,
    size_bytes INT NOT NULL CHECK (size_bytes >= 0 AND size_bytes <= 10485760),
    storage_key VARCHAR(512) NOT NULL,
    uploaded_by VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chatter_messages_entity ON chatter_messages(tenant_id, entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_record_followers_entity ON record_followers(tenant_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_chatter_attachments_msg ON chatter_attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_chatter_attachments_entity ON chatter_attachments(tenant_id, entity_type, entity_id);

-- Tenant RLS
ALTER TABLE chatter_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatter_messages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_chatter_messages ON chatter_messages;
CREATE POLICY tenant_isolation_chatter_messages ON chatter_messages FOR ALL USING (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
) WITH CHECK (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
);

ALTER TABLE record_followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE record_followers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_record_followers ON record_followers;
CREATE POLICY tenant_isolation_record_followers ON record_followers FOR ALL USING (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
) WITH CHECK (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
);

ALTER TABLE chatter_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatter_attachments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_chatter_attachments ON chatter_attachments;
CREATE POLICY tenant_isolation_chatter_attachments ON chatter_attachments FOR ALL USING (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
) WITH CHECK (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
);
