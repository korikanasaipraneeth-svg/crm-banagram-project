const fs = require('fs');
const crypto = require('crypto');

const BASE_URL = 'http://localhost:5000';

async function httpReq(method, path, { headers = {}, body = undefined, rawBody = undefined } = {}) {
  const start = performance.now();
  const opts = {
    method,
    headers: { ...headers }
  };
  if (rawBody !== undefined) {
    opts.body = rawBody;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${BASE_URL}${path}`, opts);
  const latencyMs = Number((performance.now() - start).toFixed(2));
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  const resHeaders = {};
  res.headers.forEach((v, k) => {
    resHeaders[k.toLowerCase()] = v;
  });
  return { status: res.status, headers: resHeaders, body: json, raw: text, latencyMs };
}

function makeAlgNoneJwt(payload) {
  const h = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${h}.${p}.`;
}

async function main() {
  const results = {
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    authTests: [],
    securityHeaders: {},
    corsTest: {},
    unauthenticatedExposure: [],
    rbacMatrix: [],
    injectionTests: [],
    crudLifecycleTests: [],
    latencies: []
  };

  // 1. Login across roles
  const accounts = [
    { label: 'Platform Admin', email: 'diana.vance@arsp.internal', password: 'Password123!' },
    { label: 'Organization Admin', email: 'arthur.p@acme.com', password: 'Password123!' },
    { label: 'Department Head', email: 'dept.head@acme.com', password: 'Password123!' },
    { label: 'Regional Manager', email: 'regional.mgr@acme.com', password: 'Password123!' },
    { label: 'Sales Manager', email: 'sales.mgr@acme.com', password: 'Password123!' },
    { label: 'Sales Executive', email: 'sales.exec@acme.com', password: 'Password123!' },
    { label: 'Team Lead', email: 'team.lead@acme.com', password: 'Password123!' },
    { label: 'BDE', email: 'nisha.p@acme.com', password: 'Password123!' },
    { label: 'Customer', email: 'rachel.green@vertextech.com', password: 'Password123!' }
  ];

  const tokens = {};
  for (const acc of accounts) {
    const r = await httpReq('POST', '/api/v1/auth/login', {
      body: { email: acc.email, password: acc.password }
    });
    results.latencies.push({ endpoint: 'POST /api/v1/auth/login', role: acc.label, status: r.status, latencyMs: r.latencyMs });
    const hasToken = Boolean(r.body?.token);
    if (hasToken) tokens[acc.label] = r.body.token;
    results.authTests.push({
      test: `login_${acc.label}`,
      status: r.status,
      passed: r.status === 200 && hasToken,
      roleReturned: r.body?.user?.role || null,
      exposesPasswordHash: Boolean(r.body?.user?.passwordHash || r.body?.user?.password_hash)
    });
  }

  // Invalid login & malformed JSON
  const badPass = await httpReq('POST', '/api/v1/auth/login', { body: { email: 'sales.exec@acme.com', password: 'WrongPassword!' } });
  results.authTests.push({ test: 'invalid_password', status: badPass.status, passed: badPass.status === 401 });

  const malformed = await httpReq('POST', '/api/v1/auth/login', {
    headers: { 'Content-Type': 'application/json' },
    rawBody: '{"email": "broken'
  });
  results.authTests.push({
    test: 'malformed_json',
    status: malformed.status,
    passed: malformed.status === 400,
    leaksStack: /stack|at\s+\w+/i.test(malformed.raw)
  });

  // JWT alg:none and tampered signature
  const algNoneToken = makeAlgNoneJwt({ userId: 'user-platform-1', role: 'Platform Admin', tenantId: 'tenant-acme', exp: Math.floor(Date.now() / 1000) + 3600 });
  const algNoneRes = await httpReq('GET', '/api/v1/leads', { headers: { Authorization: `Bearer ${algNoneToken}` } });
  results.authTests.push({ test: 'jwt_alg_none_rejected', status: algNoneRes.status, passed: algNoneRes.status === 401 || algNoneRes.status === 403 });

  if (tokens['Sales Executive']) {
    const parts = tokens['Sales Executive'].split('.');
    const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -4)}XXXX`;
    const tampRes = await httpReq('GET', '/api/v1/leads', { headers: { Authorization: `Bearer ${tampered}` } });
    results.authTests.push({ test: 'jwt_tampered_sig_rejected', status: tampRes.status, passed: tampRes.status === 401 || tampRes.status === 403 });
  }

  // Logout & token revocation replay test (using separate user liam.c@acme.com so Sales Executive token stays valid)
  const freshLogin = await httpReq('POST', '/api/v1/auth/login', { body: { email: 'liam.c@acme.com', password: 'Password123!' } });
  if (freshLogin.body?.token) {
    const capToken = freshLogin.body.token;
    const logoutRes = await httpReq('POST', '/api/v1/auth/logout', { headers: { Authorization: `Bearer ${capToken}` } });
    const replayRes = await httpReq('GET', '/api/v1/auth/me', { headers: { Authorization: `Bearer ${capToken}` } });
    results.authTests.push({
      test: 'logout_revokes_token_on_replay',
      logoutStatus: logoutRes.status,
      replayStatus: replayRes.status,
      passed: replayRes.status === 401 || replayRes.status === 403
    });
  }

  // 2. Security headers & CORS
  const hRes = await httpReq('GET', '/health/live');
  results.securityHeaders = {
    'x-content-type-options': hRes.headers['x-content-type-options'] || null,
    'x-frame-options': hRes.headers['x-frame-options'] || null,
    'content-security-policy': hRes.headers['content-security-policy'] || null,
    'strict-transport-security': hRes.headers['strict-transport-security'] || null,
    'x-powered-by': hRes.headers['x-powered-by'] || null,
    'cache-control': hRes.headers['cache-control'] || null
  };

  const corsRes = await httpReq('GET', '/api/v1/leads', { headers: { Origin: 'https://evil.example.com' } });
  results.corsTest = {
    status: corsRes.status,
    allowOrigin: corsRes.headers['access-control-allow-origin'] || null,
    allowCredentials: corsRes.headers['access-control-allow-credentials'] || null
  };

  // 3. Unauthenticated exposure checks
  const publicEndpoints = [
    '/health',
    '/health/live',
    '/health/ready',
    '/metrics',
    '/api/docs',
    '/api/docs/openapi.json',
    '/api/v1/observability/alerts',
    '/api/v1/observability/cache',
    '/api/v1/core/sync-status',
    '/api/v1/leads',
    '/api/v1/customers',
    '/api/v1/platform-admin/tenants',
    '/api/v1/organization-admin/users'
  ];
  for (const ep of publicEndpoints) {
    const r = await httpReq('GET', ep);
    results.unauthenticatedExposure.push({
      endpoint: ep,
      status: r.status,
      latencyMs: r.latencyMs,
      contentType: r.headers['content-type'] || null
    });
  }

  // 4. RBAC matrix checks
  const rbacChecks = [
    { role: 'Customer', endpoint: '/api/v1/leads', expectedDeny: true },
    { role: 'Customer', endpoint: '/api/v1/platform-admin/tenants', expectedDeny: true },
    { role: 'Customer', endpoint: '/api/v1/organization-admin/users', expectedDeny: true },
    { role: 'Customer', endpoint: '/api/v1/sales/deals', expectedDeny: true },
    { role: 'Customer', endpoint: '/api/v1/executive/tasks', expectedDeny: true },
    { role: 'Sales Executive', endpoint: '/api/v1/platform-admin/tenants', expectedDeny: true },
    { role: 'Sales Executive', endpoint: '/api/v1/organization-admin/users', expectedDeny: true },
    { role: 'Sales Executive', endpoint: '/api/v1/leads', expectedDeny: false },
    { role: 'Platform Admin', endpoint: '/api/v1/platform-admin/tenants', expectedDeny: false },
    { role: 'Organization Admin', endpoint: '/api/v1/organization-admin/users', expectedDeny: false }
  ];
  for (const chk of rbacChecks) {
    const tok = tokens[chk.role];
    if (!tok) {
      results.rbacMatrix.push({ ...chk, error: 'Missing token for role' });
      continue;
    }
    const r = await httpReq('GET', chk.endpoint, { headers: { Authorization: `Bearer ${tok}` } });
    results.latencies.push({ endpoint: `GET ${chk.endpoint}`, role: chk.role, status: r.status, latencyMs: r.latencyMs });
    const denied = r.status === 401 || r.status === 403;
    results.rbacMatrix.push({
      role: chk.role,
      endpoint: chk.endpoint,
      expectedDeny: chk.expectedDeny,
      actualStatus: r.status,
      passed: chk.expectedDeny ? denied : r.status === 200
    });
  }

  // Tenant header spoofing check
  if (tokens['Sales Executive']) {
    const spoofRes = await httpReq('GET', '/api/v1/leads', {
      headers: {
        Authorization: `Bearer ${tokens['Sales Executive']}`,
        'x-tenant-id': 'tenant-globex'
      }
    });
    const leads = Array.isArray(spoofRes.body?.data) ? spoofRes.body.data : Array.isArray(spoofRes.body) ? spoofRes.body : [];
    const leakedOtherTenant = leads.some(l => l.tenant_id && l.tenant_id !== 'tenant-acme');
    results.rbacMatrix.push({
      role: 'Sales Executive',
      endpoint: '/api/v1/leads (with x-tenant-id: tenant-globex)',
      expectedDeny: true,
      actualStatus: spoofRes.status,
      leakedOtherTenant,
      passed: !leakedOtherTenant
    });
  }

  // 5. Injection checks on search & leads
  if (tokens['Sales Executive']) {
    const authH = { Authorization: `Bearer ${tokens['Sales Executive']}` };
    const sqli = await httpReq('GET', `/api/v1/search?q=${encodeURIComponent("' OR '1'='1")}`, { headers: authH });
    results.injectionTests.push({
      test: 'sqli_search_query',
      status: sqli.status,
      leaksSqlError: /syntax error|pg_|postgres|SELECT\s+/i.test(sqli.raw),
      passed: sqli.status < 500 && !/syntax error|pg_|postgres/i.test(sqli.raw)
    });

    const xss = await httpReq('POST', '/api/v1/leads', {
      headers: authH,
      body: {
        name: '<script>alert("xss")</script>',
        email: `qa.xss.${Date.now()}@example.com`,
        company: 'QA Audit Corp',
        source: 'Website'
      }
    });
    const createdId = xss.body?.data?.id || xss.body?.id;
    results.injectionTests.push({
      test: 'xss_payload_lead_create',
      status: xss.status,
      storedRawScript: JSON.stringify(xss.body || '').includes('<script>'),
      createdId: createdId || null
    });
    if (createdId) {
      await httpReq('DELETE', `/api/v1/leads/${createdId}`, { headers: authH });
    }
  }

  // 6. CRUD lifecycle & latency test on /api/v1/leads
  if (tokens['Sales Executive']) {
    const authH = { Authorization: `Bearer ${tokens['Sales Executive']}` };
    const email = `qa.audit.${Date.now()}@example.com`;
    const createR = await httpReq('POST', '/api/v1/leads', {
      headers: authH,
      body: { name: 'QA Audit Lead', email, company: 'Audit Co', source: 'Referral', value: 12000 }
    });
    const leadId = createR.body?.data?.id || createR.body?.id;
    let readR = null, patchR = null, delR = null, afterDelR = null;
    if (leadId) {
      readR = await httpReq('GET', `/api/v1/leads/${leadId}`, { headers: authH });
      patchR = await httpReq('PATCH', `/api/v1/leads/${leadId}`, { headers: authH, body: { status: 'QUALIFIED' } });
      delR = await httpReq('DELETE', `/api/v1/leads/${leadId}`, { headers: authH });
      afterDelR = await httpReq('GET', `/api/v1/leads/${leadId}`, { headers: authH });
    }
    results.crudLifecycleTests.push({
      resource: 'leads',
      createStatus: createR.status,
      readStatus: readR?.status || null,
      patchStatus: patchR?.status || null,
      deleteStatus: delR?.status || null,
      afterDeleteGetStatus: afterDelR?.status || null,
      passed: createR.status === 201 && readR?.status === 200 && patchR?.status === 200 && (delR?.status === 200 || delR?.status === 204) && afterDelR?.status === 404
    });
  }

  fs.writeFileSync('QA_AUDIT_REPORT/evidence/api_security_audit.json', JSON.stringify(results, null, 2));
  console.log('API & Security Audit Complete:', {
    authPassed: `${results.authTests.filter(x => x.passed).length}/${results.authTests.length}`,
    rbacPassed: `${results.rbacMatrix.filter(x => x.passed).length}/${results.rbacMatrix.length}`,
    crudPassed: `${results.crudLifecycleTests.filter(x => x.passed).length}/${results.crudLifecycleTests.length}`,
    maxLatencyMs: Math.max(...results.latencies.map(l => l.latencyMs))
  });
}

main().catch(err => {
  console.error('API/Security Audit Error:', err);
  process.exit(1);
});
