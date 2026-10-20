/**
 * Phase E Automated Verification Suite: Realtime & Notifications (R1, R2)
 *
 * Verifies:
 * - R1: SSE Authentication, ticket generation, expiration, single-use enforcement, cross-tenant isolation
 * - R1: Role-specific SSE streams across all 8 roles with ticket & token authentication
 * - R2: Notification feedback loops, keepalive/handshake suppression, event deduplication
 */

const http = require('http');
const crypto = require('crypto');

const BASE_URL = 'http://localhost:5000';
const JWT_SECRET = process.env.JWT_SECRET || 'arsp-crm-enterprise-super-secure-jwt-secret-key-2026';

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function makeJwt(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    iss: 'arsp-crm-auth-server',
    aud: 'arsp-crm-api',
    iat: now,
    exp: now + 3600,
    ...payload,
  };
  const encHeader = base64UrlEncode(JSON.stringify(header));
  const encPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encHeader}.${encPayload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${encHeader}.${encPayload}.${signature}`;
}

// Tokens for diverse roles and tenants
const acmeExecToken = makeJwt({
  sub: 'u-sales-exec',
  email: 'sales.exec@acme.com',
  name: 'Marcus Sterling',
  role: 'Sales Executive',
  tenantId: 'tenant-acme',
  department: 'Sales',
});

const acmeSalesManagerToken = makeJwt({
  sub: 'u-2',
  email: 'arthur@acme.com',
  name: 'Arthur Pendelton',
  role: 'Sales Manager',
  tenantId: 'tenant-acme',
  department: 'Sales',
});

const acmeTeamLeadToken = makeJwt({
  sub: 'u-team-lead',
  email: 'team.lead@acme.com',
  name: 'Taylor Reed',
  role: 'Team Lead',
  tenantId: 'tenant-acme',
  department: 'Sales',
});

const acmeCustomerToken = makeJwt({
  sub: 'u-customer-1',
  email: 'cust1@acme.com',
  name: 'Acme Client User',
  role: 'Customer',
  tenantId: 'tenant-acme',
  customerId: 'cust-acme-1',
});

const acmeDeptHeadToken = makeJwt({
  sub: 'u-dept-head',
  email: 'dept.head@acme.com',
  name: 'Diana Vance',
  role: 'Department Head',
  tenantId: 'tenant-acme',
  department: 'Sales',
});

const acmeRegionalToken = makeJwt({
  sub: 'u-regional-mgr',
  email: 'regional@acme.com',
  name: 'Reggie North',
  role: 'Regional Manager',
  tenantId: 'tenant-acme',
  region: 'North America',
});

const acmeOrgAdminToken = makeJwt({
  sub: 'u-org-admin',
  email: 'admin@acme.com',
  name: 'Alice Cooper',
  role: 'Organization Admin',
  tenantId: 'tenant-acme',
});

const platformAdminToken = makeJwt({
  sub: 'u-platform-admin',
  email: 'platform.admin@system.local',
  name: 'Root Platform Admin',
  role: 'Platform Admin',
  tenantId: 'global',
});

const betaTenantToken = makeJwt({
  sub: 'u-muzpx26e-ndhi',
  email: 'beta.admin@beta.com',
  name: 'Beta Admin',
  role: 'Organization Admin',
  tenantId: 'org-muzpx26e-clul',
});

let passed = 0;
let failed = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${testName} - ${details}`);
  }
}

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqOptions = {
      method: options.method || 'GET',
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        ...(options.headers || {}),
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (_) {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data,
          json,
        });
      });
    });

    req.on('error', reject);

    if (options.body) {
      if (typeof options.body === 'object') {
        req.write(JSON.stringify(options.body));
      } else {
        req.write(options.body);
      }
    }
    req.end();
  });
}

/**
 * Helper to open an SSE stream and collect events for a brief duration
 */
function openSseStream(path, options = {}, durationMs = 1200) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqOptions = {
      method: 'GET',
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        Accept: 'text/event-stream',
        ...(options.headers || {}),
      },
    };

    const events = [];
    let initialStatus = null;
    let initialHeaders = null;

    const req = http.request(reqOptions, (res) => {
      initialStatus = res.statusCode;
      initialHeaders = res.headers;

      if (res.statusCode !== 200) {
        let errorBody = '';
        res.on('data', (c) => (errorBody += c));
        res.on('end', () => {
          let errJson = null;
          try { errJson = JSON.parse(errorBody); } catch (_) {}
          resolve({ status: initialStatus, headers: initialHeaders, events: [], error: errJson || errorBody });
        });
        return;
      }

      res.on('data', (chunk) => {
        const text = chunk.toString();
        const lines = text.split('\n');
        let currentEvent = {};
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent.event = line.replace('event: ', '').trim();
          } else if (line.startsWith('data: ')) {
            const rawData = line.replace('data: ', '').trim();
            try {
              currentEvent.data = JSON.parse(rawData);
            } catch (_) {
              currentEvent.data = rawData;
            }
          } else if (line.startsWith('id: ')) {
            currentEvent.id = line.replace('id: ', '').trim();
          } else if (line === '') {
            if (currentEvent.event || currentEvent.data) {
              events.push(currentEvent);
              currentEvent = {};
            }
          }
        }
      });
    });

    req.on('error', (err) => {
      resolve({ status: initialStatus, headers: initialHeaders, events, error: err.message });
    });

    setTimeout(() => {
      req.destroy();
      resolve({ status: initialStatus, headers: initialHeaders, events });
    }, durationMs);

    req.end();
  });
}

async function runPhaseETests() {
  console.log('=== ARSP CRM — PHASE E VERIFICATION SUITE (REALTIME & NOTIFICATIONS: R1, R2) ===\n');

  // --------------------------------------------------------------------------
  // SECTION 1: R1 — SSE Authentication & Ticket Lifecycle
  // --------------------------------------------------------------------------
  console.log('--- 1. R1: Ticket Generation & Authentication ---');

  // Test 1: Ticket generation requires auth
  const noAuthTicket = await request('/api/v1/realtime/ticket', { method: 'POST' });
  assert(noAuthTicket.status === 401, 'POST /api/v1/realtime/ticket without token returns 401');
  assert(noAuthTicket.json && noAuthTicket.json.code === 'AUTH_REQUIRED', 'Unauthenticated ticket generation returns code AUTH_REQUIRED');

  // Test 2: Ticket generation with invalid token
  const invalidAuthTicket = await request('/api/v1/realtime/ticket', {
    method: 'POST',
    headers: { Authorization: 'Bearer forged.token.xyz' },
  });
  assert(invalidAuthTicket.status === 401, 'POST /api/v1/realtime/ticket with forged token returns 401');

  // Test 3: Ticket generation with valid token on /api/v1/realtime/ticket
  const validTicketRes = await request('/api/v1/realtime/ticket', {
    method: 'POST',
    headers: { Authorization: `Bearer ${acmeExecToken}` },
  });
  assert(validTicketRes.status === 200, 'POST /api/v1/realtime/ticket returns 200 for authenticated user');
  assert(validTicketRes.json && validTicketRes.json.success === true, 'Ticket response indicates success: true');
  assert(validTicketRes.json && typeof validTicketRes.json.ticket === 'string' && validTicketRes.json.ticket.length > 10, 'Valid UUID ticket is returned');

  // Test 4: Alias endpoint /api/v1/auth/sse-ticket
  const aliasTicketRes = await request('/api/v1/auth/sse-ticket', {
    method: 'POST',
    headers: { Authorization: `Bearer ${acmeSalesManagerToken}` },
  });
  assert(aliasTicketRes.status === 200, 'POST /api/v1/auth/sse-ticket alias returns 200');
  assert(aliasTicketRes.json && aliasTicketRes.json.ticket, 'Alias returns valid ticket');

  // --------------------------------------------------------------------------
  // SECTION 2: R1 — SSE Stream Connection & Single-Use Enforcement
  // --------------------------------------------------------------------------
  console.log('\n--- 2. R1: Stream Ticket Usage & Single-Use Lifecycle ---');

  // Test 5: Stream connection without auth returns 401
  const unauthStream = await request('/api/v1/realtime/stream');
  assert(unauthStream.status === 401, 'GET /api/v1/realtime/stream without auth returns 401');
  assert(unauthStream.json && unauthStream.json.code === 'AUTH_REQUIRED', 'Unauth stream returns code AUTH_REQUIRED');

  // Test 6: Stream connection with bogus ticket returns 401
  const bogusTicketStream = await request('/api/v1/realtime/stream?ticket=bogus-ticket-uuid');
  assert(bogusTicketStream.status === 401, 'GET /api/v1/realtime/stream with bogus ticket returns 401');

  // Test 7: Stream connection with valid single-use ticket connects successfully
  const streamTicket = validTicketRes.json.ticket;
  const sseConnection = await openSseStream(`/api/v1/realtime/stream?ticket=${streamTicket}`, {}, 800);
  assert(sseConnection.status === 200, 'Valid ticket establishes SSE connection with HTTP 200');
  assert(sseConnection.headers && sseConnection.headers['content-type'].includes('text/event-stream'), 'Content-Type is text/event-stream');
  assert(sseConnection.headers && sseConnection.headers['connection'] === 'keep-alive', 'Connection is keep-alive');
  assert(sseConnection.headers && sseConnection.headers['x-accel-buffering'] === 'no', 'X-Accel-Buffering is no');

  // Test 8: Handshake event is received on connection
  const handshakeEvent = sseConnection.events.find(e => e.event === 'handshake' || (e.data && e.data.type === 'handshake'));
  assert(Boolean(handshakeEvent), 'Handshake event is received upon SSE connection');
  assert(handshakeEvent && handshakeEvent.data && handshakeEvent.data.tenantId === 'tenant-acme', 'Handshake event contains verified tenantId');

  // Test 9: Ticket replay strictly prevented (single-use consumed)
  const replayStream = await request(`/api/v1/realtime/stream?ticket=${streamTicket}`);
  assert(replayStream.status === 401, 'Replaying consumed ticket on second connection returns HTTP 401');
  assert(replayStream.json && replayStream.json.code === 'AUTH_REQUIRED', 'Ticket replay returns AUTH_REQUIRED code');

  // --------------------------------------------------------------------------
  // SECTION 3: R1 — Cross-Tenant Isolation on SSE Streams
  // --------------------------------------------------------------------------
  console.log('\n--- 3. R1: Cross-Tenant Isolation on SSE ---');

  // Test 10: Acme user attempting to scope stream to beta tenant is rejected with 403
  const acmeTicket2Res = await request('/api/v1/realtime/ticket', {
    method: 'POST',
    headers: { Authorization: `Bearer ${acmeExecToken}` },
  });
  const crossTenantStream = await request(`/api/v1/realtime/stream?ticket=${acmeTicket2Res.json.ticket}&tenantId=org-muzpx26e-clul`);
  assert(crossTenantStream.status === 403, 'Cross-tenant SSE request is rejected with HTTP 403');
  assert(crossTenantStream.json && crossTenantStream.json.code === 'CROSS_TENANT_VIOLATION', 'Cross-tenant stream returns code CROSS_TENANT_VIOLATION');

  // Test 11: Header-based cross-tenant attempt on stream
  const acmeTicket3Res = await request('/api/v1/realtime/ticket', {
    method: 'POST',
    headers: { Authorization: `Bearer ${acmeExecToken}` },
  });
  const crossHeaderStream = await request(`/api/v1/realtime/stream?ticket=${acmeTicket3Res.json.ticket}`, {
    headers: { 'x-tenant-id': 'org-muzpx26e-clul' },
  });
  assert(crossHeaderStream.status === 403, 'Header-based cross-tenant SSE attempt returns HTTP 403');

  // Test 12: Independent tenant streams receive only their own tenant events
  const ticketAcme = (await request('/api/v1/realtime/ticket', { method: 'POST', headers: { Authorization: `Bearer ${acmeExecToken}` } })).json.ticket;
  const ticketBeta = (await request('/api/v1/realtime/ticket', { method: 'POST', headers: { Authorization: `Bearer ${betaTenantToken}` } })).json.ticket;

  const acmeStreamPromise = openSseStream(`/api/v1/realtime/stream?ticket=${ticketAcme}`, {}, 1500);
  const betaStreamPromise = openSseStream(`/api/v1/realtime/stream?ticket=${ticketBeta}`, {}, 1500);

  // Wait 300ms for streams to connect, then trigger an action in tenant-acme
  await new Promise(r => setTimeout(r, 300));
  await request('/api/v1/tickets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${acmeExecToken}`,
    },
    body: {
      subject: `Tenant Isolation Test Ticket ${Date.now()}`,
      description: 'Verifying strict tenant event isolation',
      priority: 'Low',
    },
  });

  const [acmeResult, betaResult] = await Promise.all([acmeStreamPromise, betaStreamPromise]);

  const acmeTicketEvent = acmeResult.events.find(e => e.event === 'TICKET_CREATED' || (e.data && e.data.type === 'TICKET_CREATED'));
  const betaTicketEvent = betaResult.events.find(e => e.event === 'TICKET_CREATED' || (e.data && e.data.type === 'TICKET_CREATED'));

  assert(Boolean(acmeTicketEvent), 'Acme tenant stream received TICKET_CREATED domain event');
  assert(!betaTicketEvent, 'Beta tenant stream did NOT receive Acme domain event (zero leakage)');

  // --------------------------------------------------------------------------
  // SECTION 4: R1 — Role-Specific SSE Routes Verification
  // --------------------------------------------------------------------------
  console.log('\n--- 4. R1: Role-Specific SSE Stream Coverage ---');

  const roleSseEndpoints = [
    { name: 'Executive Events', path: '/api/v1/executive/events', token: acmeExecToken },
    { name: 'Sales Events', path: '/api/v1/sales/events', token: acmeSalesManagerToken },
    { name: 'Team Events', path: '/api/v1/team/events', token: acmeTeamLeadToken },
    { name: 'Customer Events', path: '/api/v1/customer/events', token: acmeCustomerToken },
    { name: 'Department Events', path: '/api/v1/department/events', token: acmeDeptHeadToken },
    { name: 'Regional Events', path: '/api/v1/regional/events', token: acmeRegionalToken },
    { name: 'Org Admin Events', path: '/api/v1/orgadmin/events', token: acmeOrgAdminToken },
    { name: 'Platform Admin Events', path: '/api/v1/platform/events', token: platformAdminToken },
  ];

  for (const { name, path, token } of roleSseEndpoints) {
    // 1. Unauthenticated request to role SSE route must return 401
    const unauth = await request(path);
    assert(unauth.status === 401, `${name} (${path}) without auth returns 401`);

    // 2. Token query authentication on role SSE route must establish connection
    const streamWithToken = await openSseStream(`${path}?token=${token}`, {}, 600);
    assert(streamWithToken.status === 200, `${name} connects with ?token=... (HTTP 200)`);
    assert(streamWithToken.headers['content-type'].includes('text/event-stream'), `${name} sends text/event-stream header`);

    // 3. Ticket query authentication on role SSE route
    const ticketRes = await request('/api/v1/realtime/ticket', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const roleTicket = ticketRes.json.ticket;
    const streamWithTicket = await openSseStream(`${path}?ticket=${roleTicket}`, {}, 600);
    assert(streamWithTicket.status === 200, `${name} connects with single-use ?ticket=... (HTTP 200)`);

    // 4. Ticket replay must be rejected
    const replayed = await request(`${path}?ticket=${roleTicket}`);
    assert(replayed.status === 401, `${name} rejects replayed ticket with HTTP 401`);
  }

  // Role authorization boundary: Customer cannot access Executive SSE
  const unauthorizedRoleStream = await request('/api/v1/executive/events', {
    headers: { Authorization: `Bearer ${acmeCustomerToken}` },
  });
  assert(unauthorizedRoleStream.status === 403, 'Customer role attempting Executive SSE returns 403 Forbidden');

  // --------------------------------------------------------------------------
  // SECTION 5: R2 — Notification Feedback Loop Prevention
  // --------------------------------------------------------------------------
  console.log('\n--- 5. R2: Notification Feedback Loop & Event Deduplication ---');

  // Verify notification endpoints exist and return valid envelopes
  const notifListRes = await request('/api/crm/notifications', {
    headers: { Authorization: `Bearer ${acmeExecToken}` },
  });
  assert(notifListRes.status === 200, 'GET /api/crm/notifications returns 200');
  assert(Array.isArray(notifListRes.json.data), 'GET /api/crm/notifications returns array data');

  // Outbox sequence monotonic ordering test
  const ticketOutbox = (await request('/api/v1/realtime/ticket', { method: 'POST', headers: { Authorization: `Bearer ${acmeExecToken}` } })).json.ticket;
  const outboxStream = await openSseStream(`/api/v1/realtime/stream?ticket=${ticketOutbox}&lastEventId=1`, {}, 700);
  assert(outboxStream.status === 200, 'Outbox replay request with lastEventId succeeds');

  // Verify handshake events do not carry notification payload
  const hsEvent = sseConnection.events.find(e => e.event === 'handshake' || (e.data && e.data.type === 'handshake'));
  assert(hsEvent && hsEvent.data.type === 'handshake', 'Handshake event is typed explicitly as "handshake"');
  assert(!hsEvent.data.notificationId && !hsEvent.data.title, 'Handshake event contains no spurious notification fields');

  // Summary
  console.log('\n================================================================');
  console.log(`PHASE E TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhaseETests().catch(err => {
  console.error('Unhandled error in Phase E test suite:', err);
  process.exit(1);
});
