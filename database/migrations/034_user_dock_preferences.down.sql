-- Rollback Migration 034

DROP POLICY IF EXISTS tenant_isolation_user_dock_preferences ON user_dock_preferences;
DROP TABLE IF EXISTS user_dock_preferences;
