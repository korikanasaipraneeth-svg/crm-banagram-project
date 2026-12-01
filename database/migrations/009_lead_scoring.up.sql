-- Migration 009: Deterministic Lead Scoring Config, Rules, and Score History with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS lead_scoring_configs (
    tenant_id VARCHAR(64) PRIMARY KEY,
    high_threshold INT NOT NULL DEFAULT 70 CHECK (high_threshold > 0 AND high_threshold <= 100),
    medium_threshold INT NOT NULL DEFAULT 40 CHECK (medium_threshold >= 0 AND medium_threshold < 100),
    max_score INT NOT NULL DEFAULT 100 CHECK (max_score > 0),
    updated_by VARCHAR(64),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_scoring_rules (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(64) NOT NULL CHECK (category IN ('source', 'company', 'email_engagement', 'activity', 'qualification', 'chatter')),
    field_name VARCHAR(64) NOT NULL,
    operator VARCHAR(32) NOT NULL CHECK (operator IN ('equals', 'contains', 'gte', 'not_empty')),
    match_value VARCHAR(255) NOT NULL DEFAULT '',
    points INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_score_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    previous_score INT NOT NULL DEFAULT 0,
    new_score INT NOT NULL,
    priority VARCHAR(16) NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    calculation_mode VARCHAR(32) NOT NULL CHECK (calculation_mode IN ('auto_rules', 'manual_override')),
    breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    override_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_scoring_rules_tenant ON lead_scoring_rules(tenant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_score_history_lead ON lead_score_history(tenant_id, lead_id, created_at DESC);

-- Tenant Isolation RLS & FORCE RLS
ALTER TABLE lead_scoring_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_scoring_configs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_lead_scoring_configs ON lead_scoring_configs;
CREATE POLICY tenant_isolation_lead_scoring_configs ON lead_scoring_configs
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE lead_scoring_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_scoring_rules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_lead_scoring_rules ON lead_scoring_rules;
CREATE POLICY tenant_isolation_lead_scoring_rules ON lead_scoring_rules
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE lead_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_score_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_lead_score_history ON lead_score_history;
CREATE POLICY tenant_isolation_lead_score_history ON lead_score_history
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
