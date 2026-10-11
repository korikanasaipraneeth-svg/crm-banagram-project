const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  const res = await pool.query("SELECT * FROM orders WHERE customer_id = 'cust-core-1'");
  console.log('Orders:', res.rows);
  const invRes = await pool.query("SELECT * FROM invoices WHERE customer_id = 'cust-core-1'");
  console.log('Invoices:', invRes.rows);
  pool.end();
})();
