const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');
require('dotenv').config({ path: path.resolve(__dirname, '../../backend/.env') });

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

(async () => {
  console.log('=== PHASE 6A-1 OBSERVABILITY, RING BUFFER & HEALTH ENDPOINT TESTS ===');

  const obsMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/observability/observabilityService.js')).href);
  const dbMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/client.js')).href);
  const { SampleRingBuffer, ObservabilityService } = obsMod;
  const { getDbStatus, pool } = dbMod;

  // --- 1. Circular Buffer Unit Tests (9 cases) ---
  await test('RingBuffer: empty buffer returns [] and size 0', async () => {
    const rb = new SampleRingBuffer(5);
    assert.strictEqual(rb.size, 0);
    assert.strictEqual(rb.maxCapacity, 5);
    assert.deepStrictEqual(rb.toArray(), []);
  });

  await test('RingBuffer: one sample stored and returned', async () => {
    const rb = new SampleRingBuffer(5);
    rb.push(42);
    assert.strictEqual(rb.size, 1);
    assert.deepStrictEqual(rb.toArray(), [42]);
  });

  await test('RingBuffer: partially filled buffer preserves order', async () => {
    const rb = new SampleRingBuffer(5);
    rb.push(10);
    rb.push(20);
    rb.push(30);
    assert.strictEqual(rb.size, 3);
    assert.deepStrictEqual(rb.toArray(), [10, 20, 30]);
  });

  await test('RingBuffer: exactly full buffer preserves all elements', async () => {
    const rb = new SampleRingBuffer(4);
    [1, 2, 3, 4].forEach((v) => rb.push(v));
    assert.strictEqual(rb.size, 4);
    assert.deepStrictEqual(rb.toArray(), [1, 2, 3, 4]);
  });

  await test('RingBuffer: first overwrite evicts oldest element', async () => {
    const rb = new SampleRingBuffer(4);
    [1, 2, 3, 4, 5].forEach((v) => rb.push(v));
    assert.strictEqual(rb.size, 4);
    assert.deepStrictEqual(rb.toArray(), [2, 3, 4, 5]);
  });

  await test('RingBuffer: multiple wraparounds and oldest-to-newest ordering', async () => {
    const rb = new SampleRingBuffer(3);
    for (let i = 1; i <= 10; i++) rb.push(i);
    assert.strictEqual(rb.size, 3);
    assert.deepStrictEqual(rb.toArray(), [8, 9, 10]);
  });

  await test('RingBuffer: maximum capacity enforced and toArray returns defensive copy', async () => {
    const rb = new SampleRingBuffer(3);
    [10, 20, 30, 40].forEach((v) => rb.push(v));
    const arr = rb.toArray();
    arr[0] = 9999;
    assert.deepStrictEqual(rb.toArray(), [20, 30, 40]);
    assert.strictEqual(rb.size, 3);
  });

  await test('RingBuffer: statistical calculations accurate after wraparound', async () => {
    const rb = new SampleRingBuffer(5);
    [1000, 2000, 10, 20, 30, 40, 50].forEach((v) => rb.push(v));
    const stats = ObservabilityService.summarizeSamples(rb.toArray());
    assert.strictEqual(stats.min, 10);
    assert.strictEqual(stats.max, 50);
    assert.strictEqual(stats.avg, 30);
    assert.strictEqual(stats.p50, 30);
    assert.strictEqual(stats.p95, 50);
  });

  // --- 2. Snapshot Cache Unit Tests (8 cases) ---
  await test('SnapshotCache: empty data returns zeroed latency metrics', async () => {
    ObservabilityService.resetForTesting();
    const m = ObservabilityService.getMetrics();
    assert.strictEqual(m.latencyMs.p50, 0);
    assert.strictEqual(m.latencyMs.p95, 0);
    assert.strictEqual(m.database.queryLatencyMs.p95, 0);
  });

  await test('SnapshotCache: cache miss computes fresh metrics and cache hit reuses snapshot', async () => {
    ObservabilityService.resetForTesting();
    ObservabilityService.setSnapshotTtlMs(250);
    ObservabilityService.recordDbQuery(12.5);
    const m1 = ObservabilityService.getMetrics();
    assert.strictEqual(m1.database.queryLatencyMs.p50, 12.5);

    // Mutate underlying buffer within cache window -> cache hit still returns 12.5
    ObservabilityService.recordDbQuery(99.5);
    const m2 = ObservabilityService.getMetrics();
    assert.strictEqual(m2.database.queryLatencyMs.p50, 12.5);
  });

  await test('SnapshotCache: expiration triggers fresh aggregation with new buffer updates', async () => {
    ObservabilityService.resetForTesting();
    ObservabilityService.setSnapshotTtlMs(40);
    ObservabilityService.recordDbQuery(10);
    const m1 = ObservabilityService.getMetrics();
    assert.strictEqual(m1.database.queryLatencyMs.p95, 10);

    ObservabilityService.recordDbQuery(80);
    await new Promise((r) => setTimeout(r, 60));
    const m2 = ObservabilityService.getMetrics();
    assert.strictEqual(m2.database.queryLatencyMs.p95, 80);
  });

  await test('SnapshotCache: concurrent requests within TTL return identical values', async () => {
    ObservabilityService.resetForTesting();
    ObservabilityService.setSnapshotTtlMs(250);
    ObservabilityService.recordDbQuery(25);
    const results = await Promise.all(Array.from({ length: 10 }, () => Promise.resolve(ObservabilityService.getMetrics())));
    for (const r of results) {
      assert.strictEqual(r.database.queryLatencyMs.p50, 25);
    }
  });

  await test('SnapshotCache: returned snapshot is immutable to caller mutations', async () => {
    ObservabilityService.resetForTesting();
    ObservabilityService.setSnapshotTtlMs(250);
    ObservabilityService.recordDbQuery(15);
    const m1 = ObservabilityService.getMetrics();
    m1.latencyMs.p95 = 99999;
    m1.statusCodes['2xx'] = 99999;
    m1.database.queryLatencyMs.p50 = 99999;

    const m2 = ObservabilityService.getMetrics();
    assert.notStrictEqual(m2.latencyMs.p95, 99999);
    assert.notStrictEqual(m2.statusCodes['2xx'], 99999);
    assert.strictEqual(m2.database.queryLatencyMs.p50, 15);
  });

  await test('SnapshotCache: live process stats do not mutate or trigger sample aggregation', async () => {
    ObservabilityService.resetForTesting();
    ObservabilityService.setSnapshotTtlMs(500);
    ObservabilityService.recordDbQuery(18);
    const m1 = ObservabilityService.getMetrics();
    ObservabilityService.recordDbQuery(150);
    const live = ObservabilityService.getLiveProcessStats();
    assert.ok(typeof live.heapUsedMb === 'number' && live.heapUsedMb > 0);
    // Snapshot cache should still be intact at 18 (live did not bust or recompute it)
    const m2 = ObservabilityService.getMetrics();
    assert.strictEqual(m2.database.queryLatencyMs.p95, m1.database.queryLatencyMs.p95);
  });

  // --- 3. DB Readiness & Recovery Unit/Integration Tests ---
  await test('Readiness: DB available, stale cache reuse, DB failure propagation, and immediate recovery', async () => {
    const origQuery = pool.query.bind(pool);
    let queryCount = 0;

    // 1. Fresh DB available
    const ok1 = await getDbStatus(true, 1000);
    assert.strictEqual(ok1.connected, true);
    assert.strictEqual(ok1.status, 'healthy');

    // 2. Stale/cached check within 1000ms reuses without hitting pool.query
    pool.query = async (...args) => {
      queryCount++;
      return origQuery(...args);
    };
    const ok2 = await getDbStatus(false, 1000);
    assert.strictEqual(ok2.connected, true);
    assert.strictEqual(queryCount, 0);

    // 3. Simulated DB failure propagates immediately with forceFresh or expired window and is NOT cached as healthy
    pool.query = async () => {
      queryCount++;
      throw new Error('ECONNREFUSED simulated');
    };
    const fail1 = await getDbStatus(true, 1000);
    assert.strictEqual(fail1.connected, false);
    assert.strictEqual(fail1.status, 'unhealthy');

    // 4. Subsequent check after DB reconnects recovers immediately (failure was not cached)
    pool.query = async (...args) => {
      queryCount++;
      return origQuery(...args);
    };
    const rec = await getDbStatus(false, 1000);
    assert.strictEqual(rec.connected, true);
    assert.strictEqual(rec.status, 'healthy');

    pool.query = origQuery;
  });

  // --- 4. Live HTTP Endpoint Tests ---
  await test('HTTP Endpoints: /health/live, /health/ready, and /api/v1/observability/metrics contracts', async () => {
    const liveRes = await fetch(`${BASE_URL}/health/live`);
    assert.strictEqual(liveRes.status, 200);
    const liveJson = await liveRes.json();
    assert.strictEqual(liveJson.status, 'alive');
    assert.ok(typeof liveJson.heapUsedMb === 'number');
    assert.ok(typeof liveJson.eventLoopLagMs === 'number');

    const readyRes = await fetch(`${BASE_URL}/health/ready`);
    assert.strictEqual(readyRes.status, 200);
    const readyJson = await readyRes.json();
    assert.strictEqual(readyJson.status, 'ready');
    assert.strictEqual(readyJson.databaseConnected, true);

    const unauthMetrics = await fetch(`${BASE_URL}/api/v1/observability/metrics`);
    assert.strictEqual(unauthMetrics.status, 401);

    const lr = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'diana.vance@arsp.internal', password: 'Password123!' }),
    }).then((r) => r.json());
    assert.ok(lr.token, 'Platform admin login token required');

    const authMetrics = await fetch(`${BASE_URL}/api/v1/observability/metrics`, {
      headers: { Authorization: `Bearer ${lr.token}` },
    });
    assert.strictEqual(authMetrics.status, 200);
    const metricsJson = await authMetrics.json();
    assert.strictEqual(metricsJson.success, true);
    assert.ok(metricsJson.data.latencyMs && typeof metricsJson.data.latencyMs.p95 === 'number');
  });

  await pool.end();
  console.log(`\nPhase 6A-1 Test Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
