-- Migration 025: HR Timesheets & Attendance Logs with PostgreSQL FORCE RLS

CREATE TABLE IF NOT EXISTS hr_timesheets (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  employee_id VARCHAR(128) NOT NULL,
  employee_name VARCHAR(255) NOT NULL,
  task_id VARCHAR(128),
  task_title VARCHAR(255),
  work_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hours NUMERIC(6, 2) NOT NULL CHECK (hours > 0 AND hours <= 24),
  billable BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hr_attendance_logs (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  employee_id VARCHAR(128) NOT NULL,
  employee_name VARCHAR(255) NOT NULL,
  check_in TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  check_out TIMESTAMPTZ,
  worked_hours NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (worked_hours >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_hr_timesheets_tenant_emp ON hr_timesheets (tenant_id, employee_id, work_date DESC);
CREATE INDEX IF NOT EXISTS idx_hr_attendance_tenant_emp ON hr_attendance_logs (tenant_id, employee_id, check_in DESC);

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['hr_timesheets', 'hr_attendance_logs'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (tenant_id = current_setting(''app.current_tenant_id'', true)) WITH CHECK (tenant_id = current_setting(''app.current_tenant_id'', true))',
      tbl, tbl
    );
  END LOOP;
END $$;
