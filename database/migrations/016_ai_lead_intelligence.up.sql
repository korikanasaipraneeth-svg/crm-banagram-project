-- Migration 016: AI Lead Intelligence, Next-Best-Actions, Execution History & Feedback

CREATE TABLE IF NOT EXISTS ai_lead_insights (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    feature_type VARCHAR(32) NOT NULL CHECK (feature_type IN ('SUMMARY', 'QUALIFICATION', 'ENGAGEMENT')),
    is_advisory BOOLEAN NOT NULL DEFAULT true,
    provider VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    provider_status VARCHAR(32) NOT NULL,
    content JSONB NOT NULL,
    source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    confidence NUMERIC(4,2),
    generated_by VARCHAR(64) NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_lead_insights_lookup ON ai_lead_insights(tenant_id, lead_id, feature_type, generated_at DESC);

ALTER TABLE ai_lead_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_lead_insights FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_ai_lead_insights ON ai_lead_insights;
CREATE POLICY tenant_isolation_ai_lead_insights ON ai_lead_insights
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 2. Next-Best-Action Recommendations
CREATE TABLE IF NOT EXISTS ai_next_best_actions (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    action_type VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    priority VARCHAR(16) NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    suggested_due_date TIMESTAMPTZ,
    confidence NUMERIC(4,2),
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'DISMISSED', 'COMPLETED')),
    dedupe_key VARCHAR(128) NOT NULL,
    linked_activity_id VARCHAR(64),
    acted_by VARCHAR(64),
    acted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_nba_lead ON ai_next_best_actions(tenant_id, lead_id, status, created_at DESC);

ALTER TABLE ai_next_best_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_next_best_actions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_ai_next_best_actions ON ai_next_best_actions;
CREATE POLICY tenant_isolation_ai_next_best_actions ON ai_next_best_actions
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 3. AI Execution History (without storing raw sensitive prompts/conversations)
CREATE TABLE IF NOT EXISTS ai_execution_history (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    feature_type VARCHAR(32) NOT NULL,
    provider VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL CHECK (status IN ('SUCCESS', 'UNAVAILABLE', 'FAILED', 'RATE_LIMITED')),
    source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    tokens_used INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    error_category VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_exec_hist_lead ON ai_execution_history(tenant_id, lead_id, created_at DESC);

ALTER TABLE ai_execution_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_execution_history FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_ai_execution_history ON ai_execution_history;
CREATE POLICY tenant_isolation_ai_execution_history ON ai_execution_history
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 4. AI Feedback
CREATE TABLE IF NOT EXISTS ai_feedback (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    insight_id VARCHAR(64),
    execution_id VARCHAR(64),
    user_id VARCHAR(64) NOT NULL,
    rating VARCHAR(32) NOT NULL CHECK (rating IN ('HELPFUL', 'NOT_HELPFUL', 'INCORRECT', 'MISSING_CONTEXT')),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_feedback_lead ON ai_feedback(tenant_id, lead_id, created_at DESC);

ALTER TABLE ai_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_feedback FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_ai_feedback ON ai_feedback;
CREATE POLICY tenant_isolation_ai_feedback ON ai_feedback
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
