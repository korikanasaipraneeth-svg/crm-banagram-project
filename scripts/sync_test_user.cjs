const { pool } = require('../backend/dist/db/client.js');
const { hashPassword } = require('../backend/dist/auth/crypto.js');

async function syncUsers() {
  const hash = hashPassword('Password123!');
  const res = await pool.query(
    'UPDATE users SET email = $1, name = $2, role = $3, password_hash = $4 WHERE id = $5',
    ['diana.vance@arsp.internal', 'Diana Vance', 'Platform Admin', hash, 'u-1']
  );
  console.log('Restored u-1 diana.vance@arsp.internal, rows updated:', res.rowCount);
  process.exit(0);
}

syncUsers().catch(e => { console.error(e); process.exit(1); });
