const { Pool } = require('pg');
require('dotenv').config({ path: 'backend/.env' });
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const r = await pool.query(`SELECT id, email, role, tenant_id, status FROM users ORDER BY role, email`);
  console.table(r.rows);
  await pool.end();
})();
