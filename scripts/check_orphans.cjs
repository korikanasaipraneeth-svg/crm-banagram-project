const { Pool } = require('pg');

async function checkAllOrphans() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
  try {
    const res = await pool.query(`
      SELECT table_name 
      FROM information_schema.columns 
      WHERE column_name = 'tenant_id' AND table_schema = 'public'
      ORDER BY table_name;
    `);

    let totalOrphans = 0;
    console.log(`Checking ${res.rows.length} tables with tenant_id column:`);
    for (const r of res.rows) {
      const cnt = await pool.query(`SELECT COUNT(*) FROM "${r.table_name}" WHERE tenant_id IS NULL OR tenant_id = '';`);
      const count = parseInt(cnt.rows[0].count, 10);
      totalOrphans += count;
      console.log(`  - ${r.table_name}: ${count} orphans`);
    }

    console.log(`\nTotal orphan records across all tenant tables: ${totalOrphans}`);
    await pool.end();
    return totalOrphans;
  } catch (err) {
    console.error('Error checking orphans:', err.message);
    await pool.end();
    return -1;
  }
}

if (require.main === module) {
  checkAllOrphans().then(count => {
    process.exit(count === 0 ? 0 : 1);
  });
}

module.exports = { checkAllOrphans };
