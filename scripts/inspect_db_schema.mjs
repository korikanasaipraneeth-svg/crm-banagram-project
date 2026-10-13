import { pool } from '../backend/dist/db/client.js';

async function main() {
  try {
    const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name");
    console.log('PostgreSQL Public Tables (' + res.rows.length + '):', res.rows.map(r => r.table_name));

    for (const table of res.rows.map(r => r.table_name)) {
      const colRes = await pool.query(
        "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position",
        [table]
      );
      console.log(`\nTable [${table}]:`, colRes.rows.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    }
  } catch (err) {
    console.error('DB inspection error:', err);
  } finally {
    await pool.end();
  }
}

main();
