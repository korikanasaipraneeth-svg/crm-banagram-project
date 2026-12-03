-- Rollback Migration 022: Outbound Tenant Webhooks Foundation

DROP POLICY IF EXISTS tenant_isolation_webhook_delivery_attempts ON webhook_delivery_attempts;
DROP TABLE IF EXISTS webhook_delivery_attempts;

DROP POLICY IF EXISTS tenant_isolation_webhook_deliveries ON webhook_deliveries;
DROP TABLE IF EXISTS webhook_deliveries;

DROP POLICY IF EXISTS tenant_isolation_webhook_endpoints ON webhook_endpoints;
DROP TABLE IF EXISTS webhook_endpoints;
