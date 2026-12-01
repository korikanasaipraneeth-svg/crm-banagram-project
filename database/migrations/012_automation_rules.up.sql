-- Migration 012: Automation Rules, Executions, and Audit History with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS automation_rules (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    trigger_event VARCHAR(64) NOT NULL,
    conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
    actions JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    max_executions_per_hour INT NOT NULL DEFAULT 60 CHECK (max_executions_per_hour > 0),
    requires_human_approval BOOLEAN NOT NULL DEFAULT false,
    created_by VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS automation_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    rule_id VARCHAR(64) NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
    idempotency_key VARCHAR(255) NOT NULL,
    trigger_event VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32),
    entity_id VARCHAR(64),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL CHECK (status IN ('SUCCESS', 'FAILED', 'SKIPPED_LOOP', 'DRY_RUN', 'PENDING_APPROVAL')),
    actions_executed JSONB NOT NULL DEFAULT '[]'::jsonb,
    error_message TEXT,
    retry_count INT NOT NULL DEFAULT 0,
    correlation_depth INT NOT NULL DEFAULT 0,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS automation_audit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    rule_id VARCHAR(64) NOT NULL,
    action VARCHAR(32) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_auto_rules_tenant_trigger ON automation_rules(tenant_id, trigger_event, is_active);
CREATE INDEX IF NOT EXISTS idx_auto_exec_tenant_rule ON automation_executions(tenant_id, rule_id, executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_auto_audit_tenant ON automation_audit_history(tenant_id, rule_id, created_at DESC);

ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_rules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_automation_rules ON automation_rules;
CREATE POLICY tenant_isolation_automation_rules ON automation_rules
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE automation_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_executions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_automation_executions ON automation_executions;
CREATE POLICY tenant_isolation_automation_executions ON automation_executions
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE automation_audit_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_audit_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_automation_audit_history ON automation_audit_history;
CREATE POLICY tenant_isolation_automation_audit_history ON automation_audit_history
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
