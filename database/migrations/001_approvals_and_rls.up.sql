-- Migration 001: Persistent Approvals, Audit History, and Tenant RLS

CREATE TABLE IF NOT EXISTS approvals (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    type VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    requester_id VARCHAR(64) NOT NULL,
    requester_name VARCHAR(255) NOT NULL,
    requester_role VARCHAR(64) NOT NULL,
    assigned_approver_role VARCHAR(64) NOT NULL,
    assigned_approver_id VARCHAR(64),
    entity_type VARCHAR(64) DEFAULT 'deal',
    deal_or_entity_id VARCHAR(64),
    amount_or_value NUMERIC(15, 2),
    discount_pct NUMERIC(5, 2),
    sla_hours INT NOT NULL DEFAULT 24,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deadline_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Escalated', 'Cancelled')),
    reviewed_by_id VARCHAR(64),
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMPTZ,
    reviewer_notes TEXT,
    execution_payload JSONB,
    executed_at TIMESTAMPTZ,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS approval_audit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    approval_id VARCHAR(64) NOT NULL REFERENCES approvals(id) ON DELETE CASCADE,
    tenant_id VARCHAR(64) NOT NULL,
    action VARCHAR(32) NOT NULL,
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    actor_role VARCHAR(64) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_approvals_tenant_status ON approvals(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_approvals_requester ON approvals(tenant_id, requester_id);
CREATE INDEX IF NOT EXISTS idx_approvals_entity ON approvals(tenant_id, deal_or_entity_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_approval ON approval_audit_history(approval_id, created_at);

-- Prevent duplicate pending approvals for the same entity + type within a tenant
CREATE UNIQUE INDEX IF NOT EXISTS uq_approvals_pending_entity_type
    ON approvals(tenant_id, type, deal_or_entity_id)
    WHERE status IN ('Pending', 'Escalated') AND deal_or_entity_id IS NOT NULL;

ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_approvals ON approvals;
CREATE POLICY tenant_isolation_approvals ON approvals FOR ALL USING (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
) WITH CHECK (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
);

ALTER TABLE approval_audit_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_audit_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_approval_audit_history ON approval_audit_history;
CREATE POLICY tenant_isolation_approval_audit_history ON approval_audit_history FOR ALL USING (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
) WITH CHECK (
    current_setting('app.current_tenant_id', true) IS NULL
    OR current_setting('app.current_tenant_id', true) = ''
    OR tenant_id = current_setting('app.current_tenant_id', true)
);
