const { Pool } = require('pg');

async function checkIndexes() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
  try {
    const res = await pool.query(`
      SELECT tablename, indexname, indexdef 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      ORDER BY tablename, indexname;
    `);
    console.log(`Discovered ${res.rows.length} indexes in database.`);
    const tables = new Set(res.rows.map(r => r.tablename));
    console.log(`Indexed tables: ${Array.from(tables).join(', ')}`);

    // Key indexes to check
    const requiredIndexes = [
      { table: 'customers', cols: ['tenant_id', 'created_at'] },
      { table: 'leads', cols: ['tenant_id', 'status', 'created_at'] },
      { table: 'deals', cols: ['tenant_id', 'stage', 'created_at'] },
      { table: 'audit_logs', cols: ['tenant_id', 'action', 'created_at'] },
      { table: 'events_outbox', cols: ['tenant_id', 'seq', 'created_at'] },
    ];

    console.log('\nAudit of critical query performance indexes:');
    for (const item of requiredIndexes) {
      const tableIndexes = res.rows.filter(r => r.tablename === item.table);
      console.log(`Table "${item.table}": ${tableIndexes.length} existing indexes`);
      tableIndexes.forEach(idx => console.log(`  - ${idx.indexname}: ${idx.indexdef}`));
    }

    await pool.end();
  } catch (err) {
    console.error('Error checking indexes:', err.message);
    await pool.end();
  }
}

checkIndexes();
