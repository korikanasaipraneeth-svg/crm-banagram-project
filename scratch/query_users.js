const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  const res = await pool.query("SELECT id, email FROM users WHERE email = 'sales.exec@acme.com'");
  console.log(res.rows);
  pool.end();
})();
