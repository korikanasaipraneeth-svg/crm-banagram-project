const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm'
});

async function run() {
  await client.connect();
  console.log("Connected to PostgreSQL arsp_crm");

  const schema = `
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    -- Core tables
    CREATE TABLE IF NOT EXISTS organizations (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tenants (
      id VARCHAR(255) PRIMARY KEY,
      organization_id UUID REFERENCES organizations(id),
      domain VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      tenant_id VARCHAR(255) REFERENCES tenants(id),
      email VARCHAR(255) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      role VARCHAR(128) NOT NULL,
      password_hash VARCHAR(255),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- CRM tables
    CREATE TABLE IF NOT EXISTS customers (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255),
      phone VARCHAR(255),
      company VARCHAR(255),
      status VARCHAR(128) DEFAULT 'active',
      owner_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS leads (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255),
      company VARCHAR(255),
      status VARCHAR(128) DEFAULT 'new',
      owner_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS opportunities (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      customer_id VARCHAR(255) REFERENCES customers(id),
      title VARCHAR(255) NOT NULL,
      value NUMERIC(15,2),
      stage VARCHAR(128) DEFAULT 'qualification',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS timeline_events (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      tenant_id VARCHAR(255) NOT NULL,
      entity_type VARCHAR(128) NOT NULL,
      entity_id VARCHAR(255) NOT NULL,
      event_type VARCHAR(128) NOT NULL,
      data JSONB,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id VARCHAR(255) PRIMARY KEY,
      tenant_id VARCHAR(255) NOT NULL,
      customer_id VARCHAR(255) REFERENCES customers(id),
      subject VARCHAR(255) NOT NULL,
      status VARCHAR(128) DEFAULT 'open',
      priority VARCHAR(128) DEFAULT 'medium',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  try {
    await client.query(schema);
    console.log("Schema created successfully.");
  } catch (e) {
    console.error("Schema creation error:", e);
  } finally {
    await client.end();
  }
}

run();
