DROP INDEX IF EXISTS idx_crm_quotation_items_tenant_quotation;
DROP INDEX IF EXISTS idx_approval_audit_tenant_approval;
DROP INDEX IF EXISTS idx_crm_vector_embeddings_tenant_doc;
DROP POLICY IF EXISTS tenant_isolation_crm_event_outbox ON crm_event_outbox;
