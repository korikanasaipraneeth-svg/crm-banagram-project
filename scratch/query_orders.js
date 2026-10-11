const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  const res = await pool.query("SELECT * FROM orders WHERE account_id = 'cust-acme-1'");
  console.log(res.rows);
  pool.end();
})();
