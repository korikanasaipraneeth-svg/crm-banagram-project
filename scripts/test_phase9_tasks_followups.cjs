/**
 * Phase 9 Test Suite: Tasks, Follow-ups, Reminders, Overdue Indicators & Multi-Tenant Boundaries (ISS-21)
 *
 * Verification Areas:
 * 1. Task Creation, Assignment & Delegation (Executive Tasks & Team Squad Delegation)
 * 2. Task Querying with Field Filtering (Assignee, Priority, Status)
 * 3. Due Date Handling & Dynamic Overdue Indicators (Tasks past due dynamically marked Overdue)
 * 4. Task Status Transitions (Pending -> In Progress -> Completed across Executive & Team Lead views)
 * 5. Follow-ups Lifecycle (Creation, Overdue calculation, Rescheduling with reason, Completion)
 * 6. Multi-Tenant Task & Follow-up Boundary Isolation (Cross-tenant mutation rejected with 403 CROSS_TENANT_VIOLATION)
 * 7. Customer Role Governance (Customer accounts blocked from internal task workflows with 403)
 */

const http = require('http');

const PORT = 5000;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

const TOKENS = {};

async function loginUser(key, email, password) {
  try {
    const res = await request('POST', '/api/v1/auth/login', { email, password });
    if (res.data && res.data.token) {
      TOKENS[key] = res.data.token;
      return res.data.token;
    }
  } catch (err) {
    console.error(`  [AUTH ERROR] Login error for ${key}:`, err.message);
  }
  return null;
}

function authHeader(key) {
  return TOKENS[key] ? { Authorization: `Bearer ${TOKENS[key]}` } : {};
}

async function runPhase9Tests() {
  console.log('======================================================================');
  console.log('  PHASE 9: TASKS, FOLLOW-UPS & REMINDERS TEST SUITE (ISS-21)');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Authenticate Actors
  console.log('--- Step 1: Authenticate Multi-Role Actors ---');
  await loginUser('salesExec', 'liam.c@acme.com', 'Password123!');
  assert(!!TOKENS.salesExec, 'Sales Executive (Liam Cooper) authenticated');

  await loginUser('teamLead', 'sarah.j@acme.com', 'Password123!');
  assert(!!TOKENS.teamLead, 'Team Lead (Sarah Jenkins) authenticated');

  await loginUser('salesManager', 'sales.mgr@acme.com', 'Password123!');
  assert(!!TOKENS.salesManager, 'Sales Manager (David Kim) authenticated');

  await loginUser('customer', 'rachel.green@vertextech.com', 'Password123!');
  assert(!!TOKENS.customer, 'Customer Account (Rachel Green) authenticated');

  await loginUser('otherTenantUser', 'test.user.123@example.com', 'Password123!');
  assert(!!TOKENS.otherTenantUser, 'Other Tenant User (org-muzpvo37-bris) authenticated');

  // 2. Executive Task Creation & Retrieval
  console.log('\n--- Step 2: Executive Task Creation & Retrieval ---');
  const createExecTaskRes = await request('POST', '/api/v1/executive/tasks', {
    title: 'Audit SOC-2 Security Package with Client CTO',
    description: 'Review technical security compliance items and deliver signed NDA.',
    priority: 'High',
    dueDate: '2026-11-20',
    relatedEntity: 'Apex Cloud Systems Inc.',
    relatedEntityType: 'Customer'
  }, authHeader('salesExec'));

  assert(createExecTaskRes.status === 201, 'POST /api/v1/executive/tasks returns 201 Created');
  const execTask = createExecTaskRes.data.data;
  assert(execTask && execTask.id, `Executive Task created with ID: ${execTask?.id}`);
  assert(execTask.priority === 'High', 'Task priority set to High');

  const getExecTasksRes = await request('GET', '/api/v1/executive/tasks', null, authHeader('salesExec'));
  assert(getExecTasksRes.status === 200, 'GET /api/v1/executive/tasks returns 200 OK');
  const execTasks = getExecTasksRes.data.data || [];
  assert(execTasks.some(t => t.id === execTask.id), 'Newly created task appears in Executive tasks list');

  // 3. Team Lead Squad Task Delegation
  console.log('\n--- Step 3: Team Lead Task Delegation to Sales Executive ---');
  const createTeamTaskRes = await request('POST', '/api/v1/team/tasks', {
    title: 'Executive Sponsor Prep Briefing',
    description: 'Prepare 1-pager briefing for VP of Sales before customer call.',
    assignedTo: 'Liam Cooper',
    assignedToId: 'u-liam',
    priority: 'Critical',
    dueDate: '2026-10-30',
    category: 'Follow-up'
  }, authHeader('teamLead'));

  assert(createTeamTaskRes.status === 201, 'POST /api/v1/team/tasks returns 201 Created');
  const teamTask = createTeamTaskRes.data.data;
  assert(teamTask && teamTask.id, `Team delegated task created with ID: ${teamTask?.id}`);

  // Verify task appears in Liam's executive task view
  const getLiamTasksRes = await request('GET', '/api/v1/executive/tasks', null, authHeader('salesExec'));
  assert(getLiamTasksRes.status === 200, 'Liam tasks query returns 200 OK');
  const liamTasks = getLiamTasksRes.data.data || [];
  assert(liamTasks.some(t => t.id === teamTask.id), 'Delegated squad task immediately visible in Liam Cooper executive workspace');

  // 4. Task Query with Filters
  console.log('\n--- Step 4: Team Task Querying with Field Filtering ---');
  const filterByPriorityRes = await request('GET', '/api/v1/team/tasks?priority=Critical', null, authHeader('teamLead'));
  assert(filterByPriorityRes.status === 200, 'GET /api/v1/team/tasks?priority=Critical returns 200 OK');
  const criticalTasks = filterByPriorityRes.data.data || [];
  assert(criticalTasks.length >= 1, `Filtered critical tasks returned (count: ${criticalTasks.length})`);
  assert(criticalTasks.every(t => t.priority === 'Critical'), 'All filtered tasks have priority = Critical');

  // 5. Dynamic Overdue Indicators
  console.log('\n--- Step 5: Dynamic Overdue Indicators for Past Due Tasks ---');
  const overdueTaskRes = await request('POST', '/api/v1/executive/tasks', {
    title: 'Urgent Past-Due Redline Review',
    description: 'Missed contract redline review touchpoint.',
    priority: 'High',
    dueDate: '2026-09-01', // Explicitly in the past
  }, authHeader('salesExec'));
  assert(overdueTaskRes.status === 201, 'Created past-due task');
  const overdueTask = overdueTaskRes.data.data;

  const getOverdueTasksRes = await request('GET', '/api/v1/executive/tasks', null, authHeader('salesExec'));
  const foundOverdue = (getOverdueTasksRes.data.data || []).find(t => t.id === overdueTask.id);
  assert(foundOverdue && foundOverdue.status === 'Overdue', `Task with past due date correctly computed as status: Overdue (actual: ${foundOverdue?.status})`);

  // 6. Task Status Mutations & Synchronization
  console.log('\n--- Step 6: Task Status Updates (Executive & Team Lead) ---');
  // Executive completes task
  const completeExecTaskRes = await request('PATCH', `/api/v1/executive/tasks/${execTask.id}/status`, {
    status: 'Completed'
  }, authHeader('salesExec'));
  assert(completeExecTaskRes.status === 200, 'Executive completed task status updated to Completed');

  // Team Lead updates delegated task status
  const updateTeamTaskRes = await request('PATCH', `/api/v1/team/tasks/${teamTask.id}/status`, {
    status: 'Completed'
  }, authHeader('teamLead'));
  assert(updateTeamTaskRes.status === 200, 'Team Lead updated task status to Completed');

  // 7. Follow-ups Management Lifecycle
  console.log('\n--- Step 7: Sales Follow-ups Lifecycle (Creation, Reschedule, Complete) ---');
  const getFollowupsBaseline = await request('GET', '/api/v1/sales/followups', null, authHeader('salesExec'));
  assert(getFollowupsBaseline.status === 200, 'GET /api/v1/sales/followups returns 200 OK');
  const followups = getFollowupsBaseline.data.data || [];
  assert(followups.length > 0, `Follow-ups retrieved (count: ${followups.length})`);

  // Verify dynamic overdue calculation on follow-ups
  const overdueFollowup = followups.find(f => f.id === 'flw-01');
  assert(overdueFollowup && overdueFollowup.status === 'OVERDUE', 'Past due follow-up flw-01 dynamically flagged OVERDUE');

  // Create new follow-up
  const createFollowupRes = await request('POST', '/api/v1/sales/followups', {
    customer: 'Apex Cloud Systems Inc.',
    contactPerson: 'David Chen',
    title: 'Quarterly Procurement Alignment Touchpoint',
    activityType: 'CALL',
    dueDate: '2026-11-15',
    priority: 'HIGH'
  }, authHeader('salesExec'));
  assert(createFollowupRes.status === 201, 'POST /api/v1/sales/followups returns 201 Created');
  const newFollowup = createFollowupRes.data.data;
  assert(newFollowup && newFollowup.id, `New follow-up created with ID: ${newFollowup?.id}`);

  // Reschedule follow-up
  const rescheduleRes = await request('PATCH', `/api/v1/sales/followups/${newFollowup.id}/reschedule`, {
    newDueDate: '2026-11-25',
    reason: 'Client requested reschedule due to internal budget freeze'
  }, authHeader('salesExec'));
  assert(rescheduleRes.status === 200, 'PATCH /api/v1/sales/followups/:id/reschedule returns 200 OK');
  assert(rescheduleRes.data.data?.dueDate === '2026-11-25', 'Follow-up due date updated');
  assert(rescheduleRes.data.data?.notes.includes('budget freeze'), 'Reschedule reason recorded in notes');

  // Reschedule without due date should fail with 400
  const invalidRescheduleRes = await request('PATCH', `/api/v1/sales/followups/${newFollowup.id}/reschedule`, {
    reason: 'Missing date'
  }, authHeader('salesExec'));
  assert(invalidRescheduleRes.status === 400, 'Reschedule without newDueDate rejected with 400 Bad Request');
  assert(invalidRescheduleRes.data.code === 'VALIDATION_ERROR', 'Error code is VALIDATION_ERROR');

  // Complete follow-up
  const completeFollowupRes = await request('PATCH', `/api/v1/sales/followups/${newFollowup.id}/complete`, {}, authHeader('salesExec'));
  assert(completeFollowupRes.status === 200, 'PATCH /api/v1/sales/followups/:id/complete returns 200 OK');
  assert(completeFollowupRes.data.data?.status === 'COMPLETED', 'Follow-up status transitioned to COMPLETED');

  // 8. Multi-Tenant Task & Follow-up Boundary Isolation
  console.log('\n--- Step 8: Multi-Tenant Boundary Protection on Tasks & Follow-ups ---');
  // Foreign tenant attempts to mutate Acme executive task
  const crossExecTaskRes = await request('PATCH', `/api/v1/executive/tasks/${execTask.id}/status`, {
    status: 'Completed'
  }, authHeader('otherTenantUser'));
  assert(crossExecTaskRes.status === 403, 'Cross-tenant Executive task mutation blocked with 403 Forbidden');
  assert(crossExecTaskRes.data.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');

  // Foreign tenant attempts to mutate Acme team task
  const crossTeamTaskRes = await request('PATCH', `/api/v1/team/tasks/${teamTask.id}/status`, {
    status: 'Completed'
  }, authHeader('otherTenantUser'));
  assert(crossTeamTaskRes.status === 403, 'Cross-tenant Team task mutation blocked with 403 Forbidden');
  assert(crossTeamTaskRes.data.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');

  // Foreign tenant attempts to complete Acme follow-up
  const crossFollowupRes = await request('PATCH', `/api/v1/sales/followups/${newFollowup.id}/complete`, {}, authHeader('otherTenantUser'));
  assert(crossFollowupRes.status === 403, 'Cross-tenant follow-up completion blocked with 403 Forbidden');
  assert(crossFollowupRes.data.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');

  // 9. Customer Role Governance
  console.log('\n--- Step 9: Customer Role Governance (Task Endpoints Forbidden) ---');
  const customerExecTasksRes = await request('GET', '/api/v1/executive/tasks', null, authHeader('customer'));
  assert(customerExecTasksRes.status === 403, 'Customer role blocked from Executive tasks with 403 Forbidden');

  const customerTeamTasksRes = await request('GET', '/api/v1/team/tasks', null, authHeader('customer'));
  assert(customerTeamTasksRes.status === 403, 'Customer role blocked from Team squad tasks with 403 Forbidden');

  const customerFollowupsRes = await request('GET', '/api/v1/sales/followups', null, authHeader('customer'));
  assert(customerFollowupsRes.status === 403, 'Customer role blocked from Sales follow-ups with 403 Forbidden');

  // Summary
  console.log('\n======================================================================');
  console.log(`  PHASE 9 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase9Tests().catch((err) => {
  console.error('Fatal Phase 9 test error:', err);
  process.exit(1);
});
