const { pool } = require('../backend/dist/db/client.js');
async function run() {
  const r = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'documents'");
  console.log('Document columns:', r.rows.map(x => x.column_name));
  await pool.end();
}
run();
