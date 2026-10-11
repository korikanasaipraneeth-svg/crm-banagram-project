const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm'
});

async function runRls() {
  await client.connect();
  console.log("Connected to PostgreSQL arsp_crm for RLS setup");

  const rlsScript = `
    -- Enable RLS on core tables
    ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
    ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
    ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
    ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
    ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;

    -- Create policies for LEADS
    DROP POLICY IF EXISTS tenant_isolation_leads ON leads;
    CREATE POLICY tenant_isolation_leads ON leads
      FOR ALL
      USING (tenant_id = current_setting('app.tenant_id', true));

    -- Create policies for CUSTOMERS
    DROP POLICY IF EXISTS tenant_isolation_customers ON customers;
    CREATE POLICY tenant_isolation_customers ON customers
      FOR ALL
      USING (tenant_id = current_setting('app.tenant_id', true));

    -- Create policies for OPPORTUNITIES
    DROP POLICY IF EXISTS tenant_isolation_opportunities ON opportunities;
    CREATE POLICY tenant_isolation_opportunities ON opportunities
      FOR ALL
      USING (tenant_id = current_setting('app.tenant_id', true));
      
    -- Create policies for TICKETS
    DROP POLICY IF EXISTS tenant_isolation_tickets ON tickets;
    CREATE POLICY tenant_isolation_tickets ON tickets
      FOR ALL
      USING (tenant_id = current_setting('app.tenant_id', true));
      
    -- Create policies for TIMELINE EVENTS
    DROP POLICY IF EXISTS tenant_isolation_timeline ON timeline_events;
    CREATE POLICY tenant_isolation_timeline ON timeline_events
      FOR ALL
      USING (tenant_id = current_setting('app.tenant_id', true));
  `;

  try {
    await client.query(rlsScript);
    console.log("RLS Policies created successfully.");
  } catch (e) {
    console.error("RLS creation error:", e);
  } finally {
    await client.end();
  }
}

runRls();
