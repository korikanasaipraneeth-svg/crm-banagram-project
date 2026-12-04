-- Migration 026: HR Time Off / Leave Requests with PostgreSQL FORCE RLS

CREATE TABLE IF NOT EXISTS hr_time_off_requests (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  employee_id VARCHAR(128) NOT NULL,
  employee_name VARCHAR(255) NOT NULL,
  leave_type VARCHAR(64) NOT NULL DEFAULT 'Paid Time Off',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days_count NUMERIC(5, 1) NOT NULL CHECK (days_count > 0),
  reason TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  reviewed_by VARCHAR(255),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_hr_time_off_tenant_status ON hr_time_off_requests (tenant_id, status, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_hr_time_off_tenant_emp ON hr_time_off_requests (tenant_id, employee_id);

ALTER TABLE hr_time_off_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_time_off_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_hr_time_off_requests ON hr_time_off_requests;
CREATE POLICY tenant_isolation_hr_time_off_requests ON hr_time_off_requests
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
