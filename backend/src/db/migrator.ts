import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.resolve(__dirname, '../../../database/migrations');

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function normalizeMigrationName(name: string): string {
  return name.replace(/\.up\.sql$/, '');
}

async function ensureMigrationsTable(pool: pg.Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

export function listUpMigrations(migrationsDir: string = MIGRATIONS_DIR): { version: string; name: string; filePath: string }[] {
  if (!fs.existsSync(migrationsDir)) return [];
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.up.sql'))
    .sort();

  const seenVersions = new Set<string>();
  return files.map((f) => {
    const rawPrefix = f.split('_')[0];
    const name = normalizeMigrationName(f);
    // Disambiguate duplicate numeric prefixes (e.g., 013_email_otp_challenges vs 013_event_outbox)
    // while preserving the first prefix for backward compatibility with existing schema_migrations rows.
    const version = seenVersions.has(rawPrefix) ? name : rawPrefix;
    seenVersions.add(rawPrefix);
    return { version, name, filePath: path.join(migrationsDir, f) };
  });
}

export async function runMigrationsUp(
  pool: pg.Pool,
  migrationsDir: string = MIGRATIONS_DIR
): Promise<{ applied: string[]; skipped: string[] }> {
  await ensureMigrationsTable(pool);
  const existing = await pool.query<{ version: string; name: string; checksum: string }>(
    'SELECT version, name, checksum FROM schema_migrations ORDER BY applied_at, version'
  );
  const appliedByName = new Map(existing.rows.map((r) => [normalizeMigrationName(r.name), r]));
  const usedVersions = new Set(existing.rows.map((r) => r.version));

  const migrations = listUpMigrations(migrationsDir);
  const applied: string[] = [];
  const skipped: string[] = [];

  for (const mig of migrations) {
    const sql = fs.readFileSync(mig.filePath, 'utf8');
    const rawChecksum = sha256(sql);
    const lfChecksum = sha256(sql.replace(/\r\n/g, '\n'));

    const prevRecord = appliedByName.get(mig.name);
    if (prevRecord) {
      if (prevRecord.checksum !== rawChecksum && prevRecord.checksum !== lfChecksum) {
        throw new Error(
          `Migration checksum mismatch for ${mig.name} (expected ${prevRecord.checksum}, got ${rawChecksum}). Refusing to proceed.`
        );
      }
      skipped.push(mig.name);
      continue;
    }

    const versionToStore = usedVersions.has(mig.version) ? mig.name : mig.version;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (version, name, checksum) VALUES ($1, $2, $3)',
        [versionToStore, mig.name, lfChecksum]
      );
      await client.query('COMMIT');
      usedVersions.add(versionToStore);
      appliedByName.set(mig.name, { version: versionToStore, name: mig.name, checksum: lfChecksum });
      applied.push(mig.name);
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  return { applied, skipped };
}

/**
 * Ensures all recent module tables (024-032) and users.phone exist on any connected PostgreSQL DB,
 * even on serverless cold starts where CLI migrate was not run manually.
 */
export async function ensureLatestModuleSchemas(pool: pg.Pool): Promise<void> {
  try {
    await runMigrationsUp(pool);
  } catch (err: any) {
    console.warn('[MIGRATOR] runMigrationsUp fallback:', err?.message || err);
  }

  // Embedded idempotent DDL for 024-032 so serverless deployments (e.g. Vercel without database/migrations/)
  // always provision every module table and column.
  const embeddedStatements = [
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(64);`,
    `CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone);`,
    `CREATE TABLE IF NOT EXISTS vendors (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, name VARCHAR(255) NOT NULL,
      email VARCHAR(255), phone VARCHAR(64), category VARCHAR(128) DEFAULT 'General',
      payment_terms VARCHAR(128) DEFAULT 'Net 30',
      status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', created_by VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `ALTER TABLE vendors ADD COLUMN IF NOT EXISTS payment_terms VARCHAR(128) DEFAULT 'Net 30';`,
    `CREATE TABLE IF NOT EXISTS customer_renewals (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      customer_id VARCHAR(128) NOT NULL,
      renewal_name VARCHAR(255) NOT NULL,
      renewal_type VARCHAR(64) NOT NULL DEFAULT 'Annual',
      status VARCHAR(64) NOT NULL DEFAULT 'Upcoming',
      start_date DATE,
      renewal_date DATE,
      contract_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
      currency VARCHAR(16) NOT NULL DEFAULT 'USD',
      owner_user_id VARCHAR(128),
      notes TEXT,
      created_by VARCHAR(255),
      updated_by VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS purchase_orders (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, po_number VARCHAR(64) NOT NULL,
      vendor_id VARCHAR(128), vendor_name VARCHAR(255) NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
      total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0, expected_date DATE, notes TEXT,
      created_by VARCHAR(255), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS purchase_order_items (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, po_id VARCHAR(128) NOT NULL,
      product_id VARCHAR(128), product_name VARCHAR(255) NOT NULL, quantity INTEGER NOT NULL DEFAULT 1,
      unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS hr_timesheets (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, employee_id VARCHAR(128) NOT NULL,
      employee_name VARCHAR(255) NOT NULL, task_id VARCHAR(128), task_title VARCHAR(255),
      work_date DATE NOT NULL DEFAULT CURRENT_DATE, hours NUMERIC(5, 2) NOT NULL,
      billable BOOLEAN NOT NULL DEFAULT TRUE, description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS hr_attendance (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, employee_id VARCHAR(128) NOT NULL,
      employee_name VARCHAR(255) NOT NULL, check_in TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      check_out TIMESTAMPTZ, status VARCHAR(32) NOT NULL DEFAULT 'CHECKED_IN'
    );`,
    `CREATE TABLE IF NOT EXISTS hr_time_off_requests (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, employee_id VARCHAR(128) NOT NULL,
      employee_name VARCHAR(255) NOT NULL, leave_type VARCHAR(64) NOT NULL DEFAULT 'Annual Leave',
      start_date DATE NOT NULL, end_date DATE NOT NULL, days_count NUMERIC(5, 1) NOT NULL DEFAULT 1,
      reason TEXT, status VARCHAR(32) NOT NULL DEFAULT 'PENDING', reviewed_by VARCHAR(255),
      reviewed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS tenant_app_modules (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, app_id VARCHAR(64) NOT NULL,
      enabled BOOLEAN NOT NULL DEFAULT TRUE, updated_by VARCHAR(255),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, app_id)
    );`,
    `CREATE TABLE IF NOT EXISTS whatsapp_messages (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, customer_id VARCHAR(128),
      contact_name VARCHAR(255) NOT NULL, phone_number VARCHAR(64) NOT NULL,
      direction VARCHAR(16) NOT NULL DEFAULT 'OUTBOUND', template_name VARCHAR(128),
      body TEXT NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'SENT', sent_by VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS whatsapp_config (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL UNIQUE,
      waba_id VARCHAR(128),
      phone_number_id VARCHAR(128) NOT NULL,
      access_token TEXT NOT NULL,
      verify_token VARCHAR(255),
      display_phone VARCHAR(64),
      status VARCHAR(32) NOT NULL DEFAULT 'CONNECTED',
      last_error TEXT,
      updated_by VARCHAR(255),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS available_quantity INTEGER NOT NULL DEFAULT 100;`,
    `ALTER TABLE deals ADD COLUMN IF NOT EXISTS utm_source VARCHAR(255);`,
    `ALTER TABLE deals ADD COLUMN IF NOT EXISTS utm_medium VARCHAR(255);`,
    `ALTER TABLE deals ADD COLUMN IF NOT EXISTS utm_campaign VARCHAR(255);`,
    `ALTER TABLE deals ADD COLUMN IF NOT EXISTS utm_term VARCHAR(255);`,
    `ALTER TABLE deals ADD COLUMN IF NOT EXISTS utm_content VARCHAR(255);`,
    `CREATE TABLE IF NOT EXISTS custom_field_definitions (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      entity_type VARCHAR(64) NOT NULL,
      field_key VARCHAR(128) NOT NULL,
      field_name VARCHAR(255) NOT NULL,
      description TEXT,
      field_type VARCHAR(64) NOT NULL,
      placeholder TEXT,
      default_value JSONB,
      is_required BOOLEAN NOT NULL DEFAULT FALSE,
      is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      is_archived BOOLEAN NOT NULL DEFAULT FALSE,
      display_order INTEGER NOT NULL DEFAULT 0,
      section_name VARCHAR(128) DEFAULT 'Custom Information',
      validation_rules JSONB DEFAULT '{}'::jsonb,
      options JSONB DEFAULT '[]'::jsonb,
      created_by VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (tenant_id, entity_type, field_key)
    );`,
    `CREATE TABLE IF NOT EXISTS custom_field_permissions (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      field_id VARCHAR(128) NOT NULL,
      role_name VARCHAR(128) NOT NULL,
      access_level VARCHAR(32) NOT NULL DEFAULT 'EDITABLE',
      updated_by VARCHAR(255),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (tenant_id, field_id, role_name)
    );`,
    `CREATE TABLE IF NOT EXISTS custom_field_values (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      field_id VARCHAR(128) NOT NULL,
      entity_type VARCHAR(64) NOT NULL,
      entity_id VARCHAR(128) NOT NULL,
      value JSONB,
      updated_by VARCHAR(255),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (tenant_id, field_id, entity_id)
    );`,
    `CREATE TABLE IF NOT EXISTS custom_field_audit_logs (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      actor_id VARCHAR(128),
      actor_name VARCHAR(255),
      actor_role VARCHAR(128),
      entity_type VARCHAR(64),
      record_id VARCHAR(128),
      field_id VARCHAR(128),
      field_key VARCHAR(128),
      action VARCHAR(64),
      previous_value JSONB,
      new_value JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS email_campaigns (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, name VARCHAR(255) NOT NULL,
      subject VARCHAR(255) NOT NULL, segment VARCHAR(64) NOT NULL DEFAULT 'ALL_LEADS',
      body TEXT NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
      recipients_count INTEGER NOT NULL DEFAULT 0, sent_count INTEGER NOT NULL DEFAULT 0,
      opened_count INTEGER NOT NULL DEFAULT 0, created_by VARCHAR(255), sent_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS doc_signature_requests (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, document_title VARCHAR(255) NOT NULL,
      signer_name VARCHAR(255) NOT NULL, signer_email VARCHAR(255) NOT NULL, related_entity VARCHAR(128),
      status VARCHAR(32) NOT NULL DEFAULT 'PENDING', signature_text VARCHAR(255),
      signed_at TIMESTAMPTZ, created_by VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS planning_slots (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, title VARCHAR(255) NOT NULL,
      assignee_name VARCHAR(255) NOT NULL, plan_type VARCHAR(64) NOT NULL DEFAULT 'Feature Plan',
      start_date DATE NOT NULL, end_date DATE NOT NULL, allocated_hours NUMERIC(6, 1) NOT NULL DEFAULT 8,
      status VARCHAR(32) NOT NULL DEFAULT 'PLANNED', notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS subscriptions (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, customer_id VARCHAR(128),
      customer_name VARCHAR(255) NOT NULL, plan_name VARCHAR(255) NOT NULL,
      billing_cycle VARCHAR(32) NOT NULL DEFAULT 'MONTHLY', amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
      status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
      next_billing_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days')::date,
      created_by VARCHAR(255), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS org_chat_rooms (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, name VARCHAR(255) NOT NULL,
      room_type VARCHAR(32) NOT NULL DEFAULT 'CHANNEL', members JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_by VARCHAR(255), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS org_chat_messages (
      id VARCHAR(128) PRIMARY KEY, tenant_id VARCHAR(128) NOT NULL, room_id VARCHAR(128) NOT NULL,
      sender_id VARCHAR(128), sender_name VARCHAR(255) NOT NULL, body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    // Migration 019-021 Customer Success Intelligence & Growth Opportunities (cold-start ensure)
    `CREATE TABLE IF NOT EXISTS customer_ai_insights (
      id VARCHAR(64) PRIMARY KEY,
      tenant_id VARCHAR(64) NOT NULL,
      customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      insight_type VARCHAR(32) NOT NULL CHECK (
        insight_type IN ('HEALTH_ASSESSMENT', 'RETENTION_RISK', 'SATISFACTION_SUMMARY', 'UPSELL_OPPORTUNITY')
      ),
      assessment_status VARCHAR(32) NOT NULL DEFAULT 'READY' CHECK (
        assessment_status IN ('READY', 'INSUFFICIENT_DATA', 'UNAVAILABLE', 'FAILED')
      ),
      health_category VARCHAR(32) CHECK (
        health_category IN ('HEALTHY', 'NEEDS_ATTENTION', 'AT_RISK', 'INSUFFICIENT_DATA')
      ),
      health_score INTEGER CHECK (health_score IS NULL OR (health_score >= 0 AND health_score <= 100)),
      risk_category VARCHAR(32) CHECK (
        risk_category IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'INSUFFICIENT_DATA')
      ),
      confidence_level VARCHAR(32) NOT NULL DEFAULT 'LOW' CHECK (
        confidence_level IN ('HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT_DATA')
      ),
      data_sufficiency VARCHAR(32) NOT NULL DEFAULT 'INSUFFICIENT_DATA' CHECK (
        data_sufficiency IN ('SUFFICIENT', 'PARTIAL', 'INSUFFICIENT_DATA')
      ),
      evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
      deterministic_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
      sentiment_category VARCHAR(32),
      summary TEXT,
      provider VARCHAR(64),
      model VARCHAR(128),
      provider_status VARCHAR(32),
      error_category VARCHAR(64),
      generated_by VARCHAR(64) NOT NULL,
      generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_customer_ai_insights_lookup ON customer_ai_insights(tenant_id, customer_id, insight_type, generated_at DESC);`,
    `ALTER TABLE customer_ai_insights ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE customer_ai_insights FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_customer_ai_insights ON customer_ai_insights;`,
    `CREATE POLICY tenant_isolation_customer_ai_insights ON customer_ai_insights USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true));`,
    `CREATE TABLE IF NOT EXISTS customer_ai_feedback (
      id VARCHAR(64) PRIMARY KEY,
      tenant_id VARCHAR(64) NOT NULL,
      insight_id VARCHAR(64) NOT NULL REFERENCES customer_ai_insights(id) ON DELETE CASCADE,
      customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      user_id VARCHAR(64) NOT NULL,
      feedback_type VARCHAR(32) NOT NULL,
      corrected_sentiment VARCHAR(32),
      reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uq_customer_ai_feedback_user UNIQUE (tenant_id, insight_id, user_id)
    );`,
    `CREATE INDEX IF NOT EXISTS idx_customer_ai_feedback_lookup ON customer_ai_feedback(tenant_id, customer_id, insight_id, created_at DESC);`,
    `ALTER TABLE customer_ai_feedback ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE customer_ai_feedback FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_customer_ai_feedback ON customer_ai_feedback;`,
    `CREATE POLICY tenant_isolation_customer_ai_feedback ON customer_ai_feedback USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true));`,
    `CREATE TABLE IF NOT EXISTS customer_retention_recommendations (
      id VARCHAR(64) PRIMARY KEY,
      tenant_id VARCHAR(64) NOT NULL,
      customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      category VARCHAR(48) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      reason TEXT NOT NULL,
      evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
      priority VARCHAR(16) NOT NULL,
      recommended_due_date TIMESTAMPTZ,
      owner_user_id VARCHAR(64),
      status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
      dismiss_reason TEXT,
      dedupe_key VARCHAR(180) NOT NULL,
      linked_activity_id UUID,
      created_by VARCHAR(64) NOT NULL,
      updated_by VARCHAR(64),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_cust_ret_rec_lookup ON customer_retention_recommendations(tenant_id, customer_id, status, created_at DESC);`,
    `ALTER TABLE customer_retention_recommendations ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE customer_retention_recommendations FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_customer_retention_recommendations ON customer_retention_recommendations;`,
    `CREATE POLICY tenant_isolation_customer_retention_recommendations ON customer_retention_recommendations USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true));`,
    `CREATE TABLE IF NOT EXISTS customer_growth_opportunities (
      id VARCHAR(64) PRIMARY KEY,
      tenant_id VARCHAR(64) NOT NULL,
      customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      opportunity_type VARCHAR(32) NOT NULL,
      product_id VARCHAR(255),
      product_name VARCHAR(255),
      potential_value NUMERIC(14,2),
      explanation TEXT NOT NULL,
      evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
      priority VARCHAR(16) NOT NULL,
      confidence_level VARCHAR(24) NOT NULL,
      status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
      dismiss_reason TEXT,
      dedupe_key VARCHAR(180) NOT NULL,
      linked_activity_id UUID,
      created_by VARCHAR(64) NOT NULL,
      updated_by VARCHAR(64),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_cust_growth_lookup ON customer_growth_opportunities(tenant_id, customer_id, status, created_at DESC);`,
    `ALTER TABLE customer_growth_opportunities ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE customer_growth_opportunities FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_customer_growth_opportunities ON customer_growth_opportunities;`,
    `CREATE POLICY tenant_isolation_customer_growth_opportunities ON customer_growth_opportunities USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true));`,
    `CREATE TABLE IF NOT EXISTS customer_success_action_audit (
      id VARCHAR(64) PRIMARY KEY,
      tenant_id VARCHAR(64) NOT NULL,
      customer_id VARCHAR(255) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      entity_kind VARCHAR(32) NOT NULL,
      entity_id VARCHAR(64) NOT NULL,
      recommendation_id VARCHAR(64),
      previous_status VARCHAR(32),
      new_status VARCHAR(32) NOT NULL,
      actor_id VARCHAR(64) NOT NULL,
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS idx_cs_action_audit_lookup ON customer_success_action_audit(tenant_id, customer_id, created_at DESC);`,
    `ALTER TABLE customer_success_action_audit ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE customer_success_action_audit FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_customer_success_action_audit ON customer_success_action_audit;`,
    `CREATE POLICY tenant_isolation_customer_success_action_audit ON customer_success_action_audit USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true));`,
    // Migration 033: Regional rep quotas, Calendar general activity support, documents/avatar/tickets columns
    `CREATE TABLE IF NOT EXISTS regional_rep_quotas (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(64) NOT NULL,
      organization_id VARCHAR(64) NOT NULL,
      region VARCHAR(128) NOT NULL DEFAULT 'North America',
      rep_id VARCHAR(64) NOT NULL,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      role VARCHAR(128) NOT NULL,
      team_name VARCHAR(255) NOT NULL,
      branch_name VARCHAR(255) NOT NULL,
      deals_closed INTEGER NOT NULL DEFAULT 0 CHECK (deals_closed >= 0),
      quota_attainment INTEGER NOT NULL DEFAULT 0 CHECK (quota_attainment >= 0 AND quota_attainment <= 300),
      workload INTEGER NOT NULL DEFAULT 0 CHECK (workload >= 0 AND workload <= 100),
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      updated_by VARCHAR(128),
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (tenant_id, region, rep_id)
    );`,
    `CREATE INDEX IF NOT EXISTS idx_regional_rep_quotas_scope ON regional_rep_quotas (tenant_id, region, rep_id);`,
    `ALTER TABLE regional_rep_quotas ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE regional_rep_quotas FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_regional_rep_quotas ON regional_rep_quotas;`,
    `CREATE POLICY tenant_isolation_regional_rep_quotas ON regional_rep_quotas USING (COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')) IS NOT NULL AND tenant_id = COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), ''))) WITH CHECK (COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')) IS NOT NULL AND tenant_id = COALESCE(NULLIF(current_setting('app.current_tenant_id', true), ''), NULLIF(current_setting('app.tenant_id', true), '')));`,
    `ALTER TABLE crm_activities DROP CONSTRAINT IF EXISTS crm_activities_entity_type_check;`,
    `ALTER TABLE crm_activities ADD CONSTRAINT crm_activities_entity_type_check CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation', 'general'));`,
    `ALTER TABLE chatter_messages DROP CONSTRAINT IF EXISTS chatter_messages_entity_type_check;`,
    `ALTER TABLE chatter_messages ADD CONSTRAINT chatter_messages_entity_type_check CHECK (entity_type IN ('lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation', 'general'));`,
    `ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_data TEXT;`,
    `ALTER TABLE documents ADD COLUMN IF NOT EXISTS customer_id VARCHAR(64);`,
    `ALTER TABLE documents ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255);`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture TEXT;`,
    `ALTER TABLE tickets ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64);`,
    // Migration 034: Persistent User Smart App Dock Preferences
    `CREATE TABLE IF NOT EXISTS user_dock_preferences (
      tenant_id VARCHAR(128) NOT NULL,
      user_id VARCHAR(128) NOT NULL,
      recent_app_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
      cleared_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (tenant_id, user_id)
    );`,
    `CREATE INDEX IF NOT EXISTS idx_user_dock_preferences_lookup ON user_dock_preferences (tenant_id, user_id);`,
    `ALTER TABLE user_dock_preferences ENABLE ROW LEVEL SECURITY;`,
    `ALTER TABLE user_dock_preferences FORCE ROW LEVEL SECURITY;`,
    `DROP POLICY IF EXISTS tenant_isolation_user_dock_preferences ON user_dock_preferences;`,
    `CREATE POLICY tenant_isolation_user_dock_preferences ON user_dock_preferences USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true)) WITH CHECK (NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL AND tenant_id = current_setting('app.current_tenant_id', true));`,
  ];

  for (const stmt of embeddedStatements) {
    try {
      await pool.query(stmt);
    } catch (e: any) {
      console.warn('[MIGRATOR] Embedded DDL ensure warning:', e?.message || e);
    }
  }
}

export async function runMigrationDown(
  pool: pg.Pool,
  migrationsDir: string = MIGRATIONS_DIR
): Promise<string | null> {
  await ensureMigrationsTable(pool);
  const latest = await pool.query<{ version: string; name: string }>(
    'SELECT version, name FROM schema_migrations ORDER BY applied_at DESC, version DESC LIMIT 1'
  );
  if (latest.rows.length === 0) return null;

  const { version, name } = latest.rows[0];
  const baseName = normalizeMigrationName(name);
  const downPath = path.join(migrationsDir, `${baseName}.down.sql`);
  if (!fs.existsSync(downPath)) {
    throw new Error(`Down migration file not found: ${downPath}`);
  }

  const sql = fs.readFileSync(downPath, 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('DELETE FROM schema_migrations WHERE version = $1', [version]);
    await client.query('COMMIT');
    return baseName;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function getMigrationStatus(pool: pg.Pool, migrationsDir: string = MIGRATIONS_DIR) {
  await ensureMigrationsTable(pool);
  const applied = await pool.query<{ version: string; name: string; applied_at: string }>(
    'SELECT version, name, applied_at FROM schema_migrations ORDER BY applied_at, version'
  );
  const appliedByName = new Map(applied.rows.map((r) => [normalizeMigrationName(r.name), r]));
  const all = listUpMigrations(migrationsDir);
  return all.map((m) => {
    const rec = appliedByName.get(m.name);
    return {
      version: rec?.version || m.version,
      name: m.name,
      status: rec ? 'applied' : 'pending',
      appliedAt: rec?.applied_at || null,
    };
  });
}

export const DEFAULT_MIGRATION_ENV_FILE = path.resolve(__dirname, '../../.env.migration.local');

/**
 * Loads MIGRATION_DATABASE_URL exclusively from a migration-only env file (e.g., backend/.env.migration.local).
 * Never invoked by the API runtime process, and never overrides DATABASE_URL.
 */
export function loadMigrationOnlyEnv(
  envFilePath: string = DEFAULT_MIGRATION_ENV_FILE,
  targetEnv: Record<string, string | undefined> = process.env
): boolean {
  if (!fs.existsSync(envFilePath)) return false;
  const parsed = dotenv.parse(fs.readFileSync(envFilePath, 'utf8'));
  if (parsed.MIGRATION_DATABASE_URL && !targetEnv.MIGRATION_DATABASE_URL) {
    targetEnv.MIGRATION_DATABASE_URL = parsed.MIGRATION_DATABASE_URL;
    return true;
  }
  return false;
}

export function resolveMigrationConnection(rawEnv: Record<string, string | undefined> = process.env): {
  connectionString: string;
  source: 'MIGRATION_DATABASE_URL' | 'DATABASE_URL';
} {
  const migrationUrl = rawEnv.MIGRATION_DATABASE_URL?.trim();
  const runtimeUrl = rawEnv.DATABASE_URL?.trim();
  const source: 'MIGRATION_DATABASE_URL' | 'DATABASE_URL' = migrationUrl ? 'MIGRATION_DATABASE_URL' : 'DATABASE_URL';
  const connectionString = migrationUrl || runtimeUrl || '';

  if (!connectionString) {
    throw new Error(`Migration connection failed: ${source} is missing.`);
  }
  if (!connectionString.startsWith('postgres://') && !connectionString.startsWith('postgresql://')) {
    throw new Error(`Migration connection failed: ${source} must start with postgres:// or postgresql://.`);
  }
  return { connectionString, source };
}

// CLI entry point
const isDirect = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirect) {
  dotenv.config();
  loadMigrationOnlyEnv();
  const cmd = process.argv[2] || 'up';
  let resolved: { connectionString: string; source: 'MIGRATION_DATABASE_URL' | 'DATABASE_URL' };
  try {
    resolved = resolveMigrationConnection(process.env);
  } catch (err: any) {
    console.error(`CRITICAL: ${err.message}`);
    process.exit(1);
  }
  const { connectionString, source } = resolved;
  console.log(`[MIGRATOR] Using connection source: ${source}`);
  const isLocalDb = connectionString.includes('@localhost') || connectionString.includes('@127.0.0.1');
  const dbSslEnv = process.env.DB_SSL;
  const sslConfig =
    dbSslEnv === 'true' || (!isLocalDb && (process.env.NODE_ENV === 'production' || connectionString.includes('sslmode=require')))
      ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' }
      : undefined;
  const pool = new Pool({ connectionString, ...(sslConfig ? { ssl: sslConfig } : {}) });
  (async () => {
    try {
      if (cmd === 'up') {
        const res = await runMigrationsUp(pool);
        console.log('[MIGRATOR] Up complete:', res);
      } else if (cmd === 'down') {
        const reverted = await runMigrationDown(pool);
        console.log('[MIGRATOR] Down complete:', reverted || 'No migrations to revert');
      } else if (cmd === 'status') {
        const status = await getMigrationStatus(pool);
        console.table(status);
      } else {
        console.error(`Unknown migration command: ${cmd}. Use up | down | status.`);
        process.exit(1);
      }
    } catch (err) {
      console.error('[MIGRATOR] Error:', err);
      process.exit(1);
    } finally {
      await pool.end();
    }
  })();
}
