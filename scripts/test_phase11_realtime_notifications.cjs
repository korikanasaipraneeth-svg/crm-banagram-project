const http = require('http');

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://127.0.0.1:${PORT}`;

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    testsPassed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    testsFailed++;
  }
}

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: json,
          rawData: data
        });
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

// Helper to open SSE connection and collect incoming messages
function readSseStream(path, headers = {}, maxMs = 1500) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        ...headers
      }
    };

    const events = [];
    let buffer = '';

    const req = http.request(options, (res) => {
      res.on('data', (chunk) => {
        buffer += chunk.toString();
        const parts = buffer.split('\n\n');
        buffer = parts.pop(); // keep remainder
        for (const part of parts) {
          if (part.trim()) {
            events.push(part.trim());
          }
        }
      });

      setTimeout(() => {
        req.destroy();
        resolve({ statusCode: res.statusCode, headers: res.headers, events });
      }, maxMs);
    });

    req.on('error', (err) => {
      if (err.code === 'ECONNRESET' || req.destroyed) {
        resolve({ statusCode: 200, events });
      } else {
        reject(err);
      }
    });

    req.end();
  });
}

async function login(email, password) {
  const res = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email, password });
  return res.data?.token || null;
}

async function runTests() {
  console.log('================================================================');
  console.log('PHASE 11: REAL-TIME SYNC & NOTIFICATIONS TEST SUITE (ISS-23, ISS-24)');
  console.log('================================================================\n');

  // 1. Authenticate test identities
  console.log('--- 1. Identity Authentication ---');
  const liamToken = await login('liam.c@acme.com', 'Password123!');
  const adminToken = await login('arthur.p@acme.com', 'Password123!');
  const platformToken = await login('diana.vance@arsp.internal', 'Password123!');
  const custToken = await login('rachel.green@vertextech.com', 'Password123!');

  assert(!!liamToken, 'Liam Cooper (Sales Executive, tenant-acme) authenticated');
  assert(!!adminToken, 'Arthur Pendelton (Org Admin, tenant-acme) authenticated');
  assert(!!platformToken, 'Diana Vance (Platform Admin, global) authenticated');
  assert(!!custToken, 'Rachel Green (Customer, tenant-acme) authenticated');

  // 2. Authentication & Authorization Restrictions
  console.log('\n--- 2. Authentication & Authorization Restrictions ---');
  const unauthRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'GET'
  });
  assert(unauthRes.statusCode === 401, 'Unauthenticated GET /api/v1/notifications rejected with 401 Unauthorized');

  // Cross-tenant mismatch test
  const crossTenantRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${liamToken}`,
      'X-Tenant-ID': 'tenant-foreign'
    }
  });
  assert(crossTenantRes.statusCode === 403, 'Cross-tenant GET /api/v1/notifications rejected with 403 Forbidden');
  assert(crossTenantRes.data?.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');

  // Platform admin can specify any tenant
  const platformTenantRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${platformToken}`,
      'X-Tenant-ID': 'tenant-acme'
    }
  });
  assert(platformTenantRes.statusCode === 200, 'Platform Admin permitted with explicit X-Tenant-ID header');

  // 3. Notification Querying & Counts
  console.log('\n--- 3. Notification Querying & Count Accuracy ---');
  const notifRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(notifRes.statusCode === 200, 'GET /api/v1/notifications returns 200 OK');
  assert(notifRes.data?.success === true, 'Response payload has success: true');
  assert(Array.isArray(notifRes.data?.data), 'Response data is an array of notifications');
  assert(typeof notifRes.data?.count === 'number', 'Response contains total count property');
  assert(typeof notifRes.data?.unreadCount === 'number', 'Response contains unreadCount property');
  assert(notifRes.data?.count === notifRes.data?.data.length, 'Reported count exactly matches array length');

  const manualUnread = notifRes.data?.data.filter(n => !n.read).length;
  assert(notifRes.data?.unreadCount === manualUnread, 'Reported unreadCount matches count of unread items');

  // Alias /api/crm/notifications
  const aliasRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/crm/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(aliasRes.statusCode === 200, 'GET /api/crm/notifications route alias returns 200 OK');
  assert(aliasRes.data?.count === notifRes.data?.count, 'Alias returns identical count');

  // 4. Notification Creation (POST /api/v1/notifications)
  console.log('\n--- 4. Notification Creation & Input Validation ---');
  // Missing title
  const noTitleRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, { message: 'Some message without title' });
  assert(noTitleRes.statusCode === 400, 'POST /api/v1/notifications without title returns 400 Bad Request');
  assert(noTitleRes.data?.code === 'VALIDATION_ERROR', 'Rejection code is VALIDATION_ERROR');

  // Missing message
  const noMsgRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, { title: 'Some title without message' });
  assert(noMsgRes.statusCode === 400, 'POST /api/v1/notifications without message returns 400 Bad Request');

  // Excessively long title
  const longTitleRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, { title: 'A'.repeat(300), message: 'Test message' });
  assert(longTitleRes.statusCode === 400, 'POST /api/v1/notifications with title > 255 chars returns 400');

  // Cross-tenant creation blocked
  const crossTenantCreateRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
      'X-Tenant-ID': 'tenant-foreign'
    }
  }, { title: 'Cross tenant attempt', message: 'Should be blocked' });
  assert(crossTenantCreateRes.statusCode === 403, 'Cross-tenant notification creation rejected with 403');

  // Create valid notification
  const uniqueTitle = `High Priority Lead Alert ${Date.now()}`;
  const createRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, {
    title: uniqueTitle,
    message: 'New enterprise deal registered by Liam Cooper.',
    type: 'urgent',
    actionUrl: '/app/sales/deals'
  });
  assert(createRes.statusCode === 201, 'Valid POST /api/v1/notifications returns 201 Created');
  assert(createRes.data?.data?.title === uniqueTitle, 'Created notification title matches input');
  assert(createRes.data?.data?.read === false, 'New notification has read: false');
  assert(createRes.data?.data?.organizationId === 'tenant-acme', 'Notification automatically bound to tenant-acme');
  assert(createRes.data?.data?.type === 'urgent', 'Notification type correctly preserved');

  const createdNotifId = createRes.data?.data?.id;
  assert(!!createdNotifId, 'Created notification received valid unique ID');

  // Verify notification is retrieved in tenant list
  const verifyList = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  const foundNotif = verifyList.data?.data.find(n => n.id === createdNotifId);
  assert(!!foundNotif, 'Created notification is immediately queryable by tenant users');

  // 5. Mark Notification As Read (Single)
  console.log('\n--- 5. Mark Single Notification As Read ---');
  // Mark read
  const markReadRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: `/api/v1/notifications/${createdNotifId}/read`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(markReadRes.statusCode === 200, 'PATCH /api/v1/notifications/:id/read returns 200 OK');
  assert(markReadRes.data?.data?.read === true, 'Returned notification has read: true');

  // Mark non-existent notification read
  const nonExistentRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications/non-existent-99999/read',
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(nonExistentRes.statusCode === 404, 'Mark read for non-existent notification returns 404 Not Found');

  // Mark read cross-tenant blocked
  const crossTenantMarkRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: `/api/v1/notifications/${createdNotifId}/read`,
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${liamToken}`,
      'X-Tenant-ID': 'tenant-foreign'
    }
  });
  assert(crossTenantMarkRes.statusCode === 403, 'Cross-tenant mark read returns 403 Forbidden');

  // PUT alias works identically
  const putReadRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: `/api/v1/notifications/${createdNotifId}/read`,
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(putReadRes.statusCode === 200, 'PUT /api/v1/notifications/:id/read alias returns 200 OK');

  // 6. Mark All Notifications As Read
  console.log('\n--- 6. Mark All Notifications Read ---');
  // Create another unread notification first
  await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    }
  }, {
    title: 'Second Unread Notification',
    message: 'Testing mark all read bulk operation.',
    type: 'info'
  });

  const markAllRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications/read-all',
    method: 'POST',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(markAllRes.statusCode === 200, 'POST /api/v1/notifications/read-all returns 200 OK');
  assert(typeof markAllRes.data?.count === 'number', 'Returns updated count of notifications');
  assert(markAllRes.data?.count >= 1, 'Marked at least 1 notification as read');

  // Verify all are now read
  const checkAllRead = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(checkAllRead.data?.unreadCount === 0, 'After read-all, unreadCount is exactly 0');

  // 7. Notification Deletion
  console.log('\n--- 7. Notification Deletion ---');
  const deleteRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: `/api/v1/notifications/${createdNotifId}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(deleteRes.statusCode === 200, 'DELETE /api/v1/notifications/:id returns 200 OK');

  const deleteAgainRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: `/api/v1/notifications/${createdNotifId}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(deleteAgainRes.statusCode === 404, 'Deleting already-deleted notification returns 404 Not Found');

  // 8. Real-time Ticket & SSE Stream
  console.log('\n--- 8. Real-time SSE Stream & Single-Use Ticket ---');
  // Unauthenticated SSE stream
  const unauthSse = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/realtime/stream',
    method: 'GET'
  });
  assert(unauthSse.statusCode === 401, 'Unauthenticated GET /api/v1/realtime/stream returns 401');

  // Request single-use ticket
  const ticketRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/realtime/ticket',
    method: 'POST',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(ticketRes.statusCode === 200, 'POST /api/v1/realtime/ticket returns 200 OK');
  assert(typeof ticketRes.data?.ticket === 'string', 'Received secure UUID ticket');
  const sseTicket = ticketRes.data?.ticket;

  // Connect to SSE stream with ticket
  console.log('  Connecting to SSE stream with ticket...');
  const sseConnection = await readSseStream(`/api/v1/realtime/stream?ticket=${sseTicket}`, {}, 1200);
  assert(sseConnection.statusCode === 200, 'SSE stream opened successfully (200 OK)');
  assert(sseConnection.headers?.['content-type']?.includes('text/event-stream'), 'Content-Type is text/event-stream');
  assert(sseConnection.headers?.['cache-control']?.includes('no-cache'), 'Cache-Control header has no-cache');
  assert(sseConnection.headers?.['connection'] === 'keep-alive', 'Connection header is keep-alive');

  const handshakeFound = sseConnection.events.some(e => e.includes('event: handshake') && e.includes('"connected":true'));
  assert(handshakeFound, 'Initial handshake event received with connected: true');

  // Verify single-use ticket consumption: second use must fail
  const ticketReuseRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: `/api/v1/realtime/stream?ticket=${sseTicket}`,
    method: 'GET'
  });
  assert(ticketReuseRes.statusCode === 401, 'Re-using ticket returns 401 (single-use ticket strictly consumed)');

  // 9. Monotonic Event Catch-up via Sequence Header
  console.log('\n--- 9. Monotonic Outbox Buffer & Event Catch-up ---');
  // Connect with token query and Last-Event-ID header
  const catchupStream = await readSseStream(`/api/v1/realtime/stream?token=${liamToken}`, {
    'Last-Event-ID': '1'
  }, 1000);
  assert(catchupStream.statusCode === 200, 'Catch-up SSE stream connected with Last-Event-ID');
  assert(catchupStream.events.length >= 1, 'Received handshake and catch-up events');

  // 10. Role-Specific Notification Centers
  console.log('\n--- 10. Role-Specific Notification Centers ---');
  // Team notifications
  const teamNotifRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/team/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(teamNotifRes.statusCode === 200, 'GET /api/v1/team/notifications returns 200 OK');
  assert(Array.isArray(teamNotifRes.data?.data?.notifications), 'Team notifications returned array');

  // Executive notifications
  const execNotifRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/executive/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${liamToken}` }
  });
  assert(execNotifRes.statusCode === 200, 'GET /api/v1/executive/notifications returns 200 OK');
  assert(Array.isArray(execNotifRes.data?.data?.notifications), 'Executive notifications returned array');

  // Sales notifications
  const salesNotifRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/sales/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  assert(salesNotifRes.statusCode === 200, 'GET /api/v1/sales/notifications returns 200 OK');

  // Regional notifications
  const regionalNotifRes = await request({
    hostname: '127.0.0.1',
    port: PORT,
    path: '/api/v1/regional/notifications',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  assert(regionalNotifRes.statusCode === 200, 'GET /api/v1/regional/notifications returns 200 OK');

  // Summary
  console.log('\n================================================================');
  console.log(`PHASE 11 COMPLETE: ${testsPassed} passed, ${testsFailed} failed.`);
  console.log('================================================================\n');

  if (testsFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Test run failed with error:', err);
  process.exit(1);
});
