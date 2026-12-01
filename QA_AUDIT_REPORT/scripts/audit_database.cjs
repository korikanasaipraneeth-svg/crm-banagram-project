const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config({ path: 'backend/.env' });

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const report = {
    timestamp: new Date().toISOString(),
    connection: {
      currentUser: null,
      database: null,
      version: null,
      isSuperuser: null,
      bypassRls: null
    },
    tables: [],
    constraints: [],
    indexes: [],
    rlsPolicies: [],
    tableRlsFlags: [],
    orphanChecks: [],
    duplicateChecks: [],
    explainPlans: [],
    extensions: []
  };

  try {
    const info = await pool.query(`
      SELECT current_user, current_database(), version(),
             rolsuper, rolbypassrls
      FROM pg_roles WHERE rolname = current_user
    `);
    report.connection = info.rows[0];

    const ext = await pool.query(`SELECT extname, extversion FROM pg_extension ORDER BY extname`);
    report.extensions = ext.rows;

    const tablesRes = await pool.query(`
      SELECT t.table_name,
             (xpath('/row/cnt/text()', xml_forest(query_to_xml('SELECT count(*) AS cnt FROM ' || quote_ident(t.table_name), false, true, ''))))[1]::text::int AS row_count
      FROM information_schema.tables t
      WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
      ORDER BY t.table_name
    `).catch(async () => {
      const r = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`);
      const out = [];
      for (const row of r.rows) {
        try {
          const c = await pool.query(`SELECT count(*)::int AS cnt FROM "${row.table_name}"`);
          out.push({ table_name: row.table_name, row_count: c.rows[0].cnt });
        } catch (e) {
          out.push({ table_name: row.table_name, row_count: -1, error: e.message });
        }
      }
      return { rows: out };
    });
    report.tables = tablesRes.rows;

    const constraintsRes = await pool.query(`
      SELECT tc.table_name, tc.constraint_name, tc.constraint_type,
             kcu.column_name
      FROM information_schema.table_constraints tc
      LEFT JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.table_schema = 'public'
      ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name
    `);
    report.constraints = constraintsRes.rows;

    const indexesRes = await pool.query(`
      SELECT tablename, indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
      ORDER BY tablename, indexname
    `);
    report.indexes = indexesRes.rows;

    const rlsFlagsRes = await pool.query(`
      SELECT c.relname AS table_name,
             pg_get_userbyid(c.relowner) AS owner,
             c.relrowsecurity AS rls_enabled,
             c.relforcerowsecurity AS rls_forced
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY c.relname
    `);
    report.tableRlsFlags = rlsFlagsRes.rows;

    const policiesRes = await pool.query(`
      SELECT tablename, policyname, permissive, roles, cmd, qual, with_check
      FROM pg_policies
      WHERE schemaname = 'public'
      ORDER BY tablename, policyname
    `);
    report.rlsPolicies = policiesRes.rows;

    // Orphan & integrity checks (read-only)
    const orphanQueries = [
      { name: 'leads_without_valid_tenant', sql: `SELECT count(*)::int AS cnt FROM leads l LEFT JOIN tenants t ON l.tenant_id = t.id WHERE l.tenant_id IS NOT NULL AND t.id IS NULL` },
      { name: 'customers_without_valid_tenant', sql: `SELECT count(*)::int AS cnt FROM customers c LEFT JOIN tenants t ON c.tenant_id = t.id WHERE c.tenant_id IS NOT NULL AND t.id IS NULL` },
      { name: 'deals_without_valid_customer', sql: `SELECT count(*)::int AS cnt FROM deals d LEFT JOIN customers c ON d.customer_id = c.id WHERE d.customer_id IS NOT NULL AND c.id IS NULL` },
      { name: 'orders_without_valid_customer', sql: `SELECT count(*)::int AS cnt FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE o.customer_id IS NOT NULL AND c.id IS NULL` },
      { name: 'invoices_without_valid_customer', sql: `SELECT count(*)::int AS cnt FROM invoices i LEFT JOIN customers c ON i.customer_id = c.id WHERE i.customer_id IS NOT NULL AND c.id IS NULL` },
      { name: 'tasks_without_valid_assignee', sql: `SELECT count(*)::int AS cnt FROM tasks tk LEFT JOIN users u ON tk.assigned_to = u.id WHERE tk.assigned_to IS NOT NULL AND u.id IS NULL` },
      { name: 'tickets_without_valid_customer', sql: `SELECT count(*)::int AS cnt FROM tickets tk LEFT JOIN customers c ON tk.customer_id = c.id WHERE tk.customer_id IS NOT NULL AND c.id IS NULL` },
      { name: 'users_without_valid_org', sql: `SELECT count(*)::int AS cnt FROM users u LEFT JOIN organizations o ON u.organization_id = o.id WHERE u.organization_id IS NOT NULL AND o.id IS NULL` }
    ];
    for (const q of orphanQueries) {
      try {
        const r = await pool.query(q.sql);
        report.orphanChecks.push({ name: q.name, count: r.rows[0].cnt });
      } catch (e) {
        report.orphanChecks.push({ name: q.name, error: e.message });
      }
    }

    // Duplicate checks
    const dupQueries = [
      { name: 'duplicate_user_emails', sql: `SELECT lower(email) AS email, count(*)::int AS cnt FROM users GROUP BY lower(email) HAVING count(*) > 1` },
      { name: 'duplicate_customer_emails', sql: `SELECT tenant_id, lower(email) AS email, count(*)::int AS cnt FROM customers WHERE email IS NOT NULL GROUP BY tenant_id, lower(email) HAVING count(*) > 1` },
      { name: 'duplicate_lead_emails', sql: `SELECT tenant_id, lower(email) AS email, count(*)::int AS cnt FROM leads WHERE email IS NOT NULL GROUP BY tenant_id, lower(email) HAVING count(*) > 1` }
    ];
    for (const q of dupQueries) {
      try {
        const r = await pool.query(q.sql);
        report.duplicateChecks.push({ name: q.name, duplicates: r.rows });
      } catch (e) {
        report.duplicateChecks.push({ name: q.name, error: e.message });
      }
    }

    // EXPLAIN ANALYZE on core queries
    const explainTargets = [
      { name: 'leads_by_tenant', sql: `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM leads WHERE tenant_id = 'tenant-acme' ORDER BY created_at DESC LIMIT 20` },
      { name: 'customers_by_tenant', sql: `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM customers WHERE tenant_id = 'tenant-acme' ORDER BY created_at DESC LIMIT 20` },
      { name: 'deals_by_tenant_stage', sql: `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM deals WHERE tenant_id = 'tenant-acme' AND stage = 'Discovery'` },
      { name: 'users_by_email', sql: `EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM users WHERE email = 'diana.vance@arsp.internal'` }
    ];
    for (const q of explainTargets) {
      try {
        const r = await pool.query(q.sql);
        const plan = r.rows[0]['QUERY PLAN'][0];
        report.explainPlans.push({
          name: q.name,
          nodeType: plan.Plan['Node Type'],
          executionTimeMs: plan['Execution Time'],
          planningTimeMs: plan['Planning Time']
        });
      } catch (e) {
        report.explainPlans.push({ name: q.name, error: e.message });
      }
    }

    fs.writeFileSync('QA_AUDIT_REPORT/evidence/database_audit.json', JSON.stringify(report, null, 2));
    console.log('DB Audit Complete:', {
      user: report.connection.current_user,
      tables: report.tables.length,
      rlsTables: report.tableRlsFlags.filter(t => t.rls_enabled).length,
      rlsForcedTables: report.tableRlsFlags.filter(t => t.rls_forced).length,
      policies: report.rlsPolicies.length,
      indexes: report.indexes.length,
      extensions: report.extensions.map(e => `${e.extname}@${e.extversion}`)
    });
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error('DB Audit Error:', err);
  process.exit(1);
});
