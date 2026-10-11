const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm'
});

(async () => {
  try {
    await pool.query(`INSERT INTO customers (id, tenant_id, organization_id, name, email, company, status, owner_id) 
                      VALUES ('cust-core-1', 'tenant-acme', 'tenant-acme', 'Core Customer', 'core@test.com', 'Core Inc', 'Active', 'u-liam') ON CONFLICT DO NOTHING`);
    await pool.query(`INSERT INTO deals (id, tenant_id, organization_id, customer_id, customer_name, title, value, stage, owner_id)
                      VALUES ('deal-core-1', 'tenant-acme', 'tenant-acme', 'cust-core-1', 'Core Inc', 'Core Deal', 100000, 'Discovery', 'u-liam') ON CONFLICT DO NOTHING`);
    console.log('Inserted deal-core-1');
  } catch (e) {
    console.error(e);
  } finally {
    pool.end();
  }
})();
