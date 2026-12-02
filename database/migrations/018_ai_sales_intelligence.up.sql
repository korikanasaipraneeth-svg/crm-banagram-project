-- Migration 018: AI Sales Intelligence, Deal Risk, Win Probability, Forecast Explanations & Sales NBA

CREATE TABLE IF NOT EXISTS sales_ai_insights (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    insight_type VARCHAR(32) NOT NULL CHECK (insight_type IN (
        'DEAL_RISK', 'WIN_PROBABILITY', 'PIPELINE_SUMMARY', 'FORECAST_EXPLANATION', 'PERFORMANCE_INSIGHT'
    )),
    scope_type VARCHAR(24) NOT NULL CHECK (scope_type IN ('deal', 'pipeline', 'forecast', 'salesperson', 'team')),
    scope_id VARCHAR(64) NOT NULL,
    is_advisory BOOLEAN NOT NULL DEFAULT true,
    deterministic_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    confidence NUMERIC(4,2),
    provider VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    provider_status VARCHAR(32) NOT NULL,
    feedback_rating VARCHAR(24) CHECK (feedback_rating IN ('HELPFUL', 'NOT_HELPFUL', 'INCORRECT', 'MISSING_CONTEXT')),
    feedback_notes TEXT,
    feedback_by VARCHAR(64),
    feedback_at TIMESTAMPTZ,
    generated_by VARCHAR(64) NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sales_ai_insights_lookup ON sales_ai_insights(tenant_id, insight_type, scope_type, scope_id, generated_at DESC);

ALTER TABLE sales_ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_ai_insights FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_sales_ai_insights ON sales_ai_insights;
CREATE POLICY tenant_isolation_sales_ai_insights ON sales_ai_insights
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 2. Sales Next-Best Actions
CREATE TABLE IF NOT EXISTS sales_next_best_actions (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    deal_id VARCHAR(64),
    scope_type VARCHAR(24) NOT NULL DEFAULT 'deal',
    scope_id VARCHAR(64) NOT NULL,
    action_type VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    priority VARCHAR(16) NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    confidence NUMERIC(4,2),
    suggested_due_date TIMESTAMPTZ,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'DISMISSED')),
    dedupe_key VARCHAR(160) NOT NULL,
    linked_activity_id VARCHAR(64),
    acted_by VARCHAR(64),
    acted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sales_nba_scope ON sales_next_best_actions(tenant_id, scope_type, scope_id, status);

ALTER TABLE sales_next_best_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_next_best_actions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_sales_next_best_actions ON sales_next_best_actions;
CREATE POLICY tenant_isolation_sales_next_best_actions ON sales_next_best_actions
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 3. Sales AI Execution History
CREATE TABLE IF NOT EXISTS sales_ai_execution_history (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    insight_type VARCHAR(32) NOT NULL,
    scope_type VARCHAR(24) NOT NULL,
    scope_id VARCHAR(64) NOT NULL,
    provider VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL CHECK (status IN ('SUCCESS', 'UNAVAILABLE', 'FAILED', 'RATE_LIMITED')),
    source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    tokens_used INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    error_category VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sales_ai_exec_tenant ON sales_ai_execution_history(tenant_id, created_at DESC);

ALTER TABLE sales_ai_execution_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_ai_execution_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_sales_ai_execution_history ON sales_ai_execution_history;
CREATE POLICY tenant_isolation_sales_ai_execution_history ON sales_ai_execution_history
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
