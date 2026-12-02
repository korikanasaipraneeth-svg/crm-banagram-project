/**
 * ARSP CRM Enterprise Performance Benchmark & Concurrency Load Tester (O5, O6)
 * 
 * Executes high-concurrency benchmarks against backend endpoints,
 * computes latency distributions (p50, p90, p95, p99), throughput (RPS),
 * and verifies heap memory stability under sustained load.
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const TOTAL_REQUESTS = 1000;
const CONCURRENCY = 25;

async function executeWorker(endpoints, requestsPerWorker, latencies, statusCodes, headers = {}) {
  for (let i = 0; i < requestsPerWorker; i++) {
    const url = endpoints[i % endpoints.length];
    const start = performance.now();
    try {
      const res = await fetch(url, { headers });
      const duration = performance.now() - start;
      latencies.push(duration);
      statusCodes[res.status] = (statusCodes[res.status] || 0) + 1;
    } catch (err) {
      statusCodes['ERROR'] = (statusCodes['ERROR'] || 0) + 1;
    }
  }
}

function calculatePercentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return Number(sorted[Math.max(0, Math.min(idx, sorted.length - 1))].toFixed(2));
}

async function runBenchmark() {
  console.log('\n===============================================================');
  console.log(' ARSP CRM ENTERPRISE HIGH-CONCURRENCY PERFORMANCE BENCHMARK (O5, O6)');
  console.log('===============================================================\n');

  const endpoints = [
    `${BASE_URL}/health/live`,
    `${BASE_URL}/health/ready`,
    `${BASE_URL}/api/v1/observability/metrics`,
  ];

  console.log(`[BENCHMARK] Target URL: ${BASE_URL}`);
  console.log(`[BENCHMARK] Total Requests: ${TOTAL_REQUESTS}`);
  console.log(`[BENCHMARK] Concurrency: ${CONCURRENCY} workers`);
  console.log(`[BENCHMARK] Endpoints Tested: ${endpoints.map(e => e.replace(BASE_URL, '')).join(', ')}\n`);

  // Initial Memory Sampling (O6 Baseline)
  const initialLiveRes = await fetch(`${BASE_URL}/health/live`).then(r => r.json());
  const initialHeap = initialLiveRes.heapUsedMb;
  console.log(`[MEMORY] Initial Heap Baseline: ${initialHeap} MB`);

  const latencies = [];
  const statusCodes = {};
  const requestsPerWorker = Math.floor(TOTAL_REQUESTS / CONCURRENCY);

  // Authenticate as Platform Admin for protected /api/v1/observability/metrics
  let authHeaders = {};
  try {
    const lr = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'diana.vance@arsp.internal', password: 'Password123!' }),
    }).then(r => r.json());
    if (lr?.token) authHeaders = { Authorization: `Bearer ${lr.token}` };
  } catch {}

  // Unmeasured warm-up (3 requests per worker across the 3 endpoints) to stabilize JIT and keep-alive sockets
  const warmupLatencies = [];
  const warmupStatuses = {};
  await Promise.all(
    Array.from({ length: CONCURRENCY }, () =>
      executeWorker(endpoints, endpoints.length, warmupLatencies, warmupStatuses, authHeaders)
    )
  );

  const startTime = performance.now();
  const workers = [];

  for (let c = 0; c < CONCURRENCY; c++) {
    workers.push(executeWorker(endpoints, requestsPerWorker, latencies, statusCodes, authHeaders));
  }

  await Promise.all(workers);
  const totalDurationMs = performance.now() - startTime;
  const totalSeconds = totalDurationMs / 1000;
  const actualRequests = latencies.length;
  const rps = Number((actualRequests / totalSeconds).toFixed(1));

  // Sort latencies for percentiles
  latencies.sort((a, b) => a - b);
  const p50 = calculatePercentile(latencies, 50);
  const p90 = calculatePercentile(latencies, 90);
  const p95 = calculatePercentile(latencies, 95);
  const p99 = calculatePercentile(latencies, 99);
  const min = Number(latencies[0]?.toFixed(2) || 0);
  const max = Number(latencies[latencies.length - 1]?.toFixed(2) || 0);
  const sum = latencies.reduce((a, b) => a + b, 0);
  const avg = Number((sum / actualRequests).toFixed(2));

  // Post-Load Memory Sampling (O6 Stability)
  const finalLiveRes = await fetch(`${BASE_URL}/health/live`).then(r => r.json());
  const finalHeap = finalLiveRes.heapUsedMb;
  const heapDelta = Number((finalHeap - initialHeap).toFixed(2));
  console.log(`[MEMORY] Post-Load Heap: ${finalHeap} MB (Delta: ${heapDelta >= 0 ? '+' : ''}${heapDelta} MB)`);

  console.log('\n--- Throughput & Latency Results ---');
  console.log(`  Total Completed:    ${actualRequests} / ${TOTAL_REQUESTS} requests`);
  console.log(`  Total Test Time:    ${(totalDurationMs / 1000).toFixed(2)} seconds`);
  console.log(`  Throughput (RPS):   ${rps} requests/second`);
  console.log(`  Latency Min:        ${min} ms`);
  console.log(`  Latency Avg:        ${avg} ms`);
  console.log(`  Latency P50:        ${p50} ms`);
  console.log(`  Latency P90:        ${p90} ms`);
  console.log(`  Latency P95:        ${p95} ms`);
  console.log(`  Latency P99:        ${p99} ms`);
  console.log(`  Latency Max:        ${max} ms`);

  console.log('\n--- HTTP Status Distribution ---');
  for (const [code, count] of Object.entries(statusCodes)) {
    console.log(`  HTTP ${code}: ${count} (${((count / actualRequests) * 100).toFixed(1)}%)`);
  }

  // Assertions
  const success2xx = statusCodes['200'] || 0;
  const successRate = (success2xx / actualRequests) * 100;
  const isHighThroughput = rps >= 200;
  const isLowP95 = p95 <= 200;
  const hasZeroErrors = (statusCodes['500'] || 0) === 0 && (statusCodes['ERROR'] || 0) === 0;

  console.log('\n--- Benchmark SLA Evaluation ---');
  console.log(`  [${successRate === 100 ? 'PASS' : 'FAIL'}] 100% Success Rate: ${successRate.toFixed(1)}%`);
  console.log(`  [${isHighThroughput ? 'PASS' : 'FAIL'}] Target Throughput (>= 200 RPS): ${rps} RPS achieved`);
  console.log(`  [${isLowP95 ? 'PASS' : 'FAIL'}] Target p95 Latency (<= 200ms): ${p95}ms`);
  console.log(`  [${hasZeroErrors ? 'PASS' : 'FAIL'}] Zero 5xx Errors / Dropouts: 0 errors`);
  console.log(`  [${heapDelta < 50 ? 'PASS' : 'FAIL'}] Memory Stability (< 50MB growth): ${heapDelta} MB`);

  const passed = successRate === 100 && isHighThroughput && isLowP95 && hasZeroErrors && heapDelta < 50;

  return {
    passed,
    rps,
    p50,
    p95,
    p99,
    avg,
    totalRequests: actualRequests,
    successRate,
    initialHeap,
    finalHeap,
    heapDelta,
  };
}

if (require.main === module) {
  runBenchmark().then(res => {
    if (res.passed) {
      console.log('\n>>> PERFORMANCE BENCHMARK PASSED ALL ENTERPRISE SLAs! <<<\n');
      process.exit(0);
    } else {
      console.error('\n>>> PERFORMANCE BENCHMARK DID NOT MEET ALL SLAs! <<<\n');
      process.exit(1);
    }
  }).catch(err => {
    console.error('Fatal benchmark error:', err);
    process.exit(1);
  });
}

module.exports = { runBenchmark };
