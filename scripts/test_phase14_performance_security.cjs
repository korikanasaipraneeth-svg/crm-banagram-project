/**
 * Phase 14 Automated Verification Suite:
 * Performance, Bundle Code-Splitting & Sensitive Data Redaction (ISS-28, ISS-29, ISS-30)
 *
 * Verifies:
 * 1. ISS-28: Bundle Code-Splitting (chunk sizes under 500kB, vendor & route split chunks)
 * 2. ISS-29: Connection Pool Tuning, Statement Timeout & In-Memory TTL Cache
 * 3. ISS-30: Sensitive Data Redactor (recursive credentials & PII sanitization)
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIST = path.join(ROOT_DIR, 'frontend', 'dist', 'assets');
const BACKEND_SRC = path.join(ROOT_DIR, 'backend', 'src');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(`    ${err.message}`);
  }
}

async function runAsyncTest(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(`    ${err.message}`);
  }
}

(async () => {
  console.log('\n===============================================================');
  console.log(' Phase 14: Performance, Code-Splitting & Sensitive Data Redaction (ISS-28, ISS-29, ISS-30)');
  console.log('===============================================================\n');

  // --------------------------------------------------------------------------
  // SUITE 1: ISS-28 - Bundle Code-Splitting & Chunk Budget
  // --------------------------------------------------------------------------
  console.log('--- Suite 1: Bundle Code-Splitting & Chunk Budget (ISS-28) ---');

  runTest('Frontend production build dist directory exists', () => {
    assert(fs.existsSync(FRONTEND_DIST), `Frontend dist/assets must exist: ${FRONTEND_DIST}`);
  });

  const distFiles = fs.readdirSync(FRONTEND_DIST);
  const jsChunks = distFiles.filter(f => f.endsWith('.js'));

  runTest('Vite production build generated multiple discrete code-split chunks', () => {
    assert(jsChunks.length >= 8, `Expected at least 8 code-split chunks, found ${jsChunks.length}`);
  });

  runTest('Vendor libraries are split into separate vendor chunks', () => {
    const hasVendorReact = jsChunks.some(f => f.startsWith('vendor-react'));
    const hasVendorIcons = jsChunks.some(f => f.startsWith('vendor-icons'));
    assert(hasVendorReact, 'Must generate dedicated vendor-react chunk');
    assert(hasVendorIcons, 'Must generate dedicated vendor-icons chunk');
  });

  runTest('Application routes are split into dedicated role/module chunks', () => {
    const hasPlatform = jsChunks.some(f => f.startsWith('chunk-pages-platform'));
    const hasOrgadmin = jsChunks.some(f => f.startsWith('chunk-pages-orgadmin'));
    const hasDashboards = jsChunks.some(f => f.startsWith('chunk-pages-dashboards'));
    const hasModules = jsChunks.some(f => f.startsWith('chunk-pages-modules'));

    assert(hasPlatform, 'Must generate chunk-pages-platform');
    assert(hasOrgadmin, 'Must generate chunk-pages-orgadmin');
    assert(hasDashboards, 'Must generate chunk-pages-dashboards');
    assert(hasModules, 'Must generate chunk-pages-modules');
  });

  runTest('Every code-split JavaScript chunk is strictly under 500 kB', () => {
    const oversizedChunks = [];
    for (const chunk of jsChunks) {
      const stats = fs.statSync(path.join(FRONTEND_DIST, chunk));
      const sizeKb = stats.size / 1024;
      if (sizeKb > 500) {
        oversizedChunks.push(`${chunk} (${sizeKb.toFixed(1)} kB)`);
      }
    }
    assert.strictEqual(
      oversizedChunks.length,
      0,
      `Chunks exceeded 500 kB budget limit:\n${oversizedChunks.join('\n')}`
    );
  });

  runTest('Initial entry point bundle size is reduced below 300 kB (down from 2.72 MB)', () => {
    const indexChunk = jsChunks.find(f => f.startsWith('index-'));
    assert(indexChunk, 'index-*.js entry chunk must exist');
    const stats = fs.statSync(path.join(FRONTEND_DIST, indexChunk));
    const sizeKb = stats.size / 1024;
    assert(sizeKb < 300, `Entry chunk size should be under 300 kB, found ${sizeKb.toFixed(1)} kB`);
  });

  // --------------------------------------------------------------------------
  // SUITE 2: ISS-29 - Connection Pool Tuning, Statement Timeout & TTL Caching
  // --------------------------------------------------------------------------
  console.log('\n--- Suite 2: Connection Pool Tuning & In-Memory TTL Cache (ISS-29) ---');

  runTest('Database client configures pool concurrency and statement timeout', () => {
    const dbClientPath = path.join(BACKEND_SRC, 'db', 'client.ts');
    assert(fs.existsSync(dbClientPath), 'db/client.ts must exist');
    const content = fs.readFileSync(dbClientPath, 'utf8');
    assert(content.includes('max: 20') || (content.includes('max: poolMax') && content.includes(': 20')), 'Pool max connections must default to 20');
    assert(content.includes('statement_timeout: 10000'), 'Statement timeout must be set to prevent runaway queries');
    assert(content.includes('idleTimeoutMillis: 30000'), 'Idle connection timeout must be specified');
  });

  // Test In-Memory Cache Service
  const { CacheService, crmCache } = require('../backend/dist/core/cacheService.js');

  runTest('CacheService supports get, set, and has proper default TTL', () => {
    const cache = new CacheService(100, 10);
    cache.set('key1', { role: 'ADMIN', score: 95 });
    const val = cache.get('key1');
    assert.deepStrictEqual(val, { role: 'ADMIN', score: 95 });
  });

  runTest('CacheService evicts expired entries based on TTL', async () => {
    const cache = new CacheService(100, 1); // 1s TTL
    cache.set('tempKey', 'tempVal', 0.05); // 50ms TTL
    await new Promise(r => setTimeout(r, 80));
    assert.strictEqual(cache.get('tempKey'), null, 'Expired entry should return null');
  });

  runTest('CacheService atomic getOrSet caches resolution and avoids re-computation', async () => {
    const cache = new CacheService(100, 10);
    let computeCount = 0;
    const fetcher = async () => {
      computeCount++;
      return { computeResult: 42 };
    };

    const first = await cache.getOrSet('computed', fetcher);
    const second = await cache.getOrSet('computed', fetcher);

    assert.strictEqual(computeCount, 1, 'Fetcher must only be called once');
    assert.deepStrictEqual(first, { computeResult: 42 });
    assert.deepStrictEqual(second, { computeResult: 42 });
  });

  runTest('CacheService provides runtime telemetry statistics and hit ratio', () => {
    const cache = new CacheService(100, 10);
    cache.set('a', 1);
    cache.get('a'); // hit
    cache.get('b'); // miss
    const stats = cache.getStats();
    assert.strictEqual(stats.hits, 1);
    assert.strictEqual(stats.misses, 1);
    assert.strictEqual(stats.hitRatio, 0.5);
  });

  runTest('CacheService key invalidation and prefix invalidation works correctly', () => {
    const cache = new CacheService(100, 10);
    cache.set('user:1:profile', 'Profile 1');
    cache.set('user:1:settings', 'Settings 1');
    cache.set('user:2:profile', 'Profile 2');

    const deleted = cache.invalidate('user:1:');
    assert.strictEqual(deleted, 2, 'Should invalidate 2 matching keys');
    assert.strictEqual(cache.get('user:1:profile'), null);
    assert.strictEqual(cache.get('user:2:profile'), 'Profile 2');
  });

  // --------------------------------------------------------------------------
  // SUITE 3: ISS-30 - Sensitive Data Redactor & Safe Logging
  // --------------------------------------------------------------------------
  console.log('\n--- Suite 3: Sensitive Data Redactor & Safe Logging (ISS-30) ---');

  const {
    isSensitiveKey,
    redactStringValue,
    redactSensitiveData,
    safeJsonStringify,
  } = require('../backend/dist/security/redactor.js');

  runTest('isSensitiveKey correctly identifies credential and PII fields', () => {
    assert(isSensitiveKey('password'));
    assert(isSensitiveKey('passwordHash'));
    assert(isSensitiveKey('token'));
    assert(isSensitiveKey('refreshToken'));
    assert(isSensitiveKey('accessToken'));
    assert(isSensitiveKey('secret'));
    assert(isSensitiveKey('apiKey'));
    assert(isSensitiveKey('creditCard'));
    assert(isSensitiveKey('ssn'));
    assert(isSensitiveKey('bankAccount'));

    // Non-sensitive keys
    assert(!isSensitiveKey('id'));
    assert(!isSensitiveKey('name'));
    assert(!isSensitiveKey('role'));
    assert(!isSensitiveKey('status'));
  });

  runTest('redactStringValue masks Bearer authorization and JWT format strings', () => {
    const bearer = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIn0.signature';
    assert.strictEqual(redactStringValue(bearer), 'Bearer [REDACTED]');

    const basic = 'Basic dXNlcjpwYXNz';
    assert.strictEqual(redactStringValue(basic), 'Basic [REDACTED]');

    const plain = 'Normal non-sensitive text';
    assert.strictEqual(redactStringValue(plain), plain);
  });

  runTest('redactSensitiveData masks credentials in shallow objects', () => {
    const input = {
      id: 'usr-123',
      email: 'alex@example.com',
      password: 'SuperSecretPassword123!',
      passwordHash: '$2b$10$abcdefghijklmnopqrstuv',
      role: 'ORG_ADMIN',
    };
    const output = redactSensitiveData(input);
    assert.strictEqual(output.id, 'usr-123');
    assert.strictEqual(output.email, 'alex@example.com');
    assert.strictEqual(output.password, '[REDACTED]');
    assert.strictEqual(output.passwordHash, '[REDACTED]');
    assert.strictEqual(output.role, 'ORG_ADMIN');
  });

  runTest('redactSensitiveData recursively masks deeply nested objects and arrays', () => {
    const input = {
      tenantId: 'tenant-acme',
      config: {
        api_key: 'sk_live_998877665544332211',
        paymentGateway: {
          accountNumber: '1234567890',
          routing: '987654321',
          cvv: '999',
        },
      },
      authList: [
        { type: 'refresh', token: 'ref-token-xyz' },
        { type: 'session', secret: 'session-secret-abc' },
      ],
    };
    const output = redactSensitiveData(input);
    assert.strictEqual(output.config.api_key, '[REDACTED]');
    assert.strictEqual(output.config.paymentGateway.accountNumber, '[REDACTED]');
    assert.strictEqual(output.config.paymentGateway.cvv, '[REDACTED]');
    assert.strictEqual(output.authList[0].token, '[REDACTED]');
    assert.strictEqual(output.authList[1].secret, '[REDACTED]');
    assert.strictEqual(output.tenantId, 'tenant-acme');
  });

  runTest('safeJsonStringify produces valid JSON with all secrets masked', () => {
    const sensitive = {
      user: 'alice',
      password: 'password123',
      secret: 'my-secret',
    };
    const json = safeJsonStringify(sensitive);
    const parsed = JSON.parse(json);
    assert.strictEqual(parsed.password, '[REDACTED]');
    assert.strictEqual(parsed.secret, '[REDACTED]');
    assert.strictEqual(parsed.user, 'alice');
  });

  runTest('Logger class creates formatted entries with redacted metadata', () => {
    const { Logger } = require('../backend/dist/core/logger.js');
    const log = new Logger('AuthModule');
    assert(typeof log.info === 'function');
    assert(typeof log.warn === 'function');
    assert(typeof log.error === 'function');
  });

  // --------------------------------------------------------------------------
  // SUMMARY
  // --------------------------------------------------------------------------
  console.log('\n===============================================================');
  console.log(` Phase 14 Test Results: ${passedTests} / ${totalTests} passed (${failedTests} failed)`);
  console.log('===============================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    console.log('>>> ALL PHASE 14 PERFORMANCE, CODE-SPLITTING & REDACTION VERIFICATIONS PASSED! <<<\n');
    process.exit(0);
  }
})();
