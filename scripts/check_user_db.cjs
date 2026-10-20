const { pool } = require('../backend/dist/db/client.js');
async function run() {
  const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', ['diana.vance@arsp.internal']);
  console.log('Query result rows count:', res.rows.length);
  if (res.rows.length > 0) {
    console.log('Row:', res.rows[0]);
  } else {
    const all = await pool.query('SELECT id, email FROM users');
    console.log('All users in DB:', all.rows);
  }
  await pool.end();
}
run();
