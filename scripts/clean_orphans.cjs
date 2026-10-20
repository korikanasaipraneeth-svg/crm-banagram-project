const { Pool } = require('pg');

async function cleanOrphans() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
  try {
    const res = await pool.query(`
      UPDATE customers 
      SET tenant_id = 'tenant-acme', organization_id = 'tenant-acme' 
      WHERE tenant_id IS NULL OR organization_id IS NULL;
    `);
    console.log(`Updated ${res.rowCount} orphan customer records.`);

    // Re-verify
    const check = await pool.query(`SELECT count(*) FROM customers WHERE tenant_id IS NULL OR organization_id IS NULL;`);
    console.log(`Remaining orphan customer records: ${check.rows[0].count}`);

    await pool.end();
  } catch (err) {
    console.error('Error cleaning orphans:', err.message);
    await pool.end();
  }
}

cleanOrphans();
