const crypto = require('crypto');
const http = require('http');

const BASE_URL = 'http://localhost:5000';
const JWT_SECRET = process.env.JWT_SECRET || 'arsp-crm-enterprise-super-secure-jwt-secret-key-2026';

function generateToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    sub: payload.id || payload.sub,
    iat: now,
    exp: now + 3600,
    nbf: now - 1,
    iss: 'arsp-crm-auth-server',
    aud: 'arsp-crm-api',
  };
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const msg = `${b64(header)}.${b64(fullPayload)}`;
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(msg).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${msg}.${sig}`;
}

const acmeAdminToken = generateToken({
  id: 'u-2',
  name: 'Arthur Pendelton',
  email: 'arthur.p@acme.com',
  role: 'Organization Admin',
  tenantId: 'tenant-acme',
  organizationId: 'tenant-acme',
});

const acmeStaffToken = generateToken({
  id: 'u-liam',
  name: 'Liam Cooper',
  email: 'liam.c@acme.com',
  role: 'Sales Executive',
  tenantId: 'tenant-acme',
  organizationId: 'tenant-acme',
});

const otherTenantToken = generateToken({
  id: 'u-muzpx26e-ndhi',
  name: 'Test Admin',
  email: 'test124@example.com',
  role: 'Organization Admin',
  tenantId: 'org-muzpx26e-clul',
  organizationId: 'org-muzpx26e-clul',
});

let passed = 0;
let failed = 0;

function assert(condition, testName, detail = '') {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName} ${detail ? '- ' + detail : ''}`);
    failed++;
  }
}

function rawRequest(method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? (typeof body === 'string' ? body : JSON.stringify(body)) : null;
    const reqHeaders = { ...headers };
    if (data) {
      if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(data);
    }
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let buf = '';
        res.on('data', (d) => (buf += d));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(buf);
          } catch (_) {}
          resolve({ status: res.statusCode, headers: res.headers, body: json, text: buf });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('================================================================');
  console.log(' ARSP CRM - Phase D API, HTTP & Application Security Suite');
  console.log(' Findings: A1 through A10');
  console.log('================================================================\n');

  try {
    // -------------------------------------------------------------------------
    // A1: CORS Allowlist & Credential Protection
    // -------------------------------------------------------------------------
    console.log('--- 1. Testing A1: CORS Allowlist & Origin Enforcement ---');
    // Allowed origin
    const corsAllowedRes = await rawRequest('OPTIONS', '/api/v1/auth/login', {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type, Authorization',
    });
    assert(
      corsAllowedRes.headers['access-control-allow-origin'] === 'http://localhost:5173',
      'A1.1: Allowed browser origin receives matching Access-Control-Allow-Origin header'
    );
    assert(
      corsAllowedRes.headers['access-control-allow-credentials'] === 'true',
      'A1.2: Allowed browser origin permitted credentialed access'
    );

    // Untrusted origin
    const corsBlockedRes = await rawRequest('POST', '/api/v1/auth/login', {
      Origin: 'https://evil-untrusted-site.com',
      'Content-Type': 'application/json',
    }, { email: 'test@example.com', password: 'pwd' });
    assert(
      !corsBlockedRes.headers['access-control-allow-origin'] || corsBlockedRes.headers['access-control-allow-origin'] === 'null',
      'A1.3: Untrusted browser origin DOES NOT receive Access-Control-Allow-Origin header'
    );

    // Non-browser request with no origin succeeds without CORS failure
    const noOriginRes = await rawRequest('GET', '/api/health');
    assert(noOriginRes.status === 200, 'A1.4: Server-to-server request without Origin header succeeds normally');

    // -------------------------------------------------------------------------
    // A2: Body Size Limits & Controlled 413 Responses
    // -------------------------------------------------------------------------
    console.log('\n--- 2. Testing A2: Request Body Limits & Controlled 413 Responses ---');
    // Normal payload under 2MB
    const normalPayload = { name: 'Normal Payload Lead', company: 'Valid Co' };
    const normalRes = await rawRequest('POST', '/api/v1/sales/leads', {
      Authorization: `Bearer ${acmeAdminToken}`,
    }, normalPayload);
    assert(normalRes.status === 200 || normalRes.status === 201, 'A2.1: Normal-sized payload accepted successfully');

    // Oversized payload (> 2MB limit: e.g. 2.5MB string)
    const largeString = 'X'.repeat(2.5 * 1024 * 1024);
    const oversizedRes = await rawRequest('POST', '/api/v1/sales/leads', {
      Authorization: `Bearer ${acmeAdminToken}`,
    }, { name: 'Huge Lead', company: largeString });
    assert(oversizedRes.status === 413, 'A2.2: Oversized request (>2MB) returns HTTP 413');
    assert(oversizedRes.body?.code === 'PAYLOAD_TOO_LARGE', 'A2.3: Controlled 413 response returns code PAYLOAD_TOO_LARGE');
    assert(!!oversizedRes.body?.requestId, 'A2.4: Controlled 413 response contains correlation requestId');

    // -------------------------------------------------------------------------
    // A3: Rate Limiting & Proxy IP Handling
    // -------------------------------------------------------------------------
    console.log('\n--- 3. Testing A3: Rate Limiting, Proxy IP & Headers ---');
    const rateHeadersRes = await rawRequest('GET', '/api/v1/orders', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(rateHeadersRes.headers['x-ratelimit-limit'] !== undefined, 'A3.1: Response includes X-RateLimit-Limit header');
    assert(rateHeadersRes.headers['x-ratelimit-remaining'] !== undefined, 'A3.2: Response includes X-RateLimit-Remaining header');
    assert(rateHeadersRes.headers['x-ratelimit-reset'] !== undefined, 'A3.3: Response includes X-RateLimit-Reset header');

    // Test proxy IP header (X-Forwarded-For) without crashing
    const proxyIpRes = await rawRequest('GET', '/api/v1/orders', {
      Authorization: `Bearer ${acmeAdminToken}`,
      'X-Forwarded-For': '203.0.113.195, 70.41.3.18',
    });
    assert(proxyIpRes.status === 200, 'A3.4: Request behind proxy with X-Forwarded-For handled cleanly');

    // -------------------------------------------------------------------------
    // A4: GET Query Parameter Validation Coverage
    // -------------------------------------------------------------------------
    console.log('\n--- 4. Testing A4: GET Query Parameter Validation ---');
    // 1. Negative page
    const negPageRes = await rawRequest('GET', '/api/v1/orders?page=-1', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(negPageRes.status === 400 && negPageRes.body?.code === 'VALIDATION_ERROR', 'A4.1: Negative page rejected with 400 VALIDATION_ERROR');

    // 2. Non-numeric page
    const badPageRes = await rawRequest('GET', '/api/v1/orders?page=abc', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(badPageRes.status === 400 && badPageRes.body?.code === 'VALIDATION_ERROR', 'A4.2: Non-numeric page rejected with 400 VALIDATION_ERROR');

    // 3. Negative limit
    const negLimitRes = await rawRequest('GET', '/api/v1/orders?limit=-10', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(negLimitRes.status === 400 && negLimitRes.body?.code === 'VALIDATION_ERROR', 'A4.3: Negative limit rejected with 400 VALIDATION_ERROR');

    // 4. Negative offset
    const negOffsetRes = await rawRequest('GET', '/api/v1/orders?offset=-5', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(negOffsetRes.status === 400 && negOffsetRes.body?.code === 'VALIDATION_ERROR', 'A4.4: Negative offset rejected with 400 VALIDATION_ERROR');

    // 5. Invalid date filter
    const badDateRes = await rawRequest('GET', '/api/v1/orders?startDate=invalid-date-string', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(badDateRes.status === 400 && badDateRes.body?.code === 'VALIDATION_ERROR', 'A4.5: Invalid date format rejected with 400 VALIDATION_ERROR');

    // 6. Valid pagination and date
    const validQueryRes = await rawRequest('GET', '/api/v1/orders?page=1&limit=20&offset=0&startDate=2026-01-01T00:00:00Z', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(validQueryRes.status === 200, 'A4.6: Valid query parameters return 200 OK');

    // 7. SQL injection in sortBy parameter safely neutralized
    const sqlInjectionRes = await rawRequest('GET', '/api/v1/orders?sortBy=id;DROP%20TABLE%20orders;--', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(sqlInjectionRes.status === 200, 'A4.7: Malicious sortBy parameter safely falls back to default sorting without error');

    // -------------------------------------------------------------------------
    // A5 & A6: Standardized HTTP Status Handling (401, 403, 404, 500)
    // -------------------------------------------------------------------------
    console.log('\n--- 5. Testing A5 & A6: Authentication & Authorization Status Standards ---');
    // Missing identity gives 401
    const noAuthRes = await rawRequest('GET', '/api/v1/orders');
    assert(noAuthRes.status === 401, 'A6.1: Missing token returns HTTP 401');
    assert(noAuthRes.body?.code === 'AUTH_REQUIRED' || noAuthRes.body?.code === 'UNAUTHORIZED', 'A6.2: 401 returns standard auth code');

    // Forged/invalid token gives 401
    const badTokenRes = await rawRequest('GET', '/api/v1/orders', {
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.forged.invalid',
    });
    assert(badTokenRes.status === 401, 'A6.3: Forged token returns HTTP 401');

    // Authenticated but unauthorized role gives 403
    const forbiddenRoleRes = await rawRequest('GET', '/api/v1/platform/telemetry', {
      Authorization: `Bearer ${acmeStaffToken}`,
    });
    assert(forbiddenRoleRes.status === 403, 'A6.4: Authenticated user lacking role returns HTTP 403');
    assert(forbiddenRoleRes.body?.code === 'FORBIDDEN', 'A6.5: Role violation returns code FORBIDDEN');

    // Cross-tenant access gives 403
    const crossTenantRes = await rawRequest('GET', '/api/v1/sales/overview', {
      Authorization: `Bearer ${otherTenantToken}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(crossTenantRes.status === 403, 'A6.6: Cross-tenant access attempt returns HTTP 403');
    assert(crossTenantRes.body?.code === 'CROSS_TENANT_VIOLATION' || crossTenantRes.body?.code === 'FORBIDDEN', 'A6.7: Cross-tenant returns violation code');

    // -------------------------------------------------------------------------
    // A7: Redirects in API Requests
    // -------------------------------------------------------------------------
    console.log('\n--- 6. Testing A7: Elimination of Unintended Browser Redirects ---');
    // Unauthenticated API call does NOT return 301/302 redirect
    assert(noAuthRes.status !== 301 && noAuthRes.status !== 302, 'A7.1: Unauthenticated API call does not redirect');
    assert(!noAuthRes.headers['location'], 'A7.2: Unauthenticated API call contains no Location redirect header');

    // Non-existent API route returns JSON 404, NOT redirect or HTML
    const notFoundApiRes = await rawRequest('GET', '/api/v1/non-existent-endpoint', {
      Authorization: `Bearer ${acmeAdminToken}`,
    });
    assert(notFoundApiRes.status === 404, 'A7.3: Unknown API endpoint returns HTTP 404');
    assert(notFoundApiRes.body?.code === 'NOT_FOUND', 'A7.4: Unknown API endpoint returns structured JSON 404');
    assert(
      (notFoundApiRes.headers['content-type'] || '').includes('application/json'),
      'A7.5: 404 response content-type is application/json'
    );

    // Non-API route returns JSON 404
    const notFoundRootRes = await rawRequest('GET', '/unknown-page');
    assert(notFoundRootRes.status === 404, 'A7.6: Non-API route returns 404');

    // -------------------------------------------------------------------------
    // A8: Conflict & Business Validation Handling
    // -------------------------------------------------------------------------
    console.log('\n--- 7. Testing A8: Conflict (409) & Business Rule Validation ---');
    // Malformed JSON syntax in request body returns 400 INVALID_JSON
    const malformedJsonRes = await rawRequest('POST', '/api/v1/sales/leads', {
      Authorization: `Bearer ${acmeAdminToken}`,
      'Content-Type': 'application/json',
    }, '{"name": "Bad JSON", broken:');
    assert(malformedJsonRes.status === 400, 'A8.1: Malformed JSON syntax returns HTTP 400');
    assert(malformedJsonRes.body?.code === 'INVALID_JSON', 'A8.2: Malformed JSON returns code INVALID_JSON');

    // Invalid state transition returns 400 INVALID_STAGE_TRANSITION
    const invalidStageRes = await rawRequest('PATCH', '/api/v1/sales/deals/deal-nonexistent/stage', {
      Authorization: `Bearer ${acmeAdminToken}`,
    }, { stage: 'NonExistentStage' });
    assert(invalidStageRes.status === 400, 'A8.3: Invalid stage transition returns HTTP 400');

    // -------------------------------------------------------------------------
    // A9: Payload and Error-Detail Safety
    // -------------------------------------------------------------------------
    console.log('\n--- 8. Testing A9: Error Detail Safety & Information Disclosure ---');
    // Ensure 400, 401, 403, 404, 413, 429 errors expose no stack traces or server paths
    const responsesToCheck = [noAuthRes, forbiddenRoleRes, notFoundApiRes, oversizedRes, malformedJsonRes];
    for (const [idx, resp] of responsesToCheck.entries()) {
      const respStr = JSON.stringify(resp.body || resp.text);
      assert(!respStr.includes('node_modules'), `A9.1.${idx + 1}: Response exposes no node_modules internal paths`);
      assert(!respStr.includes('    at '), `A9.2.${idx + 1}: Response exposes no raw stack traces`);
      assert(!respStr.includes('postgresql://'), `A9.3.${idx + 1}: Response exposes no database connection strings`);
      assert(!!resp.body?.requestId, `A9.4.${idx + 1}: Error response contains correlation requestId`);
      assert(!!resp.body?.timestamp, `A9.5.${idx + 1}: Error response contains ISO timestamp`);
    }

    // -------------------------------------------------------------------------
    // A10: Production Environment Hardening & Security Headers
    // -------------------------------------------------------------------------
    console.log('\n--- 9. Testing A10: Production Environment Configuration Hardening ---');
    const secHeadersRes = await rawRequest('GET', '/api/health');
    assert(!secHeadersRes.headers['x-powered-by'], 'A10.1: X-Powered-By header is removed/hidden');
    assert(secHeadersRes.headers['x-content-type-options'] === 'nosniff', 'A10.2: X-Content-Type-Options: nosniff is set');
    assert(!!secHeadersRes.headers['x-frame-options'], 'A10.3: X-Frame-Options header is set');
    assert(!!secHeadersRes.headers['x-request-id'], 'A10.4: X-Request-ID propagation header is set');
    assert(!!secHeadersRes.headers['x-trace-id'], 'A10.5: X-Trace-ID propagation header is set');

    console.log('\n================================================================');
    console.log(` Phase D Test Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');
  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
