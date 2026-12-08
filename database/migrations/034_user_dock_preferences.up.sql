-- Migration 034: Persistent User Smart App Dock Preferences with Strict Tenant RLS

CREATE TABLE IF NOT EXISTS user_dock_preferences (
    tenant_id VARCHAR(128) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    recent_app_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    cleared_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_dock_preferences_lookup
    ON user_dock_preferences (tenant_id, user_id);

ALTER TABLE user_dock_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_dock_preferences FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_user_dock_preferences ON user_dock_preferences;
CREATE POLICY tenant_isolation_user_dock_preferences ON user_dock_preferences
    USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    )
    WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND tenant_id = current_setting('app.current_tenant_id', true)
    );
