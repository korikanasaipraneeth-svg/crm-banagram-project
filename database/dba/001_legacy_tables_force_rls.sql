-- Reviewed DBA Migration: Remediate Legacy PostgreSQL-Owned Tables for Strict Fail-Closed Tenant RLS + FORCE RLS
-- Executed by database owner (postgres) without altering non-tenant lookup tables.

BEGIN;

-- Group A: 11 Legacy CRM Business Tables (have both tenant_id and organization_id)
-- Replace fail-open (IS NULL OR = '') policies with strict fail-closed tenant isolation + FORCE RLS.
DO $$
DECLARE
    tbl TEXT;
    tables_both TEXT[] := ARRAY[
        'contacts', 'customers', 'deals', 'invoices', 'leads',
        'opportunities', 'orders', 'products', 'quotations', 'tasks', 'tickets'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables_both LOOP
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
        EXECUTE format(
            'CREATE POLICY tenant_isolation_%I ON %I ' ||
            'USING (COALESCE(NULLIF(tenant_id, ''''), organization_id) = COALESCE(NULLIF(current_setting(''app.current_tenant_id'', true), ''''), NULLIF(current_setting(''app.tenant_id'', true), ''''))) ' ||
            'WITH CHECK (COALESCE(NULLIF(tenant_id, ''''), organization_id) = COALESCE(NULLIF(current_setting(''app.current_tenant_id'', true), ''''), NULLIF(current_setting(''app.tenant_id'', true), '''')))',
            tbl, tbl
        );
    END LOOP;
END $$;

-- timeline_events (has tenant_id only)
DROP POLICY IF EXISTS tenant_isolation_timeline_events ON timeline_events;
ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_events FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_timeline_events ON timeline_events
    USING (tenant_id = COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')))
    WITH CHECK (tenant_id = COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')));

-- Group B: 12 Tenant-Owned Legacy Tables (have organization_id, previously had RLS disabled)
DO $$
DECLARE
    tbl TEXT;
    tables_org TEXT[] := ARRAY[
        'activities', 'ai_audit_logs', 'calendar_events', 'communications',
        'department_attendance', 'department_documents', 'department_orders', 'department_tasks',
        'documents', 'forwarding_records', 'hitl_tasks', 'team_notifications'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables_org LOOP
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
        EXECUTE format(
            'CREATE POLICY tenant_isolation_%I ON %I ' ||
            'USING (organization_id = COALESCE(NULLIF(current_setting(''app.current_tenant_id'', true), ''''), NULLIF(current_setting(''app.tenant_id'', true), ''''))) ' ||
            'WITH CHECK (organization_id = COALESCE(NULLIF(current_setting(''app.current_tenant_id'', true), ''''), NULLIF(current_setting(''app.tenant_id'', true), '''')))',
            tbl, tbl
        );
    END LOOP;
END $$;

COMMIT;
