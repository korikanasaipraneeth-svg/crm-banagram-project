const { Pool } = require('pg');

async function applyIndexes() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON customers (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_leads_tenant_id ON leads (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_deals_tenant_id ON deals (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_contacts_tenant_id ON contacts (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_tasks_tenant_id ON tasks (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_tickets_tenant_id ON tickets (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_invoices_tenant_id ON invoices (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_orders_tenant_id ON orders (tenant_id);',
    'CREATE INDEX IF NOT EXISTS idx_leads_status ON leads (status);',
    'CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals (stage);',
    'CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);',
    'CREATE INDEX IF NOT EXISTS idx_deals_created_at ON deals (created_at DESC);',
    'CREATE INDEX IF NOT EXISTS idx_timeline_events_entity ON timeline_events (tenant_id, entity_type, entity_id);',
  ];

  console.log('[INDEX MIGRATION] Applying performance indexes...');
  try {
    for (const sql of indexes) {
      await pool.query(sql);
      console.log(`  - Applied: ${sql.split(' ')[5]}`);
    }
    console.log('[INDEX MIGRATION] All performance indexes successfully created.');
    await pool.end();
  } catch (err) {
    console.error('[INDEX MIGRATION ERROR]', err.message);
    await pool.end();
    process.exit(1);
  }
}

applyIndexes();
