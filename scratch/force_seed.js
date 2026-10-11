const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  await pool.query(\`
    INSERT INTO orders (id, customer_id, organization_id, order_number, total_amount, status)
    VALUES ('ord-cust-101', 'cust-core-1', 'tenant-acme', 'ORD-2026-0941', 148000, 'Completed')
    ON CONFLICT DO NOTHING
  \`);
  await pool.query(\`
    INSERT INTO invoices (id, customer_id, organization_id, invoice_number, order_id, total_amount, paid_amount, balance_due, payment_status, status)
    VALUES ('inv-cust-101', 'cust-core-1', 'tenant-acme', 'INV-2026-0819', 'ord-cust-101', 148000, 0, 148000, 'Pending', 'Sent')
    ON CONFLICT DO NOTHING
  \`);
  console.log('Seeded successfully!');
  pool.end();
})();
