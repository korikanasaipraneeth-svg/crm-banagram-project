-- Migration 004: Centralized Activities, Activity Types, and Activity Plans with Tenant RLS

CREATE TABLE IF NOT EXISTS activity_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(64) NOT NULL,
    category VARCHAR(32) NOT NULL CHECK (category IN ('call', 'email', 'meeting', 'demo', 'follow_up', 'task', 'reminder', 'custom')),
    default_delay_days INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS activity_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    entity_type VARCHAR(32) NOT NULL DEFAULT 'lead',
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by_id VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activity_plan_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES activity_plans(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64) NOT NULL,
    step_order INT NOT NULL,
    activity_type VARCHAR(32) NOT NULL CHECK (activity_type IN ('call', 'email', 'meeting', 'demo', 'follow_up', 'task', 'reminder', 'custom')),
    summary VARCHAR(255) NOT NULL,
    delay_days INT NOT NULL DEFAULT 1,
    notes TEXT,
    UNIQUE (plan_id, step_order)
);

CREATE TABLE IF NOT EXISTS crm_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation')),
    entity_id VARCHAR(64) NOT NULL,
    activity_type VARCHAR(32) NOT NULL CHECK (activity_type IN ('call', 'email', 'meeting', 'demo', 'follow_up', 'task', 'reminder', 'custom')),
    summary VARCHAR(255) NOT NULL,
    notes TEXT,
    due_date TIMESTAMPTZ NOT NULL,
    priority VARCHAR(16) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    status VARCHAR(24) NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
    assigned_to_id VARCHAR(64) NOT NULL,
    assigned_to_name VARCHAR(255) NOT NULL,
    created_by_id VARCHAR(64) NOT NULL,
    plan_id UUID REFERENCES activity_plans(id) ON DELETE SET NULL,
    plan_step_order INT,
    auto_trigger_next BOOLEAN NOT NULL DEFAULT false,
    completion_notes TEXT,
    completed_at TIMESTAMPTZ,
    completed_by_id VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_crm_activities_entity ON crm_activities(tenant_id, entity_type, entity_id, due_date);
CREATE INDEX IF NOT EXISTS idx_crm_activities_assignee ON crm_activities(tenant_id, assigned_to_id, status, due_date);
CREATE INDEX IF NOT EXISTS idx_activity_plan_steps_plan ON activity_plan_steps(plan_id, step_order);

-- Tenant RLS
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['activity_types', 'activity_plans', 'activity_plan_steps', 'crm_activities']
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
