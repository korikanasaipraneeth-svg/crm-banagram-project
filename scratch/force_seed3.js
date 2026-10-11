const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  await pool.query("INSERT INTO orders (id, customer_id, tenant_id, organization_id, total_amount, status) VALUES ('ord-cust-101', 'cust-core-1', 'tenant-acme', 'tenant-acme', 148000, 'Completed') ON CONFLICT DO NOTHING");
  await pool.query("INSERT INTO invoices (id, customer_id, tenant_id, organization_id, order_id, total_amount, paid_amount, status) VALUES ('inv-cust-101', 'cust-core-1', 'tenant-acme', 'tenant-acme', 'ord-cust-101', 148000, 0, 'Sent') ON CONFLICT DO NOTHING");
  console.log('Seeded successfully!');
  pool.end();
})();
