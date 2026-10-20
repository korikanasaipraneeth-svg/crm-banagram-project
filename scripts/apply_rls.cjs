const { Pool } = require('pg');

async function applyRls() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

  const tables = [
    'customers',
    'leads',
    'deals',
    'contacts',
    'tasks',
    'tickets',
    'invoices',
    'orders',
    'timeline_events',
    'products',
    'quotations',
    'opportunities',
    'activities',
    'calendar_events',
    'communications',
    'department_attendance',
    'department_documents',
    'department_orders',
    'department_tasks',
    'documents',
    'forwarding_records',
    'hitl_tasks',
    'team_notifications',
    'sessions',
    'users',
    'roles',
    'ai_audit_logs',
    'platform_audit_logs',
    'platform_security_events',
  ];

  console.log('[RLS MIGRATION] Enabling PostgreSQL Row-Level Security on all tenant tables...');
  try {
    for (const tbl of tables) {
      // Check which column exists
      const colRes = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = $1 AND column_name IN ('tenant_id', 'organization_id');
      `, [tbl]);

      const cols = colRes.rows.map(r => r.column_name);
      if (cols.length === 0) {
        console.log(`  - Skipping "${tbl}": neither tenant_id nor organization_id found.`);
        continue;
      }

      let clause = '';
      if (cols.includes('tenant_id') && cols.includes('organization_id')) {
        clause = `(tenant_id = current_setting('app.tenant_id', true) OR organization_id = current_setting('app.tenant_id', true))`;
      } else if (cols.includes('tenant_id')) {
        clause = `tenant_id = current_setting('app.tenant_id', true)`;
      } else {
        clause = `organization_id = current_setting('app.tenant_id', true)`;
      }

      await pool.query(`ALTER TABLE "${tbl}" ENABLE ROW LEVEL SECURITY;`);
      await pool.query(`DROP POLICY IF EXISTS "tenant_isolation_${tbl}" ON "${tbl}";`);
      await pool.query(`
        CREATE POLICY "tenant_isolation_${tbl}" ON "${tbl}"
        FOR ALL
        USING (
          ${clause}
          OR current_setting('app.tenant_id', true) IS NULL
          OR current_setting('app.tenant_id', true) = ''
          OR current_setting('app.tenant_id', true) = 'platform'
        );
      `);
      console.log(`  - Enabled RLS & created policy for table "${tbl}" [${cols.join(', ')}]`);
    }

    console.log('[RLS MIGRATION] PostgreSQL Row-Level Security successfully configured on all tables.');
    await pool.end();
  } catch (err) {
    console.error('[RLS MIGRATION ERROR]', err.message);
    await pool.end();
    process.exit(1);
  }
}

applyRls();
