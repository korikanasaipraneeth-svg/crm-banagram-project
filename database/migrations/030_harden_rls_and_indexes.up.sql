-- Migration 030: Fail-closed RLS hardening for 001/003/004/005/006/013 + composite indexes

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'approvals',
    'approval_audit_history',
    'chatter_messages',
    'record_followers',
    'chatter_attachments',
    'activity_types',
    'activity_plans',
    'activity_plan_steps',
    'crm_activities',
    'pipeline_stages',
    'lost_reasons',
    'deal_pipeline_metadata',
    'lead_conversion_history',
    'lead_merge_history',
    'crm_quotations',
    'crm_quotation_items',
    'crm_proposals',
    'crm_quotation_audit_history'
  ] LOOP
    IF to_regclass(tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
      EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
      EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I_tenant_isolation ON %I', tbl, tbl);
      EXECUTE format(
        'CREATE POLICY tenant_isolation_%I ON %I USING (NULLIF(current_setting(''app.current_tenant_id'', true), '''') IS NOT NULL AND tenant_id = current_setting(''app.current_tenant_id'', true)) WITH CHECK (NULLIF(current_setting(''app.current_tenant_id'', true), '''') IS NOT NULL AND tenant_id = current_setting(''app.current_tenant_id'', true))',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF to_regclass('crm_event_outbox') IS NOT NULL THEN
    ALTER TABLE crm_event_outbox ENABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_event_outbox FORCE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS tenant_isolation_crm_event_outbox ON crm_event_outbox;
    CREATE POLICY tenant_isolation_crm_event_outbox ON crm_event_outbox
      USING (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND organization_id = current_setting('app.current_tenant_id', true)
      )
      WITH CHECK (
        NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
        AND organization_id = current_setting('app.current_tenant_id', true)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_crm_vector_embeddings_tenant_doc
  ON crm_vector_embeddings (tenant_id, document_id);

CREATE INDEX IF NOT EXISTS idx_approval_audit_tenant_approval
  ON approval_audit_history (tenant_id, approval_id, created_at);

CREATE INDEX IF NOT EXISTS idx_crm_quotation_items_tenant_quotation
  ON crm_quotation_items (tenant_id, quotation_id);
