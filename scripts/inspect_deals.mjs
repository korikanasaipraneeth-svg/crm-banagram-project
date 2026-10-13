import { pool } from '../backend/dist/db/client.js';

async function main() {
  const r = await pool.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'deals'");
  console.log('Deals columns:', r.rows);
  await pool.end();
}

main().catch(console.error);
