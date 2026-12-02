const http = require('http');

const endpoints = [
  '/api/v1/department/overview',
  '/api/v1/department/employees',
  '/api/v1/department/hierarchy',
  '/api/v1/department/assignments',
  '/api/v1/department/leads-sales',
  '/api/v1/department/customers',
  '/api/v1/department/commerce',
  '/api/v1/department/performance',
  '/api/v1/department/tickets',
  '/api/v1/department/reports',
  '/api/v1/department/finance',
  '/api/v1/department/documents',
  '/api/v1/department/audit',
];

function requestJson(method, path, headers = {}, payload = null) {
  return new Promise((resolve) => {
    const bodyStr = payload ? JSON.stringify(payload) : null;
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        ...(bodyStr ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
        ...headers,
      },
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(body); } catch {}
        resolve({ path, status: res.statusCode, body, json });
      });
    });
    req.on('error', (err) => resolve({ path, status: 500, error: err.message }));
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

async function login(email, password) {
  const res = await requestJson('POST', '/api/v1/auth/login', {}, { email, password });
  return res.json?.token || null;
}

async function run() {
  console.log('Testing Department API endpoints with PBAC & tenant isolation...\n');
  let pass = 0, fail = 0;
  const check = (ok, msg) => {
    if (ok) { console.log(`[PASS] ${msg}`); pass++; }
    else { console.error(`[FAIL] ${msg}`); fail++; }
  };

  const deptHeadToken = await login('dept.head@acme.com', 'Password123!');
  const salesExecToken = await login('liam.c@acme.com', 'Password123!');
  check(Boolean(deptHeadToken), 'Department Head authenticated');
  check(Boolean(salesExecToken), 'Sales Executive authenticated');

  // 1. All 13 department endpoints succeed for authenticated Department Head
  for (const ep of endpoints) {
    const res = await requestJson('GET', ep, {
      Authorization: `Bearer ${deptHeadToken}`,
    });
    check(res.status === 200, `GET ${ep} -> 200 for Department Head (actual: ${res.status})`);
  }

  // 2. Unauthenticated / forged token rejected with 401
  const forgedRes = await requestJson('GET', '/api/v1/department/overview', {
    Authorization: 'Bearer demo-switched-token',
    'x-tenant-id': 'tenant-acme',
    'x-user-role': 'Department Head',
  });
  check(forgedRes.status === 401, `Forged demo token rejected with 401 (actual: ${forgedRes.status})`);

  // 3. Unauthorized role (Sales Executive) rejected with 403
  const unauthRoleRes = await requestJson('GET', '/api/v1/department/overview', {
    Authorization: `Bearer ${salesExecToken}`,
  });
  check(unauthRoleRes.status === 403, `Sales Executive blocked from department routes with 403 (actual: ${unauthRoleRes.status})`);

  // 4. Cross-tenant access denied for Department Head
  const crossTenantRes = await requestJson('GET', '/api/v1/department/overview', {
    Authorization: `Bearer ${deptHeadToken}`,
    'x-tenant-id': 'tenant-isolated-empty',
  });
  check(crossTenantRes.status === 403 || crossTenantRes.status === 404, `Cross-tenant department access denied (actual: ${crossTenantRes.status})`);

  console.log(`\nResults: ${pass} passed, ${fail} failed.`);
  process.exit(fail > 0 ? 1 : 0);
}

run();
