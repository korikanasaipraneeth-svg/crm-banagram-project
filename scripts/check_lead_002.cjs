const { pool } = require('../backend/dist/db/client.js');
async function run() {
  const res = await pool.query('SELECT id, name, organization_id, tenant_id FROM leads');
  console.log('All leads in DB:', res.rows);
  await pool.end();
}
run();
