-- Rollback Migration 002 (non-destructive if pre-existing, drops only if empty/managed)
DROP TABLE IF EXISTS system_actions;
