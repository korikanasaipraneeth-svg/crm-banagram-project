-- Migration 013: Persistent SSE Event Outbox & Performance Indexes

CREATE TABLE IF NOT EXISTS crm_event_outbox (
  seq BIGSERIAL PRIMARY KEY,
  id VARCHAR(128) NOT NULL UNIQUE,
  type VARCHAR(64) NOT NULL,
  organization_id VARCHAR(64) NOT NULL,
  actor JSONB NOT NULL DEFAULT '{}'::jsonb,
  entity JSONB,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  affected_roles JSONB,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_event_outbox_org_seq ON crm_event_outbox (organization_id, seq);
CREATE INDEX IF NOT EXISTS idx_crm_event_outbox_created ON crm_event_outbox (created_at);

-- Performance indexes for high-frequency tenant-scoped queries
CREATE INDEX IF NOT EXISTS idx_leads_org_assigned ON leads (organization_id, assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_org_assignee ON tasks (organization_id, assignee_id);
CREATE INDEX IF NOT EXISTS idx_deals_org_owner_stage ON deals (organization_id, owner_id, stage);
CREATE INDEX IF NOT EXISTS idx_dept_att_org_emp ON department_attendance (organization_id, employee_id);
CREATE INDEX IF NOT EXISTS idx_orders_org_cust_status ON orders (organization_id, customer_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_org_cust_status ON invoices (organization_id, customer_id, status);
CREATE INDEX IF NOT EXISTS idx_users_org_status_role ON users (organization_id, status, role);
