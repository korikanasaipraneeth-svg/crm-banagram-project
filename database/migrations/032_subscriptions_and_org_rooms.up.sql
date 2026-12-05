-- Migration 032: Subscriptions & Organization-Only Internal Chat Rooms with FORCE RLS

CREATE TABLE IF NOT EXISTS subscriptions (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  customer_id VARCHAR(128),
  customer_name VARCHAR(255) NOT NULL,
  plan_name VARCHAR(255) NOT NULL,
  billing_cycle VARCHAR(32) NOT NULL DEFAULT 'MONTHLY',
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  next_billing_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days')::date,
  created_by VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS org_chat_rooms (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  name VARCHAR(255) NOT NULL,
  room_type VARCHAR(32) NOT NULL DEFAULT 'CHANNEL',
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS org_chat_messages (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  room_id VARCHAR(128) NOT NULL REFERENCES org_chat_rooms(id) ON DELETE CASCADE,
  sender_id VARCHAR(128),
  sender_name VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON subscriptions (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_org_chat_rooms_tenant ON org_chat_rooms (tenant_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_org_chat_messages_room ON org_chat_messages (tenant_id, room_id, created_at ASC);

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['subscriptions', 'org_chat_rooms', 'org_chat_messages'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (NULLIF(current_setting(''app.current_tenant_id'', true), '''') IS NOT NULL AND tenant_id = current_setting(''app.current_tenant_id'', true)) WITH CHECK (NULLIF(current_setting(''app.current_tenant_id'', true), '''') IS NOT NULL AND tenant_id = current_setting(''app.current_tenant_id'', true))',
      tbl, tbl
    );
  END LOOP;
END $$;
