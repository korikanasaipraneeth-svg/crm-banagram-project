const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm'
});

(async () => {
  try {
    const resO = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'orders'");
    console.log('Orders columns:', resO.rows.map(r => r.column_name).join(', '));
    const resI = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'invoices'");
    console.log('Invoices columns:', resI.rows.map(r => r.column_name).join(', '));
  } catch (e) {
    console.error(e);
  } finally {
    pool.end();
  }
})();
