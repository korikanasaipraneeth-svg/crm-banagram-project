-- Rollback Migration 001
DROP POLICY IF EXISTS tenant_isolation_approval_audit_history ON approval_audit_history;
DROP POLICY IF EXISTS tenant_isolation_approvals ON approvals;
DROP TABLE IF EXISTS approval_audit_history;
DROP TABLE IF EXISTS approvals;
