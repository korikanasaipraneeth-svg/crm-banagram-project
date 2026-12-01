-- Migration 011: Sales Targets & Forecasting with Tenant FORCE RLS

CREATE TABLE IF NOT EXISTS sales_targets (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    period_type VARCHAR(16) NOT NULL CHECK (period_type IN ('monthly', 'quarterly')),
    period_key VARCHAR(16) NOT NULL,
    scope_type VARCHAR(16) NOT NULL CHECK (scope_type IN ('tenant', 'team', 'user')),
    scope_id VARCHAR(64) NOT NULL,
    scope_name VARCHAR(255) NOT NULL,
    target_amount NUMERIC(15, 2) NOT NULL CHECK (target_amount >= 0),
    created_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, period_type, period_key, scope_type, scope_id)
);

CREATE INDEX IF NOT EXISTS idx_sales_targets_tenant_period ON sales_targets(tenant_id, period_type, period_key);

ALTER TABLE sales_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_targets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_sales_targets ON sales_targets;
CREATE POLICY tenant_isolation_sales_targets ON sales_targets
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
