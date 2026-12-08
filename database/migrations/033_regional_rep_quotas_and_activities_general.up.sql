-- Migration 033: Persist Regional Representative Quotas, Allow General Calendar Activities, & Document Metadata Columns

-- 1. Regional Representative Quotas & Workload Profiles
CREATE TABLE IF NOT EXISTS regional_rep_quotas (
    id VARCHAR(128) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    organization_id VARCHAR(64) NOT NULL,
    region VARCHAR(128) NOT NULL DEFAULT 'North America',
    rep_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(128) NOT NULL,
    team_name VARCHAR(255) NOT NULL,
    branch_name VARCHAR(255) NOT NULL,
    deals_closed INTEGER NOT NULL DEFAULT 0 CHECK (deals_closed >= 0),
    quota_attainment INTEGER NOT NULL DEFAULT 0 CHECK (quota_attainment >= 0 AND quota_attainment <= 300),
    workload INTEGER NOT NULL DEFAULT 0 CHECK (workload >= 0 AND workload <= 100),
    status VARCHAR(32) NOT NULL DEFAULT 'Active',
    updated_by VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, region, rep_id)
);

CREATE INDEX IF NOT EXISTS idx_regional_rep_quotas_scope
    ON regional_rep_quotas (tenant_id, region, rep_id);

ALTER TABLE regional_rep_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE regional_rep_quotas FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_regional_rep_quotas ON regional_rep_quotas;
CREATE POLICY tenant_isolation_regional_rep_quotas ON regional_rep_quotas
    USING (
        COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')) IS NOT NULL
        AND tenant_id = COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), ''))
    )
    WITH CHECK (
        COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')) IS NOT NULL
        AND tenant_id = COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), ''))
    );

-- 2. Allow standalone Calendar ('general') events in crm_activities & chatter_messages
ALTER TABLE crm_activities
    DROP CONSTRAINT IF EXISTS crm_activities_entity_type_check;
ALTER TABLE crm_activities
    ADD CONSTRAINT crm_activities_entity_type_check
    CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation', 'general'));

ALTER TABLE chatter_messages
    DROP CONSTRAINT IF EXISTS chatter_messages_entity_type_check;
ALTER TABLE chatter_messages
    ADD CONSTRAINT chatter_messages_entity_type_check
    CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation', 'general'));

-- 3. Ensure document persistence & user avatar columns exist on legacy schemas
ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_data TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS customer_id VARCHAR(64);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS available_quantity INTEGER NOT NULL DEFAULT 100;
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku VARCHAR(64);
ALTER TABLE products ADD COLUMN IF NOT EXISTS code VARCHAR(64);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64);
