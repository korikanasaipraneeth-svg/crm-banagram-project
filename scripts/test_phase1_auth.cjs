/**
 * Phase 1 — Authentication, Session Management and Authorization Verification Suite
 */
const http = require('http');

const BASE_URL = 'http://localhost:5000';
let passed = 0;
let failed = 0;

function assert(description, condition, details = '') {
  if (condition) {
    console.log(`  [PASS] ${description}${details ? ' -> ' + details : ''}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${description}${details ? ' -> ' + details : ''}`);
    failed++;
  }
}

function request(method, path, headers = {}, body = null) {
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
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (_) { json = data; }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function run() {
  console.log('======================================================================');
  console.log('  PHASE 1: AUTHENTICATION, SESSION & AUTHORIZATION VERIFICATION');
  console.log('======================================================================\n');

  // Test 1: Valid Login
  console.log('--- 1. Valid Authentication ---');
  const loginRes = await request('POST', '/api/v1/auth/login', {}, {
    email: 'sales.exec@acme.com',
    password: 'Password123!',
  });
  assert('Valid login returns 200 OK', loginRes.status === 200);
  assert('Token returned in response', Boolean(loginRes.body?.token));
  assert('User role returned as Sales Executive', loginRes.body?.user?.role === 'Sales Executive');
  assert('Password hash never exposed in user record', !loginRes.body?.user?.passwordHash && !loginRes.body?.user?.password_hash);
  const token = loginRes.body?.token;

  // Test 2: Invalid Credentials
  console.log('\n--- 2. Invalid Credentials Rejection ---');
  const badLogin = await request('POST', '/api/v1/auth/login', {}, {
    email: 'sales.exec@acme.com',
    password: 'WrongPassword123!',
  });
  assert('Invalid password rejected with 401', badLogin.status === 401);
  assert('Error message is generic', badLogin.body?.message === 'Invalid email or password.');

  // Test 3: Session Verification (/api/v1/auth/me)
  console.log('\n--- 3. Session Verification (/auth/me) ---');
  const meRes = await request('GET', '/api/v1/auth/me', {
    Authorization: `Bearer ${token}`,
  });
  assert('Session restoration with valid token returns 200', meRes.status === 200);
  assert('Current user email matches authenticated user', meRes.body?.user?.email === 'sales.exec@acme.com');

  // Test 4: Missing & Malformed Token Rejection
  console.log('\n--- 4. Unauthenticated Rejection ---');
  const noTokenRes = await request('GET', '/api/v1/auth/me');
  assert('Request with missing token rejected with 401', noTokenRes.status === 401);

  const fakeTokenRes = await request('GET', '/api/v1/auth/me', {
    Authorization: 'Bearer invalid-garbage-token.signature',
  });
  assert('Request with forged token rejected with 401', fakeTokenRes.status === 401);

  // Test 5: Password Reset Security (No URL/Token in body when non-demo, no console leak)
  console.log('\n--- 5. Password Reset Token Generation & Redaction ---');
  const forgotRes = await request('POST', '/api/v1/auth/forgot-password', {}, {
    email: 'sales.exec@acme.com',
  });
  assert('Forgot password request returns 200', forgotRes.status === 200);
  assert('Generic instructions message returned', Boolean(forgotRes.body?.message?.includes('instructions to reset your password')));
  // Verify resetLink is NOT returned
  assert('Cleartext resetLink URL omitted from response', !forgotRes.body?.resetLink);

  // Test 6: Role-Based Access Control on Protected Endpoints
  console.log('\n--- 6. Role-Based Access Enforcement ---');
  // Sales Exec trying to access Platform Admin endpoint
  const adminRes = await request('GET', '/api/v1/platform-admin/organizations', {
    Authorization: `Bearer ${token}`,
  });
  assert('Sales Executive forbidden from Platform Admin route (403)', adminRes.status === 403);

  // Platform Admin login
  const platLogin = await request('POST', '/api/v1/auth/login', {}, {
    email: 'diana.vance@arsp.internal',
    password: 'Password123!',
  });
  const platToken = platLogin.body?.token;
  assert('Platform Admin login successful', platLogin.status === 200 && Boolean(platToken));

  const platOrgRes = await request('GET', '/api/v1/platform-admin/organizations', {
    Authorization: `Bearer ${platToken}`,
  });
  assert('Platform Admin authorized for Platform Admin route (200)', platOrgRes.status === 200);

  // Test 7: Logout & Token Revocation
  console.log('\n--- 7. Logout & Token Revocation ---');
  const logoutRes = await request('POST', '/api/v1/auth/logout', {
    Authorization: `Bearer ${token}`,
  });
  assert('Logout returns 200 OK', logoutRes.status === 200);

  const revokedMeRes = await request('GET', '/api/v1/auth/me', {
    Authorization: `Bearer ${token}`,
  });
  assert('Revoked token rejected on subsequent request with 401', revokedMeRes.status === 401);

  console.log('\n======================================================================');
  console.log(`  PHASE 1 VERIFICATION COMPLETE: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
