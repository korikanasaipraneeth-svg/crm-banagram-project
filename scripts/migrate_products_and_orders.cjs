const { Pool } = require('pg');

async function migrate() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm',
  });

  try {
    console.log('[Migration] Applying schema updates...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(64) PRIMARY KEY,
        organization_id VARCHAR(64) DEFAULT 'tenant-acme',
        tenant_id VARCHAR(64) DEFAULT 'tenant-acme',
        name VARCHAR(255) NOT NULL,
        code VARCHAR(64),
        sku VARCHAR(64),
        category VARCHAR(128) DEFAULT 'Enterprise',
        price NUMERIC(15, 2) DEFAULT 0,
        billing_frequency VARCHAR(64) DEFAULT 'Annual',
        billing_period VARCHAR(64) DEFAULT 'Monthly',
        status VARCHAR(32) DEFAULT 'ACTIVE',
        features JSONB,
        stock VARCHAR(64) DEFAULT 'Unlimited',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE orders ADD COLUMN IF NOT EXISTS deal_id VARCHAR(64);

      INSERT INTO products (id, organization_id, tenant_id, name, sku, category, price, billing_frequency, billing_period, status)
      VALUES 
        ('prod-01', 'tenant-acme', 'tenant-acme', 'ARSP Enterprise CRM Core Seat', 'ARSP-CRM-SEAT', 'SaaS Subscriptions', 120, 'Annual', 'Monthly', 'ACTIVE'),
        ('prod-02', 'tenant-acme', 'tenant-acme', 'Autonomous Agent Swarm Orchestrator', 'ARSP-AI-SWARM', 'Autonomous AI Engines', 1500, 'Annual', 'Monthly', 'ACTIVE')
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('[Migration] Migration executed successfully.');
  } catch (err) {
    console.error('[Migration] Failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
