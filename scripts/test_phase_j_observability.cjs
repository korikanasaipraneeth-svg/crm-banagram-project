/**
 * Phase J Verification Test Suite: Observability, Monitoring & Performance Testing (O1–O8)
 * 
 * Asserts full compliance across:
 * - O1: Structured JSON Logging & Sensitive Field Redaction
 * - O2: Standard Prometheus / OpenMetrics Metrics Exporter
 * - O3: Deep Health Probes with PostgreSQL Latency & Pool Saturation
 * - O4: Distributed Tracing & X-Request-ID Header Propagation
 * - O5: High-Concurrency Performance Benchmark (Throughput & Latency SLAs)
 * - O6: Memory Stability & Resource Leak Prevention
 * - O7: Database Index Performance Audit & Slow Query Instrumentation
 * - O8: Prometheus Alerting Rules Specification & Endpoints
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passCount++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failCount++;
  }
}

async function runTests() {
  console.log('\n===============================================================');
  console.log('   PHASE J VERIFICATION: OBSERVABILITY & PERFORMANCE (O1-O8)');
  console.log('===============================================================\n');

  // -------------------------------------------------------------
  // O1: Structured JSON Logging & Sensitive Field Redaction
  // -------------------------------------------------------------
  console.log('--- Testing O1: Structured JSON Logging & Data Redaction ---');
  try {
    const loggerModule = require('../backend/dist/logging/logger.js');
    assert(typeof loggerModule.sanitizeLogData === 'function', 'sanitizeLogData function is exported');
    assert(!!loggerModule.logger, 'logger instance is exported');

    // Test sanitization of sensitive keys
    const dirtyData = {
      username: 'sales.rep@acme.com',
      password: 'supersecretpassword123',
      token: 'jwt.token.secret',
      apiKey: 'sk-proj-secretkey',
      auth: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xyz',
      nested: {
        ssn: '123-45-6789',
        creditCard: '4111-2222-3333-4444',
        safeProperty: 'unaffected value',
      },
    };
    const cleanData = loggerModule.sanitizeLogData(dirtyData);
    assert(cleanData.password === '[REDACTED]', 'Password field is redacted');
    assert(cleanData.token === '[REDACTED]', 'Token field is redacted');
    assert(cleanData.apiKey === '[REDACTED]', 'API key field is redacted');
    assert(cleanData.nested.ssn === '[REDACTED]', 'Nested SSN is redacted');
    assert(cleanData.nested.creditCard === '[REDACTED]', 'Nested Credit Card is redacted');
    assert(cleanData.nested.safeProperty === 'unaffected value', 'Non-sensitive properties are preserved');

    // Test X-Request-ID propagation on HTTP response
    const customReqId = `REQ-TEST-O1-${Date.now()}`;
    const customTraceId = `TRC-TEST-O1-${Date.now()}`;
    const res = await fetch(`${BASE_URL}/health/live`, {
      headers: {
        'x-request-id': customReqId,
        'x-trace-id': customTraceId,
      },
    });
    assert(res.headers.get('x-request-id') === customReqId, 'X-Request-ID header is propagated accurately');
    assert(res.headers.get('x-trace-id') === customTraceId, 'X-Trace-ID header is propagated accurately');
  } catch (err) {
    assert(false, `O1 logging assertion failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // O2: Prometheus / OpenMetrics Metrics Exporter
  // -------------------------------------------------------------
  console.log('\n--- Testing O2: Prometheus / OpenMetrics Metrics Endpoints ---');
  let adminHeaders = {};
  try {
    const lr = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'diana.vance@arsp.internal', password: 'Password123!' }),
    }).then(r => r.json());
    if (lr?.token) adminHeaders = { Authorization: `Bearer ${lr.token}` };
    // 1. JSON Telemetry Endpoint
    const jsonRes = await fetch(`${BASE_URL}/api/v1/observability/metrics`, { headers: adminHeaders });
    assert(jsonRes.status === 200, 'GET /api/v1/observability/metrics returns 200');
    assert(jsonRes.headers.get('content-type')?.includes('application/json'), 'Returns application/json');
    const jsonBody = await jsonRes.json();
    assert(jsonBody.success === true, 'JSON response has success: true');
    assert(typeof jsonBody.data?.uptimeSeconds === 'number', 'Reports uptimeSeconds gauge');
    assert(typeof jsonBody.data?.totalRequests === 'number', 'Reports totalRequests counter');
    assert(typeof jsonBody.data?.statusCodes?.['2xx'] === 'number', 'Reports 2xx status counter');
    assert(typeof jsonBody.data?.latencyMs?.p50 === 'number', 'Reports p50 latency');
    assert(typeof jsonBody.data?.latencyMs?.p95 === 'number', 'Reports p95 latency');
    assert(typeof jsonBody.data?.latencyMs?.p99 === 'number', 'Reports p99 latency');
    assert(typeof jsonBody.data?.database?.pool?.totalCount === 'number', 'Reports DB pool totalCount');
    assert(typeof jsonBody.data?.database?.pool?.idleCount === 'number', 'Reports DB pool idleCount');
    assert(typeof jsonBody.data?.database?.pool?.waitingCount === 'number', 'Reports DB pool waitingCount');
    assert(typeof jsonBody.data?.memoryUsageMb?.rss === 'number', 'Reports memory RSS gauge');
    assert(typeof jsonBody.data?.memoryUsageMb?.heapUsed === 'number', 'Reports heapUsed gauge');
    assert(typeof jsonBody.data?.eventLoopLagMs === 'number', 'Reports eventLoopLagMs');

    // 2. Standard Prometheus Text Endpoint (/metrics)
    const promRes = await fetch(`${BASE_URL}/metrics?format=prometheus`, { headers: adminHeaders });
    assert(promRes.status === 200, 'GET /metrics?format=prometheus returns 200');
    assert(promRes.headers.get('content-type')?.includes('text/plain'), 'Content-Type is text/plain; version=0.0.4');
    const promText = await promRes.text();
    assert(promText.includes('arsp_uptime_seconds'), 'Prometheus output includes arsp_uptime_seconds');
    assert(promText.includes('http_requests_total'), 'Prometheus output includes http_requests_total');
    assert(promText.includes('http_request_duration_ms'), 'Prometheus output includes http_request_duration_ms');
    assert(promText.includes('pg_pool_connections'), 'Prometheus output includes pg_pool_connections');
    assert(promText.includes('pg_slow_queries_total'), 'Prometheus output includes pg_slow_queries_total');
    assert(promText.includes('process_resident_memory_bytes'), 'Prometheus output includes process_resident_memory_bytes');
    assert(promText.includes('nodejs_heap_size_used_bytes'), 'Prometheus output includes nodejs_heap_size_used_bytes');
    assert(promText.includes('nodejs_eventloop_lag_ms'), 'Prometheus output includes nodejs_eventloop_lag_ms');

    // 3. Accept Header content negotiation
    const acceptRes = await fetch(`${BASE_URL}/metrics`, {
      headers: { ...adminHeaders, Accept: 'text/plain' },
    });
    assert(acceptRes.headers.get('content-type')?.includes('text/plain'), 'Negotiates Prometheus format via Accept header');
  } catch (err) {
    assert(false, `O2 metrics assertion failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // O3: Deep Health Probes with Latency Tracking
  // -------------------------------------------------------------
  console.log('\n--- Testing O3: Deep Health Probes (Liveness & Readiness) ---');
  try {
    // 1. Liveness Probe (/health/live)
    const liveRes = await fetch(`${BASE_URL}/health/live`);
    assert(liveRes.status === 200, 'GET /health/live returns HTTP 200');
    const liveBody = await liveRes.json();
    assert(liveBody.status === 'alive', 'Liveness status is "alive"');
    assert(liveBody.service === 'arsp-crm-backend', 'Liveness reports service identity');
    assert(typeof liveBody.uptimeSeconds === 'number', 'Liveness reports uptimeSeconds');
    assert(typeof liveBody.memoryRssMb === 'number', 'Liveness reports memoryRssMb');
    assert(typeof liveBody.heapUsedMb === 'number', 'Liveness reports heapUsedMb');
    assert(typeof liveBody.eventLoopLagMs === 'number', 'Liveness reports eventLoopLagMs');

    // 2. Readiness Probe (/health/ready)
    const readyRes = await fetch(`${BASE_URL}/health/ready`);
    assert(readyRes.status === 200, 'GET /health/ready returns HTTP 200');
    const readyBody = await readyRes.json();
    assert(readyBody.status === 'ready', 'Readiness status is "ready"');
    assert(readyBody.databaseConnected === true, 'Readiness confirms databaseConnected: true');
    assert(typeof readyBody.databaseLatencyMs === 'number', `Readiness reports DB latency: ${readyBody.databaseLatencyMs}ms`);
    assert(readyBody.databaseLatencyMs >= 0 && readyBody.databaseLatencyMs < 250, 'DB latency is within SLA threshold (< 250ms)');
    assert(readyBody.databaseStatus === 'healthy' || readyBody.databaseStatus === 'degraded', 'DB status is evaluated');
    assert(typeof readyBody.pool?.totalCount === 'number', 'Readiness includes pool totalCount');
    assert(typeof readyBody.pool?.idleCount === 'number', 'Readiness includes pool idleCount');
    assert(typeof readyBody.pool?.waitingCount === 'number', 'Readiness includes pool waitingCount');

    // 3. Consolidated /health Endpoint
    const healthRes = await fetch(`${BASE_URL}/health`);
    assert(healthRes.status === 200, 'GET /health returns HTTP 200');
    const healthBody = await healthRes.json();
    assert(healthBody.status === 'healthy', 'System health status is "healthy"');
    assert(!!healthBody.database && healthBody.database.connected === true, 'Health includes database status');
    assert(!!healthBody.telemetry, 'Health includes telemetry snapshot');
  } catch (err) {
    assert(false, `O3 health probes assertion failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // O4: Distributed Tracing & Request Context Propagation
  // -------------------------------------------------------------
  console.log('\n--- Testing O4: Distributed Tracing & Request Propagation ---');
  try {
    const traceTestId = `TRC-SPAN-${Date.now()}`;
    const testReq = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-trace-id': traceTestId,
      },
      body: JSON.stringify({ email: 'bad@login.com', password: 'wrong' }),
    });
    assert(testReq.headers.get('x-trace-id') === traceTestId, 'Trace ID preserved through authentication error pipeline');
    const respBody = await testReq.json();
    assert(!!respBody.requestId, 'Error envelope contains correlated requestId');
  } catch (err) {
    assert(false, `O4 tracing assertion failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // O5 & O6: High-Concurrency Benchmark & Memory Stability
  // -------------------------------------------------------------
  console.log('\n--- Testing O5 & O6: High-Concurrency Benchmark & Memory Stability ---');
  try {
    const { runBenchmark } = require('./test_phase_j_performance_benchmark.cjs');
    assert(typeof runBenchmark === 'function', 'test_phase_j_performance_benchmark.cjs exports runBenchmark()');

    const benchResult = await runBenchmark();
    assert(benchResult.passed === true, 'High-concurrency load test passed all SLAs');
    assert(benchResult.totalRequests >= 500, `Completed ${benchResult.totalRequests} benchmark requests`);
    assert(benchResult.successRate === 100, 'Maintained 100% success rate under concurrency');
    assert(benchResult.rps >= 200, `Throughput ${benchResult.rps} RPS exceeds target (>= 200 RPS)`);
    assert(benchResult.p95 <= 200, `p95 Latency (${benchResult.p95}ms) meets SLA (<= 200ms)`);
    assert(benchResult.heapDelta < 50, `Heap memory growth (${benchResult.heapDelta}MB) verifies stability (< 50MB)`);
  } catch (err) {
    assert(false, `O5/O6 benchmark assertion failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // O7: Database Performance & Index Audit
  // -------------------------------------------------------------
  console.log('\n--- Testing O7: Database Performance & Index Verification ---');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
  try {
    const idxRes = await pool.query(`
      SELECT indexname, tablename 
      FROM pg_indexes 
      WHERE schemaname = 'public';
    `);
    const indexNames = new Set(idxRes.rows.map(r => r.indexname));

    const mandatoryIndexes = [
      'idx_customers_tenant_id',
      'idx_leads_tenant_id',
      'idx_deals_tenant_id',
      'idx_contacts_tenant_id',
      'idx_tasks_tenant_id',
      'idx_tickets_tenant_id',
      'idx_invoices_tenant_id',
      'idx_orders_tenant_id',
      'idx_leads_status',
      'idx_deals_stage',
      'idx_leads_created_at',
      'idx_deals_created_at',
    ];

    for (const idxName of mandatoryIndexes) {
      assert(indexNames.has(idxName), `Database performance index "${idxName}" is active`);
    }

    // Verify slow query tracking is wired into metrics
    const metricsRes = await fetch(`${BASE_URL}/api/v1/observability/metrics`, { headers: adminHeaders }).then(r => r.json());
    assert(typeof metricsRes.data?.database?.slowQueriesTotal === 'number', 'Telemetry tracks slowQueriesTotal');
    assert(typeof metricsRes.data?.database?.queryLatencyMs?.p95 === 'number', 'Telemetry tracks DB query latency p95');

    await pool.end();
  } catch (err) {
    assert(false, `O7 database index audit failed: ${err.message}`);
    await pool.end().catch(() => {});
  }

  // -------------------------------------------------------------
  // O8: Prometheus Alerting Rules Specification
  // -------------------------------------------------------------
  console.log('\n--- Testing O8: Prometheus Alerting Rules Specification ---');
  try {
    // 1. Alert Rules YAML File on Disk
    const alertYamlPath = path.resolve(__dirname, '../docs/PROMETHEUS_ALERT_RULES.yml');
    assert(fs.existsSync(alertYamlPath), 'docs/PROMETHEUS_ALERT_RULES.yml exists on disk');
    const alertYaml = fs.readFileSync(alertYamlPath, 'utf8');
    assert(alertYaml.includes('HighHttp5xxErrorRate'), 'Defines HighHttp5xxErrorRate alert');
    assert(alertYaml.includes('HighHttpLatencyP95'), 'Defines HighHttpLatencyP95 alert');
    assert(alertYaml.includes('DatabaseConnectionPoolExhausted'), 'Defines DatabaseConnectionPoolExhausted alert');
    assert(alertYaml.includes('DatabaseSlowQuerySpike'), 'Defines DatabaseSlowQuerySpike alert');
    assert(alertYaml.includes('NodeMemorySaturationRisk'), 'Defines NodeMemorySaturationRisk alert');
    assert(alertYaml.includes('NodeEventLoopLagHigh'), 'Defines NodeEventLoopLagHigh alert');

    // 2. Alert Rules API Endpoint
    const alertsApiRes = await fetch(`${BASE_URL}/api/v1/observability/alerts`, { headers: adminHeaders });
    assert(alertsApiRes.status === 200, 'GET /api/v1/observability/alerts returns 200');
    const alertsApiBody = await alertsApiRes.json();
    assert(alertsApiBody.success === true, 'Alerts API returns success: true');
    assert(Array.isArray(alertsApiBody.data) && alertsApiBody.data.length >= 6, `Alerts API exposes ${alertsApiBody.data?.length} alert rules`);
  } catch (err) {
    assert(false, `O8 alert rules assertion failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Final Test Summary
  // -------------------------------------------------------------
  console.log('\n===============================================================');
  console.log(`   PHASE J VERIFICATION COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('===============================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
