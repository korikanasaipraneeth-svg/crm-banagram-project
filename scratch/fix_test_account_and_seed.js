const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');
content = content.replace("const testAccountId = 'cust-core-1';", "const testAccountId = 'cust-acme-1';");
fs.writeFileSync(file, content);

const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });

(async () => {
  await pool.query("INSERT INTO customers (id, tenant_id, organization_id, name, industry, status) VALUES ('cust-acme-1', 'tenant-acme', 'tenant-acme', 'Acme Corp', 'Technology', 'Active') ON CONFLICT DO NOTHING");
  await pool.query("INSERT INTO orders (id, customer_id, tenant_id, organization_id, total_amount, status) VALUES ('ord-cust-102', 'cust-acme-1', 'tenant-acme', 'tenant-acme', 148000, 'Completed') ON CONFLICT DO NOTHING");
  await pool.query("INSERT INTO invoices (id, customer_id, tenant_id, organization_id, order_id, amount, status) VALUES ('inv-cust-102', 'cust-acme-1', 'tenant-acme', 'tenant-acme', 'ord-cust-102', 148000, 'Sent') ON CONFLICT DO NOTHING");
  console.log('Seeded successfully for cust-acme-1!');
  pool.end();
})();
