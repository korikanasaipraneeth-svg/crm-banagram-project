-- Rollback Migration 020: AI-Assisted Customer Satisfaction & Feedback

DROP POLICY IF EXISTS tenant_isolation_customer_ai_feedback ON customer_ai_feedback;
DROP TABLE IF EXISTS customer_ai_feedback;

ALTER TABLE customer_ai_insights
  DROP COLUMN IF EXISTS error_category,
  DROP COLUMN IF EXISTS provider_status,
  DROP COLUMN IF EXISTS model,
  DROP COLUMN IF EXISTS provider,
  DROP COLUMN IF EXISTS summary,
  DROP COLUMN IF EXISTS sentiment_category;

ALTER TABLE customer_ai_insights
  DROP CONSTRAINT IF EXISTS customer_ai_insights_assessment_status_check;

ALTER TABLE customer_ai_insights
  ADD CONSTRAINT customer_ai_insights_assessment_status_check
  CHECK (assessment_status IN ('READY', 'INSUFFICIENT_DATA'));
