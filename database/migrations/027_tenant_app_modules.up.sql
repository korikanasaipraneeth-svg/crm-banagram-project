-- Migration 027: Tenant App Modules (Odoo App Store enable/disable per organization)

CREATE TABLE IF NOT EXISTS tenant_app_modules (
  tenant_id VARCHAR(128) NOT NULL,
  app_id VARCHAR(64) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by VARCHAR(255),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, app_id)
);

ALTER TABLE tenant_app_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_app_modules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_tenant_app_modules ON tenant_app_modules;
CREATE POLICY tenant_isolation_tenant_app_modules ON tenant_app_modules
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
