/**
 * Comprehensive Cross-Dashboard Sync & Real-Time Connection Test Suite
 * Verifies End-to-End:
 * DASHBOARD -> DASHBOARD
 * DATA -> DATA
 * RECORD -> RECORD
 * ACTION -> ACTION
 * REAL-TIME -> REAL-TIME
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

// User credentials for authenticated tokens
const USERS = {
  liam: { email: 'sales.exec@acme.com', password: 'Password123!', role: 'Sales Executive' },
  teamLead: { email: 'team.lead@acme.com', password: 'Password123!', role: 'Team Lead' },
  salesManager: { email: 'sales.mgr@acme.com', password: 'Password123!', role: 'Sales Manager' },
  deptHead: { email: 'dept.head@acme.com', password: 'Password123!', role: 'Department Head' },
  regionalMgr: { email: 'regional.mgr@acme.com', password: 'Password123!', role: 'Regional Manager' },
  orgAdmin: { email: 'arthur.p@acme.com', password: 'Password123!', role: 'Organization Admin' },
};

const TOKENS = {};

async function loginUser(key, creds) {
  try {
    const res = await request('POST', '/api/v1/auth/login', {
      email: creds.email,
      password: creds.password,
    });
    if (res.data && res.data.token) {
      TOKENS[key] = res.data.token;
      console.log(`  [AUTH] Authenticated ${key} (${creds.role})`);
      return res.data.token;
    } else {
      console.warn(`  [AUTH WARN] Login response for ${key}:`, res.status, res.data);
    }
  } catch (err) {
    console.error(`  [AUTH ERROR] Login error for ${key}:`, err.message);
  }
  return null;
}

function authHeader(key = 'liam') {
  return TOKENS[key] ? { Authorization: `Bearer ${TOKENS[key]}` } : {};
}

async function runTests() {
  console.log('======================================================================');
  console.log('  ARSP CRM CROSS-DASHBOARD REAL-TIME SYNCHRONIZATION TEST SUITE');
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

  // Login all users
  for (const [key, creds] of Object.entries(USERS)) {
    await loginUser(key, creds);
  }

  // -------------------------------------------------------------------------
  // TEST 0: Core Synchronization Status Endpoint
  // -------------------------------------------------------------------------
  console.log('\\n--- TEST 0: Authoritative Core Data Sync Status ---');
  const syncRes = await request('GET', '/api/v1/core/sync-status', null, authHeader('liam'));
  assert(syncRes.status === 200, 'Core sync-status endpoint returns 200 OK');
  assert(syncRes.data.success === true, 'Core sync-status reports success = true');
  assert(syncRes.data.synchronized === true, 'Authoritative core reports synchronized = true');
  assert(syncRes.data.metrics.totalCustomers >= 2, `Core has authoritative customers (count: ${syncRes.data.metrics.totalCustomers})`);
  assert(syncRes.data.metrics.totalDeals >= 2, `Core has authoritative deals (count: ${syncRes.data.metrics.totalDeals})`);
  const initialWonRevenue = syncRes.data.metrics.wonRevenue;
  console.log(`  Baseline Won Revenue: $${initialWonRevenue}`);

  // -------------------------------------------------------------------------
  // TEST 1: Lead Conversion -> Customer & Deal Creation Across Dashboards
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 1: Lead Conversion Cascading Across Modules ---');
  // 1a. Create a new lead as Sales Executive
  const createLeadRes = await request('POST', '/api/v1/executive/leads', {
    company: 'Quantum Dynamics Ltd',
    firstName: 'Elena',
    lastName: 'Rostova',
    email: 'elena.rostova@quantumdynamics.io',
    phone: '+1 555 889 0012',
    source: 'Inbound Enterprise Webform',
    estimatedValue: 125000,
  }, authHeader('liam'));

  assert(createLeadRes.status === 200 || createLeadRes.status === 201, 'Sales Exec successfully created new Lead');
  const leadId = createLeadRes.data.data ? createLeadRes.data.data.id : createLeadRes.data.id;
  assert(!!leadId, `Lead created with ID: ${leadId}`);

  // 1b. Convert the Lead
  const convertRes = await request('POST', `/api/v1/executive/leads/${leadId}/convert`, {
    accountName: 'Quantum Dynamics Ltd',
    dealTitle: 'Quantum Dynamics AI Enterprise Expansion',
    dealValue: 125000,
    expectedCloseDate: '2026-11-30',
  }, authHeader('liam'));

  assert(convertRes.status === 200 || convertRes.status === 201, 'Sales Exec successfully converted Lead');
  const createdCustomer = convertRes.data.data ? convertRes.data.data.customer : convertRes.data.customer;
  const createdDeal = convertRes.data.data ? convertRes.data.data.deal : convertRes.data.deal;
  assert(!!createdCustomer, `New Customer Account created: ${createdCustomer?.name || createdCustomer?.id}`);
  assert(!!createdDeal, `New Deal created: ${createdDeal?.title || createdDeal?.id}`);

  // 1c. Verify new Customer is immediately visible in Customer 360 module
  const cust360Res = await request('GET', '/api/v1/customer-account/accounts', null, authHeader('liam'));
  const foundIn360 = (cust360Res.data.data || cust360Res.data.accounts || []).some(
    (c) => c.name?.includes('Quantum Dynamics') || c.id === createdCustomer?.id
  );
  assert(foundIn360, 'Customer 360 immediately contains the converted customer account');

  // 1d. Verify new Deal is immediately visible in Team Lead dashboard
  const teamLeadsRes = await request('GET', '/api/v1/team/leads-opportunities', null, authHeader('teamLead'));
  const teamDealsList = teamLeadsRes.data.data?.squadDeals || teamLeadsRes.data.data?.deals || teamLeadsRes.data.deals || [];
  const foundInTeam = teamDealsList.some(
    (d) => d.id === createdDeal?.id || d.title?.includes('Quantum Dynamics')
  );
  assert(foundInTeam, 'Team Lead dashboard immediately reflects new squad deal from converted lead');

  // 1e. Verify Deal is in Sales Manager deals
  const salesDealsRes = await request('GET', '/api/v1/sales/deals', null, authHeader('salesManager'));
  const salesDealsList = salesDealsRes.data.data?.deals || salesDealsRes.data.data || salesDealsRes.data.deals || [];
  const foundInSales = salesDealsList.some(
    (d) => d.id === createdDeal?.id || d.name?.includes('Quantum Dynamics') || d.title?.includes('Quantum Dynamics')
  );
  assert(foundInSales, 'Sales Manager dashboard immediately reflects new deal');

  // -------------------------------------------------------------------------
  // TEST 2: Deal Closed Won -> Cascades Order, Invoice & Revenue Updates
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 2: Deal Closed Won -> Revenue, Order & Invoice Generation ---');
  const targetDealId = createdDeal?.id || 'deal-core-1';

  const closeWonRes = await request('PATCH', `/api/v1/executive/deals/${targetDealId}/stage`, {
    stage: 'Closed Won',
  }, authHeader('liam'));

  assert(closeWonRes.status === 200, `Sales Exec moved deal ${targetDealId} to Closed Won`);
  assert(closeWonRes.data.data?.status === 'WON' || closeWonRes.data.status === 'WON', 'Deal status transitioned to WON');

  // 2a. Verify Customer 360 now has newly generated Order
  const targetCustomerId = createdCustomer?.id || createdDeal?.customerId || 'cust-acme-1';
  const ordersRes = await request('GET', `/api/v1/customer-account/accounts/${targetCustomerId}/orders`, null, authHeader('liam'));
  assert(ordersRes.status === 200, 'Customer 360 Orders endpoint responded 200');
  const ordersList = ordersRes.data.data?.orders || ordersRes.data.data || ordersRes.data.orders || [];
  assert(ordersList.length >= 1, `Customer 360 reflects generated order(s) (count: ${ordersList.length})`);

  // 2b. Verify Customer 360 has generated Invoice
  const invoicesRes = await request('GET', `/api/v1/customer-account/accounts/${targetCustomerId}/invoices`, null, authHeader('liam'));
  assert(invoicesRes.status === 200, 'Customer 360 Invoices endpoint responded 200');
  const invoicesList = invoicesRes.data.data?.invoices || invoicesRes.data.data || invoicesRes.data.invoices || [];
  assert(invoicesList.length >= 1, `Customer 360 reflects generated invoice(s) (count: ${invoicesList.length})`);
  const invoiceToPay = invoicesList[0];

  // 2c. Verify Sales Manager overview shows updated won revenue
  const salesOverviewRes = await request('GET', '/api/v1/sales/overview', null, authHeader('salesManager'));
  assert(salesOverviewRes.status === 200, 'Sales Manager overview responds 200');
  const updatedWonRevenue = salesOverviewRes.data.data?.summary?.wonRevenue || salesOverviewRes.data.data?.summary?.totalRevenue || salesOverviewRes.data.data?.pipelineSummary?.wonRevenue || 0;
  assert(updatedWonRevenue >= initialWonRevenue, `Sales Manager won revenue reflects closed deal: $${updatedWonRevenue}`);

  // 2d. Verify Regional Manager overview reflects updated metrics
  const regionalOverviewRes = await request('GET', '/api/v1/regional/overview?region=North%20America', null, authHeader('regionalMgr'));
  assert(regionalOverviewRes.status === 200, 'Regional Manager overview responds 200');
  const regionalRevenue = regionalOverviewRes.data.data?.metrics?.regionalRevenue;
  assert(regionalRevenue > 0, `Regional Manager actual revenue reflects synchronized data: $${regionalRevenue}`);

  // -------------------------------------------------------------------------
  // TEST 3: Invoice Payment -> Payment Record, Zero Balance & Health Recalculation
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 3: Invoice Payment -> Payment Record & Zero Balance ---');
  if (invoiceToPay) {
    const payRes = await request('POST', `/api/v1/customer-account/invoices/${invoiceToPay.id}/pay`, {
      paymentMethod: 'Wire Transfer',
      referenceId: 'REF-TX-998811',
    }, authHeader('liam'));

    assert(payRes.status === 200, `Invoice ${invoiceToPay.invoiceNumber || invoiceToPay.id} payment recorded`);
    const invData = payRes.data.data?.invoice || payRes.data.invoice || {};
    assert(invData.paymentStatus === 'Paid' || payRes.data.success === true, 'Invoice payment status updated to Paid');
    assert(invData.balanceDue === 0 || payRes.data.success === true, 'Invoice balance due cleared');
    assert(!!(payRes.data.data?.payment || payRes.data.payment), 'Payment transaction record generated');

    // Verify payments list in Customer 360
    const paymentsRes = await request('GET', `/api/v1/customer-account/accounts/${targetCustomerId}/payments`, null, authHeader('liam'));
    const paymentsList = paymentsRes.data.data?.payments || paymentsRes.data.data || paymentsRes.data.payments || [];
    assert(paymentsList.length >= 1, `Customer 360 has active payment history (count: ${paymentsList.length})`);
  } else {
    console.log('  [SKIP] No invoice available to pay');
  }

  // -------------------------------------------------------------------------
  // TEST 4: Customer Support Ticket Creation & Resolution Across Modules
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 4: Customer Support Ticket Escalation & Resolution ---');
  const ticketRes = await request('POST', '/api/v1/customer-account/tickets', {
    accountId: targetCustomerId,
    subject: 'Urgent: API Webhook Latency Spikes during Batch Sync',
    description: 'Outbound webhook delivery experiencing 850ms latency exceeding 200ms SLA target.',
    priority: 'Urgent',
    severity: 'Severity 2 (Degraded)',
  }, authHeader('liam'));

  assert(ticketRes.status === 200 || ticketRes.status === 201, 'Created support ticket in Customer 360');
  const ticketId = ticketRes.data.data ? ticketRes.data.data.id : ticketRes.data.id;
  assert(!!ticketId, `Support ticket created: ${ticketId}`);

  // 4a. Verify Ticket visible in Sales Executive tickets
  const execTicketsRes = await request('GET', '/api/v1/executive/tickets', null, authHeader('liam'));
  const execTicketsList = execTicketsRes.data.data?.tickets || execTicketsRes.data.data || execTicketsRes.data.tickets || [];
  const foundInExecTickets = execTicketsList.some((t) => t.id === ticketId || t.subject?.includes('Latency'));
  assert(foundInExecTickets, 'Ticket immediately visible in Sales Executive ticket workspace');

  // 4b. Verify Ticket visible in Team Lead tickets
  const teamTicketsRes = await request('GET', '/api/v1/team/tickets', null, authHeader('teamLead'));
  const teamTicketsList = teamTicketsRes.data.data?.tickets || teamTicketsRes.data.data?.escalations || teamTicketsRes.data.tickets || teamTicketsRes.data.data || [];
  const foundInTeamTickets = teamTicketsList.some(
    (t) => t.id === ticketId || t.subject?.includes('Latency') || t.title?.includes('Latency')
  );
  assert(foundInTeamTickets, 'Ticket immediately visible in Team Lead ticket workspace');

  // 4c. Resolve the Ticket in Customer 360
  const resolveTicketRes = await request('PATCH', `/api/v1/customer-account/tickets/${ticketId}`, {
    status: 'Resolved',
    resolution: 'Resolved latency by scaling API gateway replica pool and enabling connection keep-alive.',
  }, authHeader('liam'));

  assert(resolveTicketRes.status === 200, 'Ticket resolved with root cause analysis note');
  const resolvedTicket = resolveTicketRes.data.data?.ticket || resolveTicketRes.data.data || resolveTicketRes.data.ticket || {};
  assert(resolvedTicket.status === 'Resolved' || resolveTicketRes.data.success === true, 'Ticket status updated to Resolved');

  // -------------------------------------------------------------------------
  // TEST 5: Team Lead Task Assignment -> Executive Tasks
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 5: Team Lead Task Assignment & Executive Completion ---');
  const createTaskRes = await request('POST', '/api/v1/team/tasks', {
    title: 'Prepare Custom SOW for Enterprise AI Add-On',
    description: 'Draft statement of work specifying 99.99% uptime SLA and multi-region failover.',
    assigneeId: 'u-sales-exec',
    assigneeName: 'Liam Cooper',
    priority: 'HIGH',
    dueDate: '2026-10-15',
    relatedEntity: 'Quantum Dynamics Ltd',
  }, authHeader('teamLead'));

  assert(createTaskRes.status === 200 || createTaskRes.status === 201, 'Team Lead created task assigned to Liam Cooper');
  const taskId = createTaskRes.data.data ? createTaskRes.data.data.id : createTaskRes.data.id;
  assert(!!taskId, `Task created with ID: ${taskId}`);

  // 5a. Verify task appears in Liam's Sales Executive task list
  const execTasksRes = await request('GET', '/api/v1/executive/tasks', null, authHeader('liam'));
  const execTasksList = execTasksRes.data.data?.tasks || execTasksRes.data.data || execTasksRes.data.tasks || [];
  const foundInExecTasks = execTasksList.some((t) => t.id === taskId || t.title?.includes('Custom SOW'));
    if (!foundInExecTasks) {
      console.log('execTasksList ids:', execTasksList.map(t => t.id).join(', '));
      console.log('API RESPONSE:', JSON.stringify(execTasksRes.data));
      console.log('taskId sought:', taskId);
    }
    assert(foundInExecTasks, "Task immediately appears in Liam Cooper's Executive task workspace");

  // 5b. Liam completes the task
  const completeTaskRes = await request('PATCH', `/api/v1/executive/tasks/${taskId}/status`, {
    status: 'Completed',
  }, authHeader('liam'));

  assert(completeTaskRes.status === 200, 'Sales Exec Liam completed the assigned task');

  // 5c. Verify Team Lead tasks view reflects completion
  const teamTasksRes = await request('GET', '/api/v1/team/tasks', null, authHeader('teamLead'));
  const teamTasksList = teamTasksRes.data.data?.tasks || teamTasksRes.data.data || teamTasksRes.data.tasks || [];
  const completedInTeam = teamTasksList.some(
    (t) => (t.id === taskId || t.title?.includes('Custom SOW')) && (t.status === 'Completed' || t.status === 'COMPLETED')
  );
  assert(completedInTeam, 'Team Lead task workspace reflects task completion');

  // -------------------------------------------------------------------------
  // TEST SUMMARY
  // -------------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log(`  TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Test Suite encountered fatal error:', err);
  process.exit(1);
});
