-- Rollback Migration 033

DROP POLICY IF EXISTS tenant_isolation_regional_rep_quotas ON regional_rep_quotas;
DROP TABLE IF EXISTS regional_rep_quotas;

DELETE FROM chatter_messages WHERE entity_type = 'general';
ALTER TABLE chatter_messages
    DROP CONSTRAINT IF EXISTS chatter_messages_entity_type_check;
ALTER TABLE chatter_messages
    ADD CONSTRAINT chatter_messages_entity_type_check
    CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation'));

DELETE FROM crm_activities WHERE entity_type = 'general';
ALTER TABLE crm_activities
    DROP CONSTRAINT IF EXISTS crm_activities_entity_type_check;
ALTER TABLE crm_activities
    ADD CONSTRAINT crm_activities_entity_type_check
    CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation'));
