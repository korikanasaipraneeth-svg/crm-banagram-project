-- Migration 028: WhatsApp Messaging & Email Marketing Campaigns with PostgreSQL FORCE RLS

CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  customer_id VARCHAR(128),
  contact_name VARCHAR(255) NOT NULL,
  phone_number VARCHAR(64) NOT NULL,
  direction VARCHAR(16) NOT NULL DEFAULT 'OUTBOUND',
  template_name VARCHAR(128),
  body TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'SENT',
  sent_by VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS email_campaigns (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  name VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  segment VARCHAR(64) NOT NULL DEFAULT 'ALL_LEADS',
  body TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
  recipients_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  opened_count INTEGER NOT NULL DEFAULT 0,
  created_by VARCHAR(255),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_wa_messages_tenant ON whatsapp_messages (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_campaigns_tenant ON email_campaigns (tenant_id, created_at DESC);

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['whatsapp_messages', 'email_campaigns'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (tenant_id = current_setting(''app.current_tenant_id'', true)) WITH CHECK (tenant_id = current_setting(''app.current_tenant_id'', true))',
      tbl, tbl
    );
  END LOOP;
END $$;
