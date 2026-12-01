-- Migration 008: Sales Teams, Members, Assignment Rules, and Assignment History with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS lead_team_assignments (
    lead_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    team_id VARCHAR(64),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales_teams (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    team_lead_id VARCHAR(64),
    pipeline_stage_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    assignment_mode VARCHAR(32) NOT NULL DEFAULT 'round_robin' CHECK (assignment_mode IN ('manual', 'round_robin', 'workload')),
    round_robin_cursor INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales_team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    team_id VARCHAR(64) NOT NULL REFERENCES sales_teams(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    team_role VARCHAR(32) NOT NULL DEFAULT 'member' CHECK (team_role IN ('lead', 'senior_rep', 'member')),
    max_active_leads INT NOT NULL DEFAULT 25 CHECK (max_active_leads > 0),
    is_available BOOLEAN NOT NULL DEFAULT true,
    last_assigned_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (team_id, user_id)
);

CREATE TABLE IF NOT EXISTS lead_assignment_rules (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    priority INT NOT NULL DEFAULT 100,
    team_id VARCHAR(64) NOT NULL REFERENCES sales_teams(id) ON DELETE CASCADE,
    match_source VARCHAR(128),
    match_company_contains VARCHAR(255),
    match_min_score INT,
    assignment_mode VARCHAR(32) NOT NULL DEFAULT 'round_robin' CHECK (assignment_mode IN ('round_robin', 'workload')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lead_assignment_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    team_id VARCHAR(64),
    rule_id VARCHAR(64),
    previous_owner_id VARCHAR(64),
    new_owner_id VARCHAR(64) NOT NULL,
    new_owner_name VARCHAR(255) NOT NULL,
    assignment_method VARCHAR(32) NOT NULL CHECK (assignment_method IN ('round_robin', 'workload', 'manual', 'rule_auto')),
    assigned_by VARCHAR(64) NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sales_teams_tenant ON sales_teams(tenant_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON sales_team_members(tenant_id, team_id);
CREATE INDEX IF NOT EXISTS idx_assignment_rules_tenant ON lead_assignment_rules(tenant_id, priority);
CREATE INDEX IF NOT EXISTS idx_assignment_history_lead ON lead_assignment_history(tenant_id, lead_id);

-- Tenant Isolation RLS & FORCE RLS
ALTER TABLE sales_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_teams FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_sales_teams ON sales_teams;
CREATE POLICY tenant_isolation_sales_teams ON sales_teams
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE sales_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_team_members FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_sales_team_members ON sales_team_members;
CREATE POLICY tenant_isolation_sales_team_members ON sales_team_members
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE lead_assignment_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_assignment_rules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_lead_assignment_rules ON lead_assignment_rules;
CREATE POLICY tenant_isolation_lead_assignment_rules ON lead_assignment_rules
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE lead_assignment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_assignment_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_lead_assignment_history ON lead_assignment_history;
CREATE POLICY tenant_isolation_lead_assignment_history ON lead_assignment_history
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE lead_team_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_team_assignments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_lead_team_assignments ON lead_team_assignments;
CREATE POLICY tenant_isolation_lead_team_assignments ON lead_team_assignments
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
