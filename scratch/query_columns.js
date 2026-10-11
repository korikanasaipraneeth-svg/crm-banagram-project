const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'orders'");
  console.log(res.rows);
  pool.end();
})();
