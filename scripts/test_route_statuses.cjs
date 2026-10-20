process.env.NODE_ENV = 'test';
const fs = require('fs');
const path = require('path');

// Ensure env loaded from backend/.env
if (!process.env.DATABASE_URL) {
  try {
    const envContent = fs.readFileSync(path.join(__dirname, '../backend/.env'), 'utf-8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const idx = trimmed.indexOf('=');
        const k = trimmed.substring(0, idx).trim();
        const v = trimmed.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) process.env[k] = v;
      }
    }
  } catch (e) {}
}

const BASE_URL = 'http://localhost:5000';
const { generateToken } = require('../backend/dist/auth/crypto.js');
const { pool } = require('../backend/dist/db/client.js');

// Routers
const { authRouter } = require('../backend/dist/auth/authRoutes.js');
const { customerRouter } = require('../backend/dist/customer/customerRoutes.js');
const { platformRouter } = require('../backend/dist/platform/platformRoutes.js');
const { orgAdminRouter } = require('../backend/dist/orgadmin/orgAdminRoutes.js');
const { departmentRouter } = require('../backend/dist/department/departmentRoutes.js');
const { regionalRouter } = require('../backend/dist/regional/regionalRoutes.js');
const { salesRouter } = require('../backend/dist/sales/salesRoutes.js');
const { teamRouter } = require('../backend/dist/team/teamRoutes.js');
const { executiveRouter } = require('../backend/dist/executive/executiveRoutes.js');
const { searchRouter } = require('../backend/dist/search/searchRoutes.js');
const { webhookRouter } = require('../backend/dist/providers/omnichannel/webhookRoutes.js');
const { app } = require('../backend/dist/index.js');

function getRouterRoutes(router, prefix) {
  let list = [];
  if (!router || !router.stack) return list;
  router.stack.forEach(layer => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map(m => m.toUpperCase());
      const p = layer.route.path;
      const paths = Array.isArray(p) ? p : [p];
      paths.forEach(subPath => {
        let full = (prefix + (subPath === '/' ? '' : subPath)).replace(/\/+/g, '/');
        methods.forEach(m => list.push({ method: m, path: full }));
      });
    }
  });
  return list;
}

function getDirectAppRoutes() {
  let list = [];
  if (!app._router || !app._router.stack) return list;
  app._router.stack.forEach(layer => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map(m => m.toUpperCase());
      const p = layer.route.path;
      const paths = Array.isArray(p) ? p : [p];
      paths.forEach(subPath => {
        let full = subPath.replace(/\/+/g, '/');
        if (full.startsWith('/api/v1') || full === '/health' || full === '/metrics' || full === '/openapi.json' || full === '/health/ready' || full === '/health/live') {
          methods.forEach(m => list.push({ method: m, path: full }));
        }
      });
    }
  });
  return list;
}

async function runStatusAudit() {
  console.log('========================================================================');
  console.log('   ARSP CRM — LIVE HTTP ROUTE STATUS AUDIT (200, 400, 500)');
  console.log('========================================================================\n');

  // Clean any previously revoked test sessions so test starts with fresh slate
  try {
    await pool.query("DELETE FROM sessions WHERE user_id IN ('u-1', 'u-2', 'u-7', 'test-probe-user')");
    console.log('[DB] Purged test revoked session tokens.');
  } catch (err) {
    console.warn('[DB] Session cleanup warning:', err.message);
  }

  // Query real entity IDs from database to test live data lookup
  let sampleIds = {
    customerId: 'cust-acme-1',
    leadId: 'lead-1',
    dealId: 'deal-1',
    taskId: 'task-1',
    documentId: 'doc-1',
    ticketId: 't-1',
    userId: 'u-1',
    departmentId: 'dept-sales',
    territoryId: 'terr-north',
    branchId: 'branch-1',
    orderId: 'ord-1',
    quotationId: 'quot-1',
    invoiceId: 'inv-1',
    productId: 'prod-1'
  };

  try {
    const cRes = await pool.query('SELECT id FROM customers LIMIT 1');
    if (cRes.rows[0]) sampleIds.customerId = cRes.rows[0].id;
    const lRes = await pool.query('SELECT id FROM leads LIMIT 1');
    if (lRes.rows[0]) sampleIds.leadId = lRes.rows[0].id;
    const dRes = await pool.query('SELECT id FROM deals LIMIT 1');
    if (dRes.rows[0]) sampleIds.dealId = dRes.rows[0].id;
    const tRes = await pool.query('SELECT id FROM tasks LIMIT 1');
    if (tRes.rows[0]) sampleIds.taskId = tRes.rows[0].id;
    const docRes = await pool.query('SELECT id FROM documents LIMIT 1');
    if (docRes.rows[0]) sampleIds.documentId = docRes.rows[0].id;
    const uRes = await pool.query('SELECT id FROM users LIMIT 1');
    if (uRes.rows[0]) sampleIds.userId = uRes.rows[0].id;
  } catch (dbErr) {
    console.warn('[WARN] Could not fetch sample IDs from DB, using fallback defaults:', dbErr.message);
  }

  // Authoritative JWT token for Platform Admin (Superuser)
  const salt = Date.now().toString(36);
  const platformAdminToken = generateToken({
    sub: 'u-1',
    userId: 'u-1',
    id: 'u-1',
    email: 'diana.vance@arsp.internal',
    name: 'Diana Vance',
    role: 'Platform Admin',
    tenantId: 'tenant-acme',
    organizationId: 'tenant-acme',
    nonce: salt
  });

  // Collect canonical routes
  const canonicalEndpointsRaw = [
    ...getDirectAppRoutes(),
    ...getRouterRoutes(authRouter, '/api/v1/auth'),
    ...getRouterRoutes(customerRouter, '/api/v1/customers'),
    ...getRouterRoutes(platformRouter, '/api/v1/platform'),
    ...getRouterRoutes(orgAdminRouter, '/api/v1/orgadmin'),
    ...getRouterRoutes(departmentRouter, '/api/v1/department'),
    ...getRouterRoutes(regionalRouter, '/api/v1/regional'),
    ...getRouterRoutes(salesRouter, '/api/v1/sales'),
    ...getRouterRoutes(teamRouter, '/api/v1/team'),
    ...getRouterRoutes(executiveRouter, '/api/v1/executive'),
    ...getRouterRoutes(searchRouter, '/api/v1/search'),
    ...getRouterRoutes(webhookRouter, '/api/v1/webhooks/omnichannel')
  ];

  // Deduplicate
  const seen = new Set();
  const canonicalRoutes = [];
  for (const r of canonicalEndpointsRaw) {
    const key = `${r.method} ${r.path}`;
    if (!seen.has(key)) {
      seen.add(key);
      canonicalRoutes.push(r);
    }
  }

  console.log(`Discovered ${canonicalRoutes.length} distinct canonical backend endpoints.`);

  // Substitute path parameters with valid IDs
  function resolvePath(pathTemplate) {
    let p = pathTemplate;
    p = p.replace(/:customerId\b/g, sampleIds.customerId)
         .replace(/:leadId\b/g, sampleIds.leadId)
         .replace(/:dealId\b/g, sampleIds.dealId)
         .replace(/:taskId\b/g, sampleIds.taskId)
         .replace(/:documentId\b/g, sampleIds.documentId)
         .replace(/:ticketId\b/g, sampleIds.ticketId)
         .replace(/:userId\b/g, sampleIds.userId)
         .replace(/:departmentId\b/g, sampleIds.departmentId)
         .replace(/:territoryId\b/g, sampleIds.territoryId)
         .replace(/:branchId\b/g, sampleIds.branchId)
         .replace(/:orderId\b/g, sampleIds.orderId)
         .replace(/:quotationId\b/g, sampleIds.quotationId)
         .replace(/:invoiceId\b/g, sampleIds.invoiceId)
         .replace(/:productId\b/g, sampleIds.productId)
         .replace(/:accountId\b/g, sampleIds.customerId)
         .replace(/:id\b/g, sampleIds.customerId);
    return p;
  }

  const results = {
    totalTested: 0,
    statusCounts: {
      '2xx_OK': 0,
      '3xx_Redirect': 0,
      '400_BadRequest': 0,
      '401_Unauthorized': 0,
      '403_Forbidden': 0,
      '404_NotFound': 0,
      '422_Unprocessable': 0,
      '429_RateLimited': 0,
      '500_ServerError': 0,
      'Other_4xx': 0
    },
    endpointAudit: [],
    server500Errors: [],
    notFound404Endpoints: [],
    successful200Endpoints: [],
    client400Endpoints: []
  };

  // Filter out hanging SSE streams and catch-alls
  const routesToTest = canonicalRoutes.filter(r => {
    if (r.path.includes('*') || r.path.includes('stream') || r.path.includes('/events')) return false;
    return true;
  });

  console.log(`Starting live HTTP probing of ${routesToTest.length} canonical endpoints...`);

  // Sequential or low concurrency to avoid database lock contention
  const CONCURRENCY = 5;
  let index = 0;

  async function testWorker() {
    while (index < routesToTest.length) {
      const r = routesToTest[index++];
      const resolved = resolvePath(r.path);
      const url = `${BASE_URL}${resolved}`;
      const method = r.method;

      // Assign token: for logout or password change, use a disposable token so it doesn't revoke the test runner's session
      let token = platformAdminToken;
      if (r.path.includes('/logout') || r.path.includes('/change-password') || r.path.includes('/revoke')) {
        token = generateToken({
          sub: 'disposable-user',
          userId: 'disposable-user',
          id: 'disposable-user',
          email: 'disposable@example.com',
          role: 'Platform Admin',
          tenantId: 'tenant-acme',
          organizationId: 'tenant-acme',
          nonce: Math.random().toString(36)
        });
      } else if (r.path.startsWith('/api/v1/auth') && (r.path.includes('login') || r.path.includes('register') || r.path.includes('forgot') || r.path.includes('reset') || r.path.includes('google') || r.path.includes('microsoft'))) {
        token = null; // test public auth routes anonymously
      }

      try {
        const headers = {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-Tenant-ID': 'tenant-acme'
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const fetchOptions = {
          method,
          headers
        };

        if (['POST', 'PUT', 'PATCH'].includes(method)) {
          fetchOptions.body = JSON.stringify({
            name: 'Audit Probe Entity',
            title: 'Audit Probe Entity',
            description: 'Audit Probe Test Description',
            organizationId: 'tenant-acme',
            tenantId: 'tenant-acme',
            status: 'active',
            email: 'audit-probe@example.com',
            query: 'test audit query',
            type: 'standard',
            amount: 5000,
            value: 5000,
            stage: 'Qualified',
            password: 'Password123!',
            company: 'Acme Test Corp',
            role: 'Sales Executive'
          });
        }

        const res = await fetch(url, fetchOptions);
        const status = res.status;

        results.totalTested++;

        if (status >= 200 && status < 300) {
          results.statusCounts['2xx_OK']++;
          results.successful200Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status >= 300 && status < 400) {
          results.statusCounts['3xx_Redirect']++;
        } else if (status === 400) {
          results.statusCounts['400_BadRequest']++;
          results.client400Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status === 401) {
          results.statusCounts['401_Unauthorized']++;
        } else if (status === 403) {
          results.statusCounts['403_Forbidden']++;
        } else if (status === 404) {
          results.statusCounts['404_NotFound']++;
          results.notFound404Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status === 422) {
          results.statusCounts['422_Unprocessable']++;
        } else if (status === 429) {
          results.statusCounts['429_RateLimited']++;
        } else if (status >= 500) {
          let errText = '';
          try { errText = await res.text(); } catch (e) {}
          results.statusCounts['500_ServerError']++;
          results.server500Errors.push({ method, path: r.path, resolved, status, body: errText.slice(0, 300) });
        } else {
          results.statusCounts['Other_4xx']++;
        }

        results.endpointAudit.push({
          method,
          path: r.path,
          resolved,
          status,
          statusCategory: status >= 200 && status < 300 ? '2xx' : (status >= 500 ? '5xx' : '4xx')
        });

      } catch (reqErr) {
        results.totalTested++;
        results.statusCounts['500_ServerError']++;
        results.server500Errors.push({ method, path: r.path, resolved, status: 'CONN_ERR', error: reqErr.message });
      }
    }
  }

  // Run workers
  const workers = Array.from({ length: CONCURRENCY }, () => testWorker());
  await Promise.all(workers);

  // Zero-Trust check
  console.log('\nRunning Zero-Trust Authentication check on sensitive endpoints without token...');
  const sampleAuthRoutes = [
    '/api/v1/customers',
    '/api/v1/leads',
    '/api/v1/sales/pipeline',
    '/api/v1/orgadmin/users',
    '/api/v1/platform/tenants',
    '/api/v1/documents'
  ];

  const zeroTrustResults = [];
  for (const p of sampleAuthRoutes) {
    try {
      const res = await fetch(`${BASE_URL}${p}`);
      zeroTrustResults.push({ path: p, status: res.status, protected: res.status === 401 || res.status === 403 });
    } catch (e) {
      zeroTrustResults.push({ path: p, status: 'ERR', error: e.message });
    }
  }

  console.log('\n========================================================================');
  console.log('   ROUTE STATUS AUDIT SUMMARY RESULTS');
  console.log('========================================================================');
  console.log(`Total Endpoints Probed: ${results.totalTested}`);
  console.log(`------------------------------------------------------------------------`);
  console.log(`  * 2xx SUCCESS (200 OK / 201 Created / 204 No Content) : ${results.statusCounts['2xx_OK'].toString().padStart(4)}`);
  console.log(`  * 3xx REDIRECT (301 Moved / 302 Found)                 : ${results.statusCounts['3xx_Redirect'].toString().padStart(4)}`);
  console.log(`  * 400 BAD REQUEST (Schema/Payload validation triggered): ${results.statusCounts['400_BadRequest'].toString().padStart(4)}`);
  console.log(`  * 401 UNAUTHORIZED (Auth token verification enforced)  : ${results.statusCounts['401_Unauthorized'].toString().padStart(4)}`);
  console.log(`  * 403 FORBIDDEN (Role/Tenant boundary enforced)       : ${results.statusCounts['403_Forbidden'].toString().padStart(4)}`);
  console.log(`  * 404 NOT FOUND (Entity absent / invalid ID format)    : ${results.statusCounts['404_NotFound'].toString().padStart(4)}`);
  console.log(`  * 422 UNPROCESSABLE (Entity constraint validation)     : ${results.statusCounts['422_Unprocessable'].toString().padStart(4)}`);
  console.log(`  * 429 RATE LIMITED (Tiered rate limit protection)      : ${results.statusCounts['429_RateLimited'].toString().padStart(4)}`);
  console.log(`  * 500 SERVER ERROR (Server crashes / unhandled faults) : ${results.statusCounts['500_ServerError'].toString().padStart(4)}`);
  console.log(`------------------------------------------------------------------------`);

  console.log('\nZero-Trust Unauthenticated Verification:');
  zeroTrustResults.forEach(zt => {
    console.log(`  * ${zt.path.padEnd(30)} -> HTTP ${zt.status} [${zt.protected ? 'GUARDED (PASS)' : 'EXPOSED (FAIL)'}]`);
  });

  if (results.server500Errors.length > 0) {
    console.log('\n[500 SERVER ERRORS DETECTED]: ' + results.server500Errors.length);
    results.server500Errors.slice(0, 10).forEach(err => {
      console.log(`  - [${err.method}] ${err.resolved} (Status: ${err.status})`);
      if (err.body) console.log(`      Body: ${err.body}`);
    });
  } else {
    console.log('\n[PASS] ZERO (0) 500 SERVER ERRORS ENCOUNTERED ACROSS ALL LIVE PROBES!');
  }

  // Save full JSON audit results
  fs.writeFileSync(path.join(__dirname, 'route_status_audit_results.json'), JSON.stringify({
    timestamp: new Date().toISOString(),
    results,
    zeroTrustResults
  }, null, 2));

  console.log('\n[SAVED] Full status audit data saved to scripts/route_status_audit_results.json');

  if (pool) await pool.end();
}

runStatusAudit().catch(err => {
  console.error('[FATAL ERROR IN ROUTE AUDIT]', err);
  process.exit(1);
});
