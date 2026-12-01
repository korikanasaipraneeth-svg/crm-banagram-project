-- Migration 005: Configurable Pipeline Stages, Lost Reasons, Deal Metadata, Lead Conversion & Merge History

CREATE TABLE IF NOT EXISTS pipeline_stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(64) NOT NULL,
    sort_order INT NOT NULL DEFAULT 1,
    default_probability INT NOT NULL DEFAULT 50 CHECK (default_probability >= 0 AND default_probability <= 100),
    is_won BOOLEAN NOT NULL DEFAULT false,
    is_lost BOOLEAN NOT NULL DEFAULT false,
    color VARCHAR(32) DEFAULT '#2563EB',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS lost_reasons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    reason VARCHAR(128) NOT NULL,
    category VARCHAR(64) DEFAULT 'General',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, reason)
);

CREATE TABLE IF NOT EXISTS deal_pipeline_metadata (
    deal_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    probability_override INT CHECK (probability_override >= 0 AND probability_override <= 100),
    priority VARCHAR(16) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    sales_team VARCHAR(128),
    lost_reason_id UUID REFERENCES lost_reasons(id) ON DELETE SET NULL,
    lost_reason_text TEXT,
    version INT NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_conversion_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(64) NOT NULL,
    contact_id VARCHAR(64),
    deal_id VARCHAR(64),
    converted_by_id VARCHAR(64) NOT NULL,
    converted_by_name VARCHAR(255) NOT NULL,
    preserved_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
    converted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, lead_id)
);

CREATE TABLE IF NOT EXISTS lead_merge_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    primary_lead_id VARCHAR(64) NOT NULL,
    merged_lead_ids JSONB NOT NULL,
    merged_by_id VARCHAR(64) NOT NULL,
    merged_by_name VARCHAR(255) NOT NULL,
    snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    merged_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pipeline_stages_tenant ON pipeline_stages(tenant_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_deal_pipeline_meta_tenant ON deal_pipeline_metadata(tenant_id);
CREATE INDEX IF NOT EXISTS idx_lead_conv_history_tenant ON lead_conversion_history(tenant_id, lead_id);

-- Tenant RLS
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['pipeline_stages', 'lost_reasons', 'deal_pipeline_metadata', 'lead_conversion_history', 'lead_merge_history']
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY tenant_isolation_%I ON %I FOR ALL USING (
                current_setting(''app.current_tenant_id'', true) IS NULL
                OR current_setting(''app.current_tenant_id'', true) = ''''
                OR tenant_id = current_setting(''app.current_tenant_id'', true)
            ) WITH CHECK (
                current_setting(''app.current_tenant_id'', true) IS NULL
                OR current_setting(''app.current_tenant_id'', true) = ''''
                OR tenant_id = current_setting(''app.current_tenant_id'', true)
            )',
            tbl, tbl
        );
    END LOOP;
END $$;
