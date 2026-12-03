-- Migration 019: Customer Success Data Foundation (Renewals & Deterministic Health/Retention Intelligence)

-- 1. Persistent Customer Renewals
CREATE TABLE IF NOT EXISTS customer_renewals (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    renewal_name VARCHAR(255) NOT NULL,
    renewal_type VARCHAR(32) NOT NULL DEFAULT 'SUBSCRIPTION' CHECK (
        renewal_type IN ('SUBSCRIPTION', 'CONTRACT', 'MAINTENANCE', 'SERVICE', 'OTHER')
    ),
    status VARCHAR(32) NOT NULL DEFAULT 'UPCOMING' CHECK (
        status IN ('UPCOMING', 'IN_REVIEW', 'RENEWED', 'AT_RISK', 'CHURNED', 'CANCELLED', 'ARCHIVED')
    ),
    start_date DATE,
    renewal_date DATE NOT NULL,
    contract_value NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (contract_value >= 0),
    currency VARCHAR(12) NOT NULL DEFAULT 'USD',
    owner_user_id VARCHAR(64),
    notes TEXT,
    created_by VARCHAR(64) NOT NULL,
    updated_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_customer_renewals_dates CHECK (start_date IS NULL OR renewal_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_customer_renewals_cust ON customer_renewals(tenant_id, customer_id, renewal_date ASC);
CREATE INDEX IF NOT EXISTS idx_customer_renewals_status ON customer_renewals(tenant_id, status, renewal_date ASC);

ALTER TABLE customer_renewals ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_renewals FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customer_renewals ON customer_renewals;
CREATE POLICY tenant_isolation_customer_renewals ON customer_renewals
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );

-- 2. Persistent Customer Intelligence Assessments (Deterministic Phase 5A)
CREATE TABLE IF NOT EXISTS customer_ai_insights (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    insight_type VARCHAR(32) NOT NULL CHECK (
        insight_type IN ('HEALTH_ASSESSMENT', 'RETENTION_RISK', 'SATISFACTION_SUMMARY', 'UPSELL_OPPORTUNITY')
    ),
    assessment_status VARCHAR(32) NOT NULL DEFAULT 'READY' CHECK (
        assessment_status IN ('READY', 'INSUFFICIENT_DATA')
    ),
    health_category VARCHAR(32) CHECK (
        health_category IN ('HEALTHY', 'NEEDS_ATTENTION', 'AT_RISK', 'INSUFFICIENT_DATA')
    ),
    health_score INTEGER CHECK (health_score IS NULL OR (health_score >= 0 AND health_score <= 100)),
    risk_category VARCHAR(32) CHECK (
        risk_category IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'INSUFFICIENT_DATA')
    ),
    confidence_level VARCHAR(32) NOT NULL DEFAULT 'LOW' CHECK (
        confidence_level IN ('HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT_DATA')
    ),
    data_sufficiency VARCHAR(32) NOT NULL DEFAULT 'INSUFFICIENT_DATA' CHECK (
        data_sufficiency IN ('SUFFICIENT', 'PARTIAL', 'INSUFFICIENT_DATA')
    ),
    evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    deterministic_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    generated_by VARCHAR(64) NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customer_ai_insights_lookup ON customer_ai_insights(tenant_id, customer_id, insight_type, generated_at DESC);

ALTER TABLE customer_ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_ai_insights FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customer_ai_insights ON customer_ai_insights;
CREATE POLICY tenant_isolation_customer_ai_insights ON customer_ai_insights
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );
