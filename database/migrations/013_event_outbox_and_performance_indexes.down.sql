DROP INDEX IF EXISTS idx_users_org_status_role;
DROP INDEX IF EXISTS idx_invoices_org_cust_status;
DROP INDEX IF EXISTS idx_orders_org_cust_status;
DROP INDEX IF EXISTS idx_dept_att_org_emp;
DROP INDEX IF EXISTS idx_deals_org_owner_stage;
DROP INDEX IF EXISTS idx_tasks_org_assignee;
DROP INDEX IF EXISTS idx_leads_org_assigned;
DROP TABLE IF EXISTS crm_event_outbox;
