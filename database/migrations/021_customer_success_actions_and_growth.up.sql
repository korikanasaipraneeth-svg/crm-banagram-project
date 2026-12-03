-- Migration 021: Customer Retention Recommendations, Growth Opportunities & Action Audit

-- 1. Retention Recommendations
CREATE TABLE IF NOT EXISTS customer_retention_recommendations (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    category VARCHAR(48) NOT NULL CHECK (category IN (
        'CONTACT_CUSTOMER', 'RESOLVE_SUPPORT_ISSUE', 'FOLLOW_UP_OVERDUE',
        'ADDRESS_BILLING_ISSUE', 'REVIEW_RENEWAL', 'INVESTIGATE_DECLINING_ENGAGEMENT',
        'REVIEW_REPEATED_COMPLAINT', 'SCHEDULE_CUSTOMER_REVIEW', 'ESCALATE_CUSTOMER_RISK'
    )),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    reason TEXT NOT NULL,
    evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    priority VARCHAR(16) NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    recommended_due_date TIMESTAMPTZ,
    owner_user_id VARCHAR(64),
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN' CHECK (
        status IN ('OPEN', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED', 'EXPIRED', 'SUPERSEDED')
    ),
    dismiss_reason TEXT,
    dedupe_key VARCHAR(180) NOT NULL,
    linked_activity_id UUID,
    created_by VARCHAR(64) NOT NULL,
    updated_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cust_ret_rec_lookup ON customer_retention_recommendations(tenant_id, customer_id, status, created_at DESC);

ALTER TABLE customer_retention_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_retention_recommendations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customer_retention_recommendations ON customer_retention_recommendations;
CREATE POLICY tenant_isolation_customer_retention_recommendations ON customer_retention_recommendations
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );

-- 2. Grounded Growth Opportunities (Upsell / Cross-Sell / Expansion)
CREATE TABLE IF NOT EXISTS customer_growth_opportunities (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    opportunity_type VARCHAR(32) NOT NULL CHECK (opportunity_type IN (
        'UPSELL', 'CROSS_SELL', 'RENEWAL_EXPANSION', 'REPEAT_PURCHASE', 'PRODUCT_ADOPTION_GAP'
    )),
    product_id VARCHAR(255),
    product_name VARCHAR(255),
    potential_value NUMERIC(14,2) CHECK (potential_value IS NULL OR potential_value >= 0),
    explanation TEXT NOT NULL,
    evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    priority VARCHAR(16) NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    confidence_level VARCHAR(24) NOT NULL CHECK (confidence_level IN ('HIGH', 'MEDIUM', 'LOW')),
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN' CHECK (
        status IN ('OPEN', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED', 'EXPIRED', 'SUPERSEDED')
    ),
    dismiss_reason TEXT,
    dedupe_key VARCHAR(180) NOT NULL,
    linked_activity_id UUID,
    created_by VARCHAR(64) NOT NULL,
    updated_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cust_growth_lookup ON customer_growth_opportunities(tenant_id, customer_id, status, created_at DESC);

ALTER TABLE customer_growth_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_growth_opportunities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customer_growth_opportunities ON customer_growth_opportunities;
CREATE POLICY tenant_isolation_customer_growth_opportunities ON customer_growth_opportunities
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );

-- 3. Customer Success Action & Lifecycle Audit
CREATE TABLE IF NOT EXISTS customer_success_action_audit (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    entity_kind VARCHAR(32) NOT NULL CHECK (entity_kind IN ('RETENTION_RECOMMENDATION', 'GROWTH_OPPORTUNITY', 'SUCCESS_ACTION')),
    entity_id VARCHAR(64) NOT NULL,
    recommendation_id VARCHAR(64),
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cs_action_audit_lookup ON customer_success_action_audit(tenant_id, customer_id, created_at DESC);

ALTER TABLE customer_success_action_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_success_action_audit FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customer_success_action_audit ON customer_success_action_audit;
CREATE POLICY tenant_isolation_customer_success_action_audit ON customer_success_action_audit
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );
