const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:password@localhost:5432/arsp_crm' });

async function check() {
  for (const table of ['leads', 'customers', 'deals']) {
    const res = await pool.query(`SELECT COUNT(*) FROM ${table}`);
    console.log(`${table}: ${res.rows[0].count}`);
  }
  process.exit(0);
}
check();
