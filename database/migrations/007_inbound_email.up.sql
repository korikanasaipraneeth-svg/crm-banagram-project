-- Migration 007: Inbound Email Accounts, Threaded Messages, and Ingestion Failures with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS inbound_email_accounts (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    email_address VARCHAR(255) NOT NULL,
    provider VARCHAR(32) NOT NULL DEFAULT 'webhook' CHECK (provider IN ('webhook', 'imap_relay', 'sendgrid', 'mailgun', 'postmark')),
    webhook_secret VARCHAR(255) NOT NULL,
    imap_host VARCHAR(255),
    imap_port INT,
    imap_username VARCHAR(255),
    imap_use_tls BOOLEAN NOT NULL DEFAULT true,
    auto_create_lead BOOLEAN NOT NULL DEFAULT true,
    default_lead_source VARCHAR(64) NOT NULL DEFAULT 'Inbound Email',
    default_team_id VARCHAR(64),
    is_active BOOLEAN NOT NULL DEFAULT true,
    last_synced_at TIMESTAMPTZ,
    created_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inbound_emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    account_id VARCHAR(64) REFERENCES inbound_email_accounts(id) ON DELETE SET NULL,
    provider_message_id VARCHAR(512) NOT NULL,
    in_reply_to VARCHAR(512),
    references_headers JSONB NOT NULL DEFAULT '[]'::jsonb,
    thread_id VARCHAR(512),
    from_email VARCHAR(255) NOT NULL,
    from_name VARCHAR(255),
    to_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
    cc_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
    subject VARCHAR(1000) NOT NULL DEFAULT '(No Subject)',
    body_text TEXT NOT NULL DEFAULT '',
    body_html TEXT,
    entity_type VARCHAR(32),
    entity_id VARCHAR(64),
    chatter_message_id UUID,
    attachment_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'PROCESSED' CHECK (status IN ('PROCESSED', 'DUPLICATE', 'FAILED')),
    received_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, provider_message_id)
);

CREATE TABLE IF NOT EXISTS inbound_email_failures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    account_id VARCHAR(64),
    provider_message_id VARCHAR(512),
    from_email VARCHAR(255),
    subject VARCHAR(1000),
    raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT NOT NULL,
    retry_count INT NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN ('PENDING_REVIEW', 'RETRYING', 'RESOLVED', 'IGNORED')),
    last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_inbound_emails_tenant_entity ON inbound_emails(tenant_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_inbound_emails_tenant_thread ON inbound_emails(tenant_id, thread_id);
CREATE INDEX IF NOT EXISTS idx_inbound_emails_tenant_msgid ON inbound_emails(tenant_id, provider_message_id);
CREATE INDEX IF NOT EXISTS idx_inbound_failures_tenant_status ON inbound_email_failures(tenant_id, status);

-- Tenant Isolation RLS & FORCE RLS
ALTER TABLE inbound_email_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound_email_accounts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_inbound_email_accounts ON inbound_email_accounts;
CREATE POLICY tenant_isolation_inbound_email_accounts ON inbound_email_accounts
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE inbound_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound_emails FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_inbound_emails ON inbound_emails;
CREATE POLICY tenant_isolation_inbound_emails ON inbound_emails
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE inbound_email_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound_email_failures FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_inbound_email_failures ON inbound_email_failures;
CREATE POLICY tenant_isolation_inbound_email_failures ON inbound_email_failures
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- Controlled webhook account lookup without bypassing RLS on normal queries
CREATE OR REPLACE FUNCTION get_inbound_account_for_webhook(p_account_id VARCHAR)
RETURNS TABLE (
    id VARCHAR,
    tenant_id VARCHAR,
    email_address VARCHAR,
    provider VARCHAR,
    webhook_secret VARCHAR,
    auto_create_lead BOOLEAN,
    default_lead_source VARCHAR,
    default_team_id VARCHAR,
    is_active BOOLEAN
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT id, tenant_id, email_address, provider, webhook_secret,
           auto_create_lead, default_lead_source, default_team_id, is_active
    FROM inbound_email_accounts
    WHERE id = p_account_id
    LIMIT 1;
$$;
