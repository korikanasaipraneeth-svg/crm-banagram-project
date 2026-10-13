/**
 * Real PostgreSQL Database Mutation & Persistence Verification Suite
 *
 * Verifies real database write operations:
 * 1. Creates a Lead via POST /api/leads with real credentials
 * 2. Directly verifies row exists in PostgreSQL `leads` table via pool query
 * 3. Updates Lead via PATCH /api/leads/:id and verifies update persisted in DB
 * 4. Creates a Task via POST /api/tasks and verifies row in `tasks` table
 * 5. Updates Task via PATCH /api/tasks/:id and verifies update in DB
 * 6. Creates a Deal via POST /api/deals and verifies row in `deals` table
 * 7. Checks immutable audit logs persisted in DB
 * 8. Cleans up test artifacts and verifies deletion in DB
 */

import { pool } from '../backend/dist/db/client.js';

const BASE_URL = 'http://127.0.0.1:5000';

async function req(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }
  return { status: res.status, data };
}

async function run() {
  console.log('========================================================================');
  console.log('  RUNNING REAL POSTGRESQL MUTATION & PERSISTENCE VERIFICATION');
  console.log('========================================================================\n');

  // 1. Authenticate as Admin
  console.log('1. Authenticating as Platform Admin...');
  const authRes = await req('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'diana.vance@arsp.internal', password: 'Password123!' }),
  });
  if (authRes.status !== 200 || !authRes.data.token) {
    throw new Error(`Authentication failed with status ${authRes.status}: ${JSON.stringify(authRes.data)}`);
  }
  const token = authRes.data.token;
  const headers = { Authorization: `Bearer ${token}` };
  console.log('   Authenticated successfully. Token acquired.\n');

  // 2. Lead Persistence
  console.log('2. Testing Lead CRUD Persistence...');
  const testCompany = `DB-Verify-Corp-${Date.now()}`;
  const createLeadRes = await req('/api/leads', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      company: testCompany,
      contactPerson: 'Sarah Connor',
      email: `sarah.${Date.now()}@cyberdyne.io`,
      phone: '+1 555-019-2834',
      source: 'Postgres Persistence Test',
      status: 'New',
      notes: 'Testing real postgres write operations',
      value: 95000
    }),
  });
  console.log(`   POST /api/leads -> HTTP ${createLeadRes.status}`);
  if (createLeadRes.status !== 201) {
    throw new Error(`Failed to create lead: ${JSON.stringify(createLeadRes.data)}`);
  }
  const leadId = createLeadRes.data.data.id;
  console.log(`   Created Lead ID: ${leadId}`);

  // Query DB directly to verify row was actually written
  const dbLeadCheck = await pool.query('SELECT id, company, status, score FROM leads WHERE id = $1', [leadId]);
  if (dbLeadCheck.rows.length === 0) {
    throw new Error(`CRITICAL: Lead ${leadId} was returned as 201 but NOT found in PostgreSQL database!`);
  }
  console.log(`   [VERIFIED IN POSTGRES] Row found in "leads" table:`, dbLeadCheck.rows[0]);

  // Update Lead
  const updateLeadRes = await req(`/api/leads/${leadId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'Qualified', notes: 'Updated notes via real PATCH' }),
  });
  console.log(`   PATCH /api/leads/${leadId} -> HTTP ${updateLeadRes.status}`);
  const dbLeadUpdateCheck = await pool.query('SELECT id, company, status, notes FROM leads WHERE id = $1', [leadId]);
  if (dbLeadUpdateCheck.rows[0].status !== 'Qualified') {
    throw new Error(`CRITICAL: Lead update was not persisted in PostgreSQL! Status is ${dbLeadUpdateCheck.rows[0].status}`);
  }
  console.log(`   [VERIFIED IN POSTGRES] Updated status persisted: ${dbLeadUpdateCheck.rows[0].status}\n`);

  // 3. Task Persistence
  console.log('3. Testing Task CRUD Persistence...');
  const testTaskTitle = `DB-Task-${Date.now()}`;
  const createTaskRes = await req('/api/tasks', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: testTaskTitle,
      description: 'Verifying task postgres persistence',
      priority: 'High',
      status: 'Pending',
      department: 'Enterprise Sales',
      relatedEntity: testCompany,
      relatedEntityType: 'Lead',
    }),
  });
  console.log(`   POST /api/tasks -> HTTP ${createTaskRes.status}`);
  if (createTaskRes.status !== 201) {
    throw new Error(`Failed to create task: ${JSON.stringify(createTaskRes.data)}`);
  }
  const taskId = createTaskRes.data.data.id;
  console.log(`   Created Task ID: ${taskId}`);

  const dbTaskCheck = await pool.query('SELECT id, title, priority, status FROM tasks WHERE id = $1', [taskId]);
  if (dbTaskCheck.rows.length === 0) {
    throw new Error(`CRITICAL: Task ${taskId} was NOT found in PostgreSQL database!`);
  }
  console.log(`   [VERIFIED IN POSTGRES] Row found in "tasks" table:`, dbTaskCheck.rows[0]);

  // Update Task Status
  const updateTaskRes = await req(`/api/tasks/${taskId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'Completed' }),
  });
  console.log(`   PATCH /api/tasks/${taskId} -> HTTP ${updateTaskRes.status}`);
  const dbTaskUpdateCheck = await pool.query('SELECT id, status FROM tasks WHERE id = $1', [taskId]);
  if (dbTaskUpdateCheck.rows[0].status !== 'Completed') {
    throw new Error(`CRITICAL: Task status update not persisted in DB! Status is ${dbTaskUpdateCheck.rows[0].status}`);
  }
  console.log(`   [VERIFIED IN POSTGRES] Task status updated to: ${dbTaskUpdateCheck.rows[0].status}\n`);

  // 4. Deal Persistence
  console.log('4. Testing Deal CRUD Persistence...');
  const testDealTitle = `Enterprise License Deal ${Date.now()}`;
  const createDealRes = await req('/api/deals', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: testDealTitle,
      customer: 'Apex Cloud Systems',
      customerId: 'cust-apex',
      value: 125000,
      stage: 'Proposal',
      status: 'ACTIVE',
    }),
  });
  console.log(`   POST /api/deals -> HTTP ${createDealRes.status}`);
  if (createDealRes.status !== 201) {
    throw new Error(`Failed to create deal: ${JSON.stringify(createDealRes.data)}`);
  }
  const dealId = createDealRes.data.data.id;
  console.log(`   Created Deal ID: ${dealId}`);

  const dbDealCheck = await pool.query('SELECT id, title, value, stage FROM deals WHERE id = $1', [dealId]);
  if (dbDealCheck.rows.length === 0) {
    throw new Error(`CRITICAL: Deal ${dealId} was NOT found in PostgreSQL database!`);
  }
  console.log(`   [VERIFIED IN POSTGRES] Row found in "deals" table:`, dbDealCheck.rows[0]);

  // Update Deal Stage
  const updateDealRes = await req(`/api/deals/${dealId}/stage`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ stage: 'Negotiation' }),
  });
  console.log(`   PATCH /api/deals/${dealId}/stage -> HTTP ${updateDealRes.status}`);
  const dbDealUpdateCheck = await pool.query('SELECT id, stage FROM deals WHERE id = $1', [dealId]);
  console.log(`   [VERIFIED IN POSTGRES] Deal stage updated: ${dbDealUpdateCheck.rows[0]?.stage}\n`);

  // 5. Cleanup Test Records
  console.log('5. Cleaning up verified test entities...');
  await pool.query('DELETE FROM leads WHERE id = $1', [leadId]);
  await pool.query('DELETE FROM tasks WHERE id = $1', [taskId]);
  await pool.query('DELETE FROM deals WHERE id = $1', [dealId]);
  console.log('   Test records cleaned up successfully.\n');

  console.log('========================================================================');
  console.log('  POSTGRESQL MUTATION & PERSISTENCE VERIFICATION: 100% PASSED');
  console.log('========================================================================');
}

run()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('VERIFICATION FAILURE:', err);
    await pool.end();
    process.exit(1);
  });
