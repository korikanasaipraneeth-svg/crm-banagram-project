-- Migration 015: Custom Fields, Role-Based Field Permissions, Form Layouts, Saved Views & Audit History

CREATE TABLE IF NOT EXISTS custom_field_definitions (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'contact', 'customer', 'deal')),
    field_key VARCHAR(64) NOT NULL,
    field_name VARCHAR(128) NOT NULL,
    description TEXT,
    field_type VARCHAR(32) NOT NULL CHECK (field_type IN (
        'text', 'textarea', 'number', 'decimal', 'currency',
        'date', 'datetime', 'boolean', 'single_select', 'multi_select',
        'email', 'phone', 'url'
    )),
    placeholder VARCHAR(255),
    default_value JSONB,
    is_required BOOLEAN NOT NULL DEFAULT false,
    is_enabled BOOLEAN NOT NULL DEFAULT true,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    display_order INTEGER NOT NULL DEFAULT 0,
    section_name VARCHAR(128) NOT NULL DEFAULT 'Custom Information',
    validation_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, entity_type, field_key)
);

CREATE INDEX IF NOT EXISTS idx_cfd_tenant_entity ON custom_field_definitions(tenant_id, entity_type, is_archived, display_order);

ALTER TABLE custom_field_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_field_definitions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_custom_field_definitions ON custom_field_definitions;
CREATE POLICY tenant_isolation_custom_field_definitions ON custom_field_definitions
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 2. Role-Based Field Permissions
CREATE TABLE IF NOT EXISTS custom_field_permissions (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    field_id VARCHAR(64) NOT NULL REFERENCES custom_field_definitions(id) ON DELETE CASCADE,
    role_name VARCHAR(64) NOT NULL,
    access_level VARCHAR(24) NOT NULL CHECK (access_level IN ('EDITABLE', 'READ_ONLY', 'HIDDEN')),
    updated_by VARCHAR(64),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, field_id, role_name)
);

CREATE INDEX IF NOT EXISTS idx_cfp_tenant_field ON custom_field_permissions(tenant_id, field_id, role_name);

ALTER TABLE custom_field_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_field_permissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_custom_field_permissions ON custom_field_permissions;
CREATE POLICY tenant_isolation_custom_field_permissions ON custom_field_permissions
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 3. Custom Field Values (Typed Hybrid Storage with RESTRICT FK to protect historical data)
CREATE TABLE IF NOT EXISTS custom_field_values (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'contact', 'customer', 'deal')),
    entity_id VARCHAR(64) NOT NULL,
    field_id VARCHAR(64) NOT NULL REFERENCES custom_field_definitions(id) ON DELETE RESTRICT,
    value_text TEXT,
    value_number NUMERIC,
    value_boolean BOOLEAN,
    value_date TIMESTAMPTZ,
    value_json JSONB,
    updated_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, entity_type, entity_id, field_id)
);

CREATE INDEX IF NOT EXISTS idx_cfv_record ON custom_field_values(tenant_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_cfv_field_text ON custom_field_values(tenant_id, entity_type, field_id, value_text);
CREATE INDEX IF NOT EXISTS idx_cfv_field_number ON custom_field_values(tenant_id, entity_type, field_id, value_number);
CREATE INDEX IF NOT EXISTS idx_cfv_field_date ON custom_field_values(tenant_id, entity_type, field_id, value_date);
CREATE INDEX IF NOT EXISTS idx_cfv_field_bool ON custom_field_values(tenant_id, entity_type, field_id, value_boolean);
CREATE INDEX IF NOT EXISTS idx_cfv_field_json ON custom_field_values USING GIN (value_json);

ALTER TABLE custom_field_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_field_values FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_custom_field_values ON custom_field_values;
CREATE POLICY tenant_isolation_custom_field_values ON custom_field_values
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 4. Form Layouts
CREATE TABLE IF NOT EXISTS custom_field_form_layouts (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'contact', 'customer', 'deal')),
    layout_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_by VARCHAR(64),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, entity_type)
);

ALTER TABLE custom_field_form_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_field_form_layouts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_custom_field_form_layouts ON custom_field_form_layouts;
CREATE POLICY tenant_isolation_custom_field_form_layouts ON custom_field_form_layouts
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 5. Saved Views
CREATE TABLE IF NOT EXISTS saved_views (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN ('lead', 'contact', 'customer', 'deal')),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    visibility VARCHAR(16) NOT NULL DEFAULT 'PRIVATE' CHECK (visibility IN ('PRIVATE', 'SHARED')),
    is_default BOOLEAN NOT NULL DEFAULT false,
    filter_logic VARCHAR(8) NOT NULL DEFAULT 'AND' CHECK (filter_logic IN ('AND', 'OR')),
    filters JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_by VARCHAR(64),
    sort_order VARCHAR(8) NOT NULL DEFAULT 'DESC' CHECK (sort_order IN ('ASC', 'DESC')),
    columns JSONB NOT NULL DEFAULT '[]'::jsonb,
    owner_id VARCHAR(64) NOT NULL,
    owner_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_saved_views_tenant_entity ON saved_views(tenant_id, entity_type, owner_id);

ALTER TABLE saved_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_views FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_saved_views ON saved_views;
CREATE POLICY tenant_isolation_saved_views ON saved_views
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- 6. Custom Field & Configuration Audit Logs
CREATE TABLE IF NOT EXISTS custom_field_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    actor_role VARCHAR(64) NOT NULL,
    entity_type VARCHAR(32) NOT NULL,
    record_id VARCHAR(64) NOT NULL,
    field_id VARCHAR(64),
    field_key VARCHAR(64),
    action VARCHAR(64) NOT NULL,
    previous_value JSONB,
    new_value JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cf_audit_tenant_record ON custom_field_audit_logs(tenant_id, entity_type, record_id, created_at DESC);

ALTER TABLE custom_field_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_field_audit_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_custom_field_audit_logs ON custom_field_audit_logs;
CREATE POLICY tenant_isolation_custom_field_audit_logs ON custom_field_audit_logs
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
