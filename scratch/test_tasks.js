const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm'
});

(async () => {
  try {
    const res = await pool.query("SELECT * FROM tasks WHERE owner_id = 'u-liam'");
    console.log('Tasks:', res.rows.length);
  } catch (e) {
    console.error(e);
  } finally {
    pool.end();
  }
})();
