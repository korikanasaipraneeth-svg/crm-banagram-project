-- Rollback Migration 019: Customer Success Data Foundation

DROP POLICY IF EXISTS tenant_isolation_customer_ai_insights ON customer_ai_insights;
DROP TABLE IF EXISTS customer_ai_insights;

DROP POLICY IF EXISTS tenant_isolation_customer_renewals ON customer_renewals;
DROP TABLE IF EXISTS customer_renewals;
