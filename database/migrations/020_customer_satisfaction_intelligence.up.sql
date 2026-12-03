-- Migration 020: AI-Assisted Customer Satisfaction, Sentiment & Human Feedback

-- 1. Extend customer_ai_insights for Phase 5B satisfaction & provider tracking
ALTER TABLE customer_ai_insights
  DROP CONSTRAINT IF EXISTS customer_ai_insights_assessment_status_check;

ALTER TABLE customer_ai_insights
  ADD CONSTRAINT customer_ai_insights_assessment_status_check
  CHECK (assessment_status IN ('READY', 'INSUFFICIENT_DATA', 'UNAVAILABLE', 'FAILED'));

ALTER TABLE customer_ai_insights
  ADD COLUMN IF NOT EXISTS sentiment_category VARCHAR(32)
    CHECK (sentiment_category IS NULL OR sentiment_category IN ('POSITIVE', 'NEUTRAL', 'NEGATIVE', 'MIXED', 'INSUFFICIENT_DATA')),
  ADD COLUMN IF NOT EXISTS summary TEXT,
  ADD COLUMN IF NOT EXISTS provider VARCHAR(64),
  ADD COLUMN IF NOT EXISTS model VARCHAR(128),
  ADD COLUMN IF NOT EXISTS provider_status VARCHAR(32),
  ADD COLUMN IF NOT EXISTS error_category VARCHAR(64);

-- 2. Human Correction & Feedback Table (preserves original AI interpretation)
CREATE TABLE IF NOT EXISTS customer_ai_feedback (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    insight_id VARCHAR(64) NOT NULL REFERENCES customer_ai_insights(id) ON DELETE CASCADE,
    customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL,
    feedback_type VARCHAR(32) NOT NULL CHECK (
        feedback_type IN ('HELPFUL', 'INCORRECT_SENTIMENT', 'INCORRECT_THEME', 'INACCURATE_SUMMARY', 'IRRELEVANT_EVIDENCE')
    ),
    corrected_sentiment VARCHAR(32) CHECK (
        corrected_sentiment IS NULL OR corrected_sentiment IN ('POSITIVE', 'NEUTRAL', 'NEGATIVE', 'MIXED', 'INSUFFICIENT_DATA')
    ),
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_customer_ai_feedback_user UNIQUE (tenant_id, insight_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_ai_feedback_lookup ON customer_ai_feedback(tenant_id, customer_id, insight_id, created_at DESC);

ALTER TABLE customer_ai_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_ai_feedback FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_customer_ai_feedback ON customer_ai_feedback;
CREATE POLICY tenant_isolation_customer_ai_feedback ON customer_ai_feedback
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );
