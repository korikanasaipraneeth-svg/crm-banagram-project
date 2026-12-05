-- Migration 029: Document E-Signatures & Resource/Feature Planning with PostgreSQL FORCE RLS

CREATE TABLE IF NOT EXISTS doc_signature_requests (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  document_title VARCHAR(255) NOT NULL,
  signer_name VARCHAR(255) NOT NULL,
  signer_email VARCHAR(255) NOT NULL,
  related_entity VARCHAR(128),
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  signature_text VARCHAR(255),
  signed_at TIMESTAMPTZ,
  created_by VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS planning_slots (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  assignee_name VARCHAR(255) NOT NULL,
  plan_type VARCHAR(64) NOT NULL DEFAULT 'Feature Plan',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  allocated_hours NUMERIC(6, 1) NOT NULL DEFAULT 8 CHECK (allocated_hours >= 0),
  status VARCHAR(32) NOT NULL DEFAULT 'PLANNED',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_doc_signs_tenant ON doc_signature_requests (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_planning_slots_tenant ON planning_slots (tenant_id, start_date);

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['doc_signature_requests', 'planning_slots'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (tenant_id = current_setting(''app.current_tenant_id'', true)) WITH CHECK (tenant_id = current_setting(''app.current_tenant_id'', true))',
      tbl, tbl
    );
  END LOOP;
END $$;
