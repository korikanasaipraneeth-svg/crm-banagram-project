-- Migration 017: AI Communication Intelligence, Reply Drafts, Follow-Up Recommendations & Audit Logs

CREATE TABLE IF NOT EXISTS comm_conversation_insights (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    channel VARCHAR(24) NOT NULL CHECK (channel IN ('email', 'whatsapp', 'instagram')),
    thread_key VARCHAR(128) NOT NULL,
    entity_type VARCHAR(32),
    entity_id VARCHAR(64),
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    intent VARCHAR(64),
    intent_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    sentiment VARCHAR(32) CHECK (sentiment IN ('Positive', 'Neutral', 'Frustrated', 'Urgent')),
    sentiment_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    user_corrected_intent VARCHAR(64),
    user_corrected_sentiment VARCHAR(32),
    recorded_facts JSONB NOT NULL DEFAULT '[]'::jsonb,
    ai_inferences JSONB NOT NULL DEFAULT '[]'::jsonb,
    source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    provider VARCHAR(64) NOT NULL,
    model VARCHAR(128) NOT NULL,
    provider_status VARCHAR(32) NOT NULL,
    generated_by VARCHAR(64) NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comm_insights_lookup ON comm_conversation_insights(tenant_id, channel, thread_key, generated_at DESC);

ALTER TABLE comm_conversation_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_conversation_insights FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_comm_conversation_insights ON comm_conversation_insights;
CREATE POLICY tenant_isolation_comm_conversation_insights ON comm_conversation_insights
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 2. AI Reply Drafts with Safe Lifecycle (DRAFT -> REVIEWED -> APPROVED -> SENT)
CREATE TABLE IF NOT EXISTS comm_reply_drafts (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    channel VARCHAR(24) NOT NULL CHECK (channel IN ('email', 'whatsapp', 'instagram')),
    entity_type VARCHAR(32),
    entity_id VARCHAR(64),
    thread_id VARCHAR(128),
    in_reply_to VARCHAR(255),
    recipient VARCHAR(255),
    subject VARCHAR(500),
    tone VARCHAR(32) NOT NULL CHECK (tone IN ('professional', 'friendly', 'concise', 'follow_up', 'clarification')),
    draft_body TEXT NOT NULL,
    edited_body TEXT,
    source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    unsupported_claims_blocked BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEWED', 'APPROVED', 'SENT', 'DELIVERY_UNAVAILABLE', 'FAILED')),
    idempotency_key VARCHAR(128),
    created_by VARCHAR(64) NOT NULL,
    reviewed_by VARCHAR(64),
    reviewed_at TIMESTAMPTZ,
    approved_by VARCHAR(64),
    approved_at TIMESTAMPTZ,
    sent_by VARCHAR(64),
    sent_at TIMESTAMPTZ,
    provider_message_id VARCHAR(255),
    delivery_error TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_comm_drafts_tenant ON comm_reply_drafts(tenant_id, channel, status, created_at DESC);

ALTER TABLE comm_reply_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_reply_drafts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_comm_reply_drafts ON comm_reply_drafts;
CREATE POLICY tenant_isolation_comm_reply_drafts ON comm_reply_drafts
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 3. Follow-Up Recommendations
CREATE TABLE IF NOT EXISTS comm_followup_recommendations (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    channel VARCHAR(24) NOT NULL,
    thread_key VARCHAR(128) NOT NULL,
    entity_type VARCHAR(32),
    entity_id VARCHAR(64),
    action_title VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    source_ref JSONB NOT NULL DEFAULT '{}'::jsonb,
    priority VARCHAR(16) NOT NULL CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
    suggested_due_date TIMESTAMPTZ,
    confidence NUMERIC(4,2),
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'DISMISSED')),
    dedupe_key VARCHAR(160) NOT NULL,
    linked_activity_id VARCHAR(64),
    acted_by VARCHAR(64),
    acted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comm_followup_lookup ON comm_followup_recommendations(tenant_id, thread_key, status);

ALTER TABLE comm_followup_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_followup_recommendations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_comm_followup_recommendations ON comm_followup_recommendations;
CREATE POLICY tenant_isolation_comm_followup_recommendations ON comm_followup_recommendations
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 4. Communication AI Audit Logs
CREATE TABLE IF NOT EXISTS comm_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    actor_role VARCHAR(64) NOT NULL,
    channel VARCHAR(24) NOT NULL,
    record_id VARCHAR(64) NOT NULL,
    action VARCHAR(64) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comm_audit_tenant ON comm_audit_logs(tenant_id, created_at DESC);

ALTER TABLE comm_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_audit_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_comm_audit_logs ON comm_audit_logs;
CREATE POLICY tenant_isolation_comm_audit_logs ON comm_audit_logs
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
