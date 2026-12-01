-- Migration 010: Saved Reports with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS saved_reports (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    dataset VARCHAR(32) NOT NULL DEFAULT 'deals' CHECK (dataset IN ('deals', 'leads')),
    group_by VARCHAR(64) NOT NULL,
    filters JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_shared BOOLEAN NOT NULL DEFAULT false,
    shared_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
    owner_id VARCHAR(64) NOT NULL,
    owner_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_saved_reports_tenant ON saved_reports(tenant_id, owner_id);

ALTER TABLE saved_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_reports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_saved_reports ON saved_reports;
CREATE POLICY tenant_isolation_saved_reports ON saved_reports
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
