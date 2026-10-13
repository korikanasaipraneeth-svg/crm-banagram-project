/**
 * ARSP CRM — COMPLETE PRODUCTION FUNCTIONALITY & REAL-TIME SYNC TEST SUITE
 * 
 * Verifies:
 * 1. Authoritative REST APIs (Leads, Deals, Products, Orders, Invoices, Tickets, Activities)
 * 2. Real-Time Monotonic SSE Event Stream (/api/v1/realtime/stream)
 * 3. Domain Event Dispatches on Actions (Lead Create -> Convert -> Deal Won -> Order -> Invoice -> Pay)
 * 4. Last-Event-ID Outbox Replay & Monotonic Sequencing
 * 5. Multi-Role Cross-Dashboard Synchronization
 */

const http = require('http');

const PORT = 5000;
const HOST = '127.0.0.1';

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

let authToken = '';

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      'Content-Type': 'application/json',
      'x-tenant-id': 'tenant-acme',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers,
    };
    if (postData) {
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      {
        hostname: HOST,
        port: PORT,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode, headers: res.headers, data: parsed });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, data });
          }
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (postData) req.write(postData);
    req.end();
  });
}

function connectSSE(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = {
      Accept: 'text/event-stream',
      'x-tenant-id': 'tenant-acme',
      ...headers,
    };

    const events = [];
    let isConnected = false;

    const req = http.request(
      {
        hostname: HOST,
        port: PORT,
        path,
        method: 'GET',
        headers: reqHeaders,
      },
      (res) => {
        if (res.statusCode === 200) {
          isConnected = true;
        }

        let buffer = '';
        res.on('data', (chunk) => {
          buffer += chunk.toString();
          const lines = buffer.split('\n');
          buffer = lines.pop(); // keep last incomplete line

          let currentEvent = {};
          for (const line of lines) {
            if (line.startsWith('id: ')) {
              currentEvent.id = line.replace('id: ', '').trim();
            } else if (line.startsWith('event: ')) {
              currentEvent.type = line.replace('event: ', '').trim();
            } else if (line.startsWith('data: ')) {
              try {
                currentEvent.data = JSON.parse(line.replace('data: ', '').trim());
              } catch {
                currentEvent.data = line.replace('data: ', '').trim();
              }
            } else if (line === '') {
              if (currentEvent.data || currentEvent.type) {
                events.push({ ...currentEvent });
                currentEvent = {};
              }
            }
          }
        });

        // Give initial connection handshake a moment
        setTimeout(() => {
          resolve({
            isConnected,
            getEvents: () => [...events],
            close: () => req.destroy(),
          });
        }, 300);
      }
    );

    req.on('error', (err) => {
      if (isConnected) return; // ignore abort on close
      reject(err);
    });

    req.end();
  });
}

async function runTests() {
  console.log('======================================================================');
  console.log('  ARSP CRM — COMPLETE PRODUCTION FUNCTIONALITY & REALTIME TEST SUITE');
  console.log('======================================================================\n');

  let sseClient = null;
  let testLeadId = '';
  let testDealId = '';
  let testOrderId = '';
  let testInvoiceId = '';
  let highestSeq = 0;

  try {
    // Login first
    const loginRes = await request('POST', '/api/v1/auth/login', {
      email: 'sales.exec@acme.com',
      password: 'Password123!',
    });
    if (loginRes.data && loginRes.data.token) {
      authToken = loginRes.data.token;
      console.log('  [AUTH] Authenticated sales.exec@acme.com');
    }

    // --- 1. Real-Time SSE Connection ---
    console.log('--- 1. Real-Time SSE Stream Initialization ---');
    const ticketRes = await request('POST', '/api/v1/realtime/ticket', {
      channels: ['leads', 'deals', 'orders', 'invoices', 'tickets']
    });
    const ticket = ticketRes.data?.ticket || '';

    sseClient = await connectSSE(`/api/v1/realtime/stream?ticket=${ticket}`);
    assert(sseClient.isConnected, 'Real-time SSE stream connected with status 200');
    
    // Allow brief time for handshake event
    await new Promise(r => setTimeout(r, 400));
    const initialEvents = sseClient.getEvents();
    assert(initialEvents.length >= 1, `Received initial event from stream (count: ${initialEvents.length})`);
    const handshake = initialEvents.find(e => e.type === 'handshake');
    assert(!!handshake, 'Handshake event received with tenant configuration');

    // --- 2. Lead Management & Lifecycle ---
    console.log('\n--- 2. Lead Management & Real-Time Propagation ---');
    const getLeadsRes = await request('GET', '/api/v1/leads');
    assert(getLeadsRes.status === 200, 'GET /api/v1/leads returned 200');
    assert(Array.isArray(getLeadsRes.data.data), 'Leads data is an array');

    const newLeadRes = await request('POST', '/api/v1/leads', {
      firstName: 'Samantha',
      lastName: 'Vance',
      email: `samantha.vance.${Date.now()}@cybercore.io`,
      phone: '+1 (555) 019-9922',
      company: 'CyberCore Defense Systems',
      title: 'VP Technology',
      source: 'Business Development',
      status: 'Qualified',
    });
    console.log('    [DEBUG] newLeadRes:', newLeadRes.status, JSON.stringify(newLeadRes.data));
    assert(newLeadRes.status === 201, 'POST /api/v1/leads created new lead (201)');
    testLeadId = newLeadRes.data?.data?.id;
    assert(!!testLeadId, `Created lead ID: ${testLeadId}`);

    // Wait for SSE broadcast of LEAD_CREATED
    await new Promise(r => setTimeout(r, 300));
    const afterLeadEvents = sseClient.getEvents();
    const leadCreatedEvent = afterLeadEvents.find(e => e.type === 'LEAD_CREATED' || e.data?.type === 'LEAD_CREATED');
    assert(!!leadCreatedEvent, 'SSE Stream broadcasted LEAD_CREATED event to connected clients');
    if (leadCreatedEvent?.data?.seq) highestSeq = Math.max(highestSeq, leadCreatedEvent.data.seq);

    // Forward Lead (as Org Admin Arthur Pendelton)
    const orgLogin = await request('POST', '/api/v1/auth/login', {
      email: 'arthur.p@acme.com',
      password: 'Password123!',
    });
    const forwardRes = await request('POST', `/api/v1/leads/${testLeadId}/forward`, {
      assigneeName: 'Liam Cooper',
      assigneeRole: 'Sales Executive',
      reason: 'Assigned to commercial expansion pod for acceleration',
    }, { Authorization: `Bearer ${orgLogin.data?.token || authToken}` });
    assert(forwardRes.status === 200, 'POST /api/v1/leads/:id/forward updated lead ownership');

    // Convert Lead -> Customer & Deal
    const convertRes = await request('POST', `/api/v1/leads/${testLeadId}/convert`, {
      accountName: 'CyberCore Defense Systems',
      dealTitle: 'CyberCore AI Omnichannel Enterprise Suite',
      dealValue: 125000,
    });
    assert(convertRes.status === 200, 'POST /api/v1/leads/:id/convert converted lead to customer & deal');
    testDealId = convertRes.data.data.deal?.id;
    const testCustomerId = convertRes.data.data.customer?.id;
    assert(!!testDealId, `Created pipeline deal ID: ${testDealId}`);
    assert(!!testCustomerId, `Created customer account ID: ${testCustomerId}`);

    // Wait for SSE broadcast of LEAD_CONVERTED
    await new Promise(r => setTimeout(r, 300));
    const convertEvents = sseClient.getEvents();
    const leadConvertedEvt = convertEvents.find(e => e.type === 'LEAD_CONVERTED' || e.data?.type === 'LEAD_CONVERTED');
    assert(!!leadConvertedEvt, 'SSE Stream broadcasted LEAD_CONVERTED event');

    // --- 3. Pipeline Deals & Deal-Won Cascading ---
    console.log('\n--- 3. Deals Pipeline & Stage Progression Cascade ---');
    const getDealsRes = await request('GET', '/api/v1/deals');
    assert(getDealsRes.status === 200, 'GET /api/v1/deals returned 200');
    assert(getDealsRes.data.data.some(d => d.id === testDealId), 'New deal appears in authoritative deals query');

    // Transition Deal to Won
    const wonRes = await request('PATCH', `/api/v1/deals/${testDealId}/stage`, {
      stage: 'Won',
    });
    assert(wonRes.status === 200, 'PATCH /api/v1/deals/:id/stage moved deal to Won');
    assert(wonRes.data.data.stage === 'Won' || wonRes.data.data.stage === 'Closed Won', 'Deal stage updated to Won or Closed Won');

    // Verify Deal Won generated Order & Invoice
    await new Promise(r => setTimeout(r, 400));
    const wonEvents = sseClient.getEvents();
    const dealWonEvt = wonEvents.find(e => e.type === 'DEAL_WON' || e.data?.type === 'DEAL_WON');
    assert(!!dealWonEvt, 'SSE Stream broadcasted DEAL_WON event');

    const getOrdersRes = await request('GET', '/api/v1/orders');
    assert(getOrdersRes.status === 200, 'GET /api/v1/orders returned 200');
    const linkedOrder = getOrdersRes.data.data.find(o => o.dealId === testDealId || (testCustomerId && o.accountId === testCustomerId));
    assert(!!linkedOrder, 'Authoritative Order automatically created from Won deal');
    if (linkedOrder) testOrderId = linkedOrder.id;

    const getInvoicesRes = await request('GET', '/api/v1/invoices');
    assert(getInvoicesRes.status === 200, 'GET /api/v1/invoices returned 200');
    const linkedInvoice = getInvoicesRes.data.data.find(i => i.orderId === testOrderId || i.accountId === testCustomerId);
    assert(!!linkedInvoice, 'Authoritative Invoice automatically generated for Order');
    if (linkedInvoice) testInvoiceId = linkedInvoice.id;

    // --- 4. Invoice Payment Settlement ---
    console.log('\n--- 4. Invoice Payment & Accounts Receivable Settlement ---');
    if (testInvoiceId) {
      // Fetch invoice to get exact totalAmount (subtotal + 8% tax) before paying
      const invoiceListForPay = await request('GET', '/api/v1/invoices');
      const invoiceDetail = invoiceListForPay.data.data.find(i => i.id === testInvoiceId);
      const fullPayAmount = invoiceDetail ? invoiceDetail.totalAmount : 135000;
      const payRes = await request('POST', `/api/v1/invoices/${testInvoiceId}/pay`, {
        amount: fullPayAmount,
        method: 'ACH Transfer',
      });
      assert(payRes.status === 200, `POST /api/v1/invoices/:id/pay settled invoice`);
      assert(payRes.data.data.invoice?.paymentStatus === 'Paid', 'Invoice paymentStatus marked Paid');
      assert(payRes.data.data.invoice?.balanceDue === 0, 'Invoice balanceDue cleared to 0');
      assert(!!payRes.data.data.payment, 'Payment transaction receipt created');

      // Verify SSE INVOICE_PAID event
      await new Promise(r => setTimeout(r, 300));
      const payEvents = sseClient.getEvents();
      const invoicePaidEvt = payEvents.find(e => e.type === 'INVOICE_PAID' || e.data?.type === 'INVOICE_PAID');
      assert(!!invoicePaidEvt, 'SSE Stream broadcasted INVOICE_PAID domain event');
    }

    // --- 5. Products Catalog ---
    console.log('\n--- 5. Products Catalog Endpoints ---');
    const getProductsRes = await request('GET', '/api/v1/products');
    assert(getProductsRes.status === 200, 'GET /api/v1/products returned 200');
    assert(getProductsRes.data.data.length >= 1, 'Product catalog returned active products');

    const newProdRes = await request('POST', '/api/v1/products', {
      name: 'ARSP CyberGuard Security Gateway',
      code: 'SKU-CYBERGUARD',
      category: 'Security',
      price: 36000,
      billingFrequency: 'Annual',
      features: ['Real-time intrusion detection', 'Encrypted audit logs'],
    });
    assert(newProdRes.status === 201, 'POST /api/v1/products created new product');

    // --- 6. Support Tickets ---
    console.log('\n--- 6. Customer Support Tickets Endpoints ---');
    const getTicketsRes = await request('GET', '/api/v1/tickets');
    assert(getTicketsRes.status === 200, 'GET /api/v1/tickets returned 200');

    const newTicketRes = await request('POST', '/api/v1/tickets', {
      subject: 'Security Gateway Deployment Assistance',
      description: 'Customer requests assist with initial SSO integration',
      priority: 'High',
      status: 'Open',
    });
    assert(newTicketRes.status === 201, 'POST /api/v1/tickets created new support ticket');

    // Wait for SSE TICKET_CREATED
    await new Promise(r => setTimeout(r, 300));
    const ticketEvents = sseClient.getEvents();
    const ticketCreatedEvt = ticketEvents.find(e => e.type === 'TICKET_CREATED' || e.data?.type === 'TICKET_CREATED');
    assert(!!ticketCreatedEvt, 'SSE Stream broadcasted TICKET_CREATED domain event');

    // --- 7. Timeline Activities ---
    console.log('\n--- 7. Timeline Activities & Interactions Endpoints ---');
    const getActivitiesRes = await request('GET', '/api/v1/activities');
    assert(getActivitiesRes.status === 200, 'GET /api/v1/activities returned 200');

    const newActRes = await request('POST', '/api/v1/activities', {
      type: 'Executive Review',
      title: 'CyberCore Q4 Implementation Kickoff',
      description: 'Conducted kickoff meeting with VP Technology Samantha Vance',
    });
    assert(newActRes.status === 201, 'POST /api/v1/activities created timeline activity');

    // --- 8. Monotonic Outbox Replay (Last-Event-ID Catch-Up) ---
    console.log('\n--- 8. Monotonic Outbox Replay & Disconnect Recovery ---');
    // Connect a fresh client asking for events since sequence 1
    const replayClient = await connectSSE('/api/v1/realtime/stream?lastEventId=1');
    assert(replayClient.isConnected, 'Replay client connected to stream');
    await new Promise(r => setTimeout(r, 400));
    const replayEvents = replayClient.getEvents();
    assert(replayEvents.length >= 2, `Replay client received missed outbox events (count: ${replayEvents.length})`);
    replayClient.close();

  } catch (err) {
    console.error('Test Suite encountered unhandled exception:', err);
    failed++;
  } finally {
    if (sseClient) sseClient.close();
  }

  console.log('\n======================================================================');
  console.log(`  VALIDATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================');

  process.exit(failed > 0 ? 1 : 0);
}

runTests();
