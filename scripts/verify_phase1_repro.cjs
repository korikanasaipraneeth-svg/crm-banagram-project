const http = require('http');

function postJson(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port: 5000,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (_) {
          resolve({ status: res.statusCode, text: data });
        }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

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

async function run() {
  console.log('======================================================================');
  console.log(' PHASE 1 REMEDIATION VERIFICATION SUITE (C-01, C-02, C-03, C-04)');
  console.log('======================================================================\n');

  // --- C-01: Google OAuth Security ---
  console.log('--- 1. C-01 Google OAuth Verification ---');
  const g1 = await postJson('/api/v1/auth/google', { email: 'diana.vance@arsp.internal' });
  assert('Google login without idToken is rejected with 401', g1.status === 401 && !g1.body.token, `Status: ${g1.status}`);

  const g2 = await postJson('/api/v1/auth/google', { email: 'diana.vance@arsp.internal', idToken: '' });
  assert('Google login with empty idToken is rejected with 401', g2.status === 401 && !g2.body.token);

  const g3 = await postJson('/api/v1/auth/google', { email: 'diana.vance@arsp.internal', idToken: 'invalid.bogus.jwt' });
  assert('Google login with forged idToken is rejected with 401', g3.status === 401 && !g3.body.token);

  // --- C-02: Microsoft OAuth Security ---
  console.log('\n--- 2. C-02 Microsoft OAuth Verification ---');
  const m1 = await postJson('/api/v1/auth/microsoft', { email: 'diana.vance@arsp.internal' });
  assert('Microsoft login without accessToken is rejected with 401', m1.status === 401 && !m1.body.token, `Status: ${m1.status}`);

  const m2 = await postJson('/api/v1/auth/microsoft', { email: 'diana.vance@arsp.internal', accessToken: '   ' });
  assert('Microsoft login with empty accessToken is rejected with 401', m2.status === 401 && !m2.body.token);

  const m3 = await postJson('/api/v1/auth/microsoft', { email: 'diana.vance@arsp.internal', accessToken: 'invalid_ms_token' });
  assert('Microsoft login with invalid accessToken is rejected with 401', m3.status === 401 && !m3.body.token);

  // --- C-03: Password Authentication & Backdoor Removal ---
  console.log('\n--- 3. C-03 Password Authentication & Backdoor Removal ---');
  const p1 = await postJson('/api/v1/auth/login', { email: 'diana.vance@arsp.internal', password: 'Password123!' });
  assert('Legitimate login with correct password succeeds (200 OK)', p1.status === 200 && Boolean(p1.body.token));

  const p2 = await postJson('/api/v1/auth/login', { email: 'diana.vance@arsp.internal', password: 'admin' });
  assert('Backdoor attempt with password="admin" is rejected with 401', p2.status === 401 && !p2.body.token);

  const p3 = await postJson('/api/v1/auth/login', { email: 'diana.vance@arsp.internal', password: 'password' });
  assert('Backdoor attempt with password="password" is rejected with 401', p3.status === 401 && !p3.body.token);

  const p4 = await postJson('/api/v1/auth/login', { email: 'diana.vance@arsp.internal', password: '12345678' });
  assert('Backdoor attempt with password="12345678" is rejected with 401', p4.status === 401 && !p4.body.token);

  const p5 = await postJson('/api/v1/auth/login', { email: 'diana.vance@arsp.internal', password: 'WrongPassword999!' });
  assert('Login with wrong password is rejected with 401', p5.status === 401 && !p5.body.token);

  const p6 = await postJson('/api/v1/auth/login', { email: 'diana.vance@arsp.internal' });
  assert('Login with missing password is rejected with 400', p6.status === 400);

  // --- C-04: Cryptographic Key Signing and Fail-Safe Startup ---
  console.log('\n--- 4. C-04 Cryptographic Keys and Fail-Safe Startup ---');
  const { generateToken, verifyToken } = require('../backend/dist/auth/crypto.js');
  const token = generateToken({ sub: 'u-1', email: 'diana.vance@arsp.internal', role: 'Platform Admin', tenantId: 'tenant-acme' });
  assert('generateToken produces signed JWT string', typeof token === 'string' && token.split('.').length === 3);

  const decoded = verifyToken(token);
  assert('verifyToken correctly validates legitimate token', decoded && decoded.sub === 'u-1' && decoded.role === 'Platform Admin');

  const tamperedToken = token.slice(0, -5) + 'XXXXX';
  assert('verifyToken rejects tampered signature token', verifyToken(tamperedToken) === null);

  // Test missing JWT_SECRET validation
  const { validateEnv } = require('../backend/dist/config/env.js');
  let missingKeyError = false;
  try {
    validateEnv({ NODE_ENV: 'development', DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/arsp_crm', ENCRYPTION_SALT: 'arsp-crm-encryption-salt-2026' });
  } catch (err) {
    missingKeyError = err.message.includes('JWT_SECRET');
  }
  assert('validateEnv rejects startup when JWT_SECRET is missing', missingKeyError);

  // Test sample key rejection in production mode using child process
  const { execSync } = require('child_process');
  let prodSampleKeyExited = false;
  try {
    execSync('node -e "const { validateEnv } = require(\'./backend/dist/config/env.js\'); validateEnv({ NODE_ENV: \'production\', DATABASE_URL: \'postgresql://postgres:postgres@localhost:5432/arsp_crm\', JWT_SECRET: \'arsp-crm-enterprise-super-secure-jwt-secret-key-2026\', ENCRYPTION_SALT: \'arsp-crm-encryption-salt-2026\' });"', { stdio: 'pipe' });
  } catch (err) {
    prodSampleKeyExited = err.status === 1 && (err.stderr.toString().includes('CRITICAL SECURITY ERROR') || err.stdout.toString().includes('CRITICAL SECURITY ERROR'));
  }
  assert('validateEnv terminates process (exit 1) on sample JWT_SECRET in production mode', prodSampleKeyExited);

  console.log('\n======================================================================');
  console.log(` PHASE 1 RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
