const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm'
});

async function runSchemaSetup() {
  await client.connect();
  console.log("Connected. Creating missing tables...");

  const sql = `
    -- TASKS
    CREATE TABLE IF NOT EXISTS tasks (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      due_date TIMESTAMP,
      priority VARCHAR(50) DEFAULT 'Medium',
      status VARCHAR(50) DEFAULT 'Pending',
      owner_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE tasks FORCE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS tenant_isolation_tasks ON tasks;
    CREATE POLICY tenant_isolation_tasks ON tasks FOR ALL USING (tenant_id = current_setting('app.tenant_id', true));

    -- QUOTATIONS
    CREATE TABLE IF NOT EXISTS quotations (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      customer_id VARCHAR(255) REFERENCES customers(id),
      title VARCHAR(255) NOT NULL,
      total_amount NUMERIC(15,2),
      discount_pct NUMERIC(5,2),
      status VARCHAR(50) DEFAULT 'Draft',
      valid_until TIMESTAMP,
      owner_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE quotations FORCE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS tenant_isolation_quotations ON quotations;
    CREATE POLICY tenant_isolation_quotations ON quotations FOR ALL USING (tenant_id = current_setting('app.tenant_id', true));

    -- ORDERS
    CREATE TABLE IF NOT EXISTS orders (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      customer_id VARCHAR(255) REFERENCES customers(id),
      total_amount NUMERIC(15,2),
      status VARCHAR(50) DEFAULT 'Pending',
      owner_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE orders FORCE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS tenant_isolation_orders ON orders;
    CREATE POLICY tenant_isolation_orders ON orders FOR ALL USING (tenant_id = current_setting('app.tenant_id', true));

    -- INVOICES
    CREATE TABLE IF NOT EXISTS invoices (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      order_id VARCHAR(255) REFERENCES orders(id),
      customer_id VARCHAR(255) REFERENCES customers(id),
      amount NUMERIC(15,2),
      status VARCHAR(50) DEFAULT 'Unpaid',
      due_date TIMESTAMP,
      owner_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE invoices FORCE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS tenant_isolation_invoices ON invoices;
    CREATE POLICY tenant_isolation_invoices ON invoices FOR ALL USING (tenant_id = current_setting('app.tenant_id', true));
    
    -- TICKETS
    -- Ensure Tickets has RLS and force (already exists but enforcing)
    ALTER TABLE tickets FORCE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS tenant_isolation_tickets ON tickets;
    CREATE POLICY tenant_isolation_tickets ON tickets FOR ALL USING (tenant_id = current_setting('app.tenant_id', true));
  `;

  try {
    await client.query(sql);
    console.log("Tables created and RLS enforced.");
  } catch(e) {
    console.error("Error creating tables:", e);
  } finally {
    await client.end();
  }
}

runSchemaSetup();
