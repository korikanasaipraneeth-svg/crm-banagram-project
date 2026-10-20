const { pool } = require('../backend/dist/db/client.js');

async function seed() {
  // 1. Diana Vance user
  await pool.query(`
    INSERT INTO users (id, email, name, first_name, last_name, role, organization_id, tenant_id, password_hash, status)
    VALUES ('u-1', 'diana.vance@arsp.internal', 'Diana Vance', 'Diana', 'Vance', 'Platform Admin', 'tenant-acme', 'tenant-acme', '$2b$10$abcdefghijklmnopqrstuvwxyz123456', 'Active')
    ON CONFLICT (id) DO UPDATE SET email = 'diana.vance@arsp.internal', status = 'Active', role = 'Platform Admin'
  `);

  // 1c. Arthur Pendelton user (Org Admin)
  await pool.query(`
    INSERT INTO users (id, email, name, first_name, last_name, role, organization_id, tenant_id, password_hash, status)
    VALUES ('u-2', 'arthur.p@acme.com', 'Arthur Pendelton', 'Arthur', 'Pendelton', 'Organization Admin', 'tenant-acme', 'tenant-acme', '$2b$10$abcdefghijklmnopqrstuvwxyz123456', 'Active')
    ON CONFLICT (id) DO UPDATE SET email = 'arthur.p@acme.com', status = 'Active', role = 'Organization Admin', organization_id = 'tenant-acme', tenant_id = 'tenant-acme'
  `);

  // 1b. Customer cust-acme-1
  await pool.query(`
    INSERT INTO customers (id, tenant_id, organization_id, name, email, phone, company, status, owner_id)
    VALUES ('cust-acme-1', 'tenant-acme', 'tenant-acme', 'FinTech Velocity Inc.', 'accounts@fintechvelocity.example.com', '+1 (555) 902-3341', 'FinTech Velocity Inc.', 'Active', 'u-1')
    ON CONFLICT (id) DO UPDATE SET name = 'FinTech Velocity Inc.', status = 'Active', tenant_id = 'tenant-acme', organization_id = 'tenant-acme'
  `);

  // 2. Active lead lead-003
  await pool.query(`
    INSERT INTO leads (id, organization_id, tenant_id, name, contact_person, email, phone, company, source, status, score)
    VALUES ('lead-003', 'tenant-acme', 'tenant-acme', 'Global Logistics Partner', 'John Miller', 'jmiller@globallog.com', '+1 (555) 789-0123', 'Acme Test Corp', 'Conference Partner', 'Qualified', 85)
    ON CONFLICT (id) DO UPDATE SET status = 'Qualified', organization_id = 'tenant-acme', tenant_id = 'tenant-acme'
  `);

  // 3. Product prod-02
  await pool.query(`
    INSERT INTO products (id, organization_id, tenant_id, name, sku, category, price, status)
    VALUES ('prod-02', 'tenant-acme', 'tenant-acme', 'Enterprise CRM Core Seat', 'SKU-CORE-100', 'Enterprise SaaS', 720.00, 'ACTIVE')
    ON CONFLICT (id) DO NOTHING
  `);

  // 4. Invoice inv-1791562385671
  await pool.query(`
    INSERT INTO invoices (id, organization_id, tenant_id, customer_id, amount, status, due_date)
    VALUES ('inv-1791562385671', 'tenant-acme', 'tenant-acme', 'cust-acme-1', 5000.00, 'UNPAID', CURRENT_DATE + 30)
    ON CONFLICT (id) DO NOTHING
  `);

  // 5. Ticket tkt-mv3bw502
  await pool.query(`
    INSERT INTO tickets (id, organization_id, tenant_id, customer_id, subject, priority, status)
    VALUES ('tkt-mv3bw502', 'tenant-acme', 'tenant-acme', 'cust-acme-1', 'Audit Validation Ticket', 'MEDIUM', 'OPEN')
    ON CONFLICT (id) DO NOTHING
  `);

  // 6. Document doc-001
  await pool.query(`
    INSERT INTO documents (id, organization_id, title, file_name, file_type, file_size)
    VALUES ('doc-001', 'tenant-acme', 'Enterprise Service Level Agreement', 'sla_2026.pdf', 'application/pdf', 1048576)
    ON CONFLICT (id) DO NOTHING
  `);

  // 7. Task task-101
  await pool.query(`
    INSERT INTO tasks (id, organization_id, tenant_id, title, status, priority, due_date)
    VALUES ('task-101', 'tenant-acme', 'tenant-acme', 'Audit Core Task', 'Active', 'High', CURRENT_DATE + 7)
    ON CONFLICT (id) DO UPDATE SET status = 'Active', title = 'Audit Core Task', organization_id = 'tenant-acme', tenant_id = 'tenant-acme'
  `);

  console.log('[SEED] Audit test entities seeded successfully into PostgreSQL!');
  await pool.end();
}

seed().catch(err => {
  console.error('[SEED ERROR]:', err);
  process.exit(1);
});
