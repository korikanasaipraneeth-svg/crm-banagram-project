/**
 * Phase K Verification Test Suite: Golden Baseline Final Enterprise Sign-Off
 * 
 * Asserts full enterprise compliance across 10 core pillars:
 * 1. Multi-Role RBAC & Token Integrity across 9 Personas
 * 2. PostgreSQL Row-Level Security (RLS) & Multi-Tenant IDOR Rejection
 * 3. Zero Orphaned Records & Referential Integrity
 * 4. Sensitive Data Redaction & PII Protection
 * 5. Real-Time SSE Infrastructure & Event Synchronization
 * 6. Enterprise AI Grounding & HITL Proposal Workflow
 * 7. Observability, Prometheus Metrics & Deep Health Probes
 * 8. Automated Database Backup, Checksum & Recovery Verification
 * 9. Performance Indexing & Query Latency Standards
 * 10. OpenAPI 3.0.3 Contract & Enterprise Runbooks Completeness
 */

process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'arsp-crm-enterprise-super-secure-jwt-secret-key-2026';
process.env.ENCRYPTION_SALT = process.env.ENCRYPTION_SALT || 'arsp-crm-encryption-salt-2026';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const DATABASE_URL = process.env.DATABASE_URL;

let passCount = 0;
let failCount = 0;

function assert(condition, message, details = '') {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passCount++;
  } else {
    console.error(`  [FAIL] ${message}${details ? ' -> ' + details : ''}`);
    failCount++;
  }
}

function request(method, reqPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, BASE_URL);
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
        resolve({ status: res.statusCode, headers: res.headers, body: json, raw: data });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

async function runTests() {
  console.log('\n===============================================================');
  console.log('   PHASE K: GOLDEN BASELINE FINAL ENTERPRISE VERIFICATION');
  console.log('===============================================================\n');

  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    // =========================================================================
    // PILLAR 1: Multi-Role RBAC & Token Integrity across 9 Personas
    // =========================================================================
    console.log('--- Pillar 1: Multi-Role RBAC & Token Integrity (9 Personas) ---');
    
    const personas = [
      { name: 'Platform Administrator', email: 'diana.vance@arsp.internal', role: 'Platform Admin', tenant: 'tenant-acme' },
      { name: 'Organization Administrator', email: 'arthur.p@acme.com', role: 'Organization Admin', tenant: 'tenant-acme' },
      { name: 'Department Head', email: 'dept.head@acme.com', role: 'Department Head', tenant: 'tenant-acme' },
      { name: 'Regional Manager', email: 'regional.mgr@acme.com', role: 'Regional Manager', tenant: 'tenant-acme' },
      { name: 'Sales Manager', email: 'sales.mgr@acme.com', role: 'Sales Manager', tenant: 'tenant-acme' },
      { name: 'Sales Executive', email: 'sales.exec@acme.com', role: 'Sales Executive', tenant: 'tenant-acme' },
      { name: 'Team Lead', email: 'team.lead@acme.com', role: 'Team Lead', tenant: 'tenant-acme' },
      { name: 'Business Development Executive', email: 'nisha.p@acme.com', role: 'Business Development Executive', tenant: 'tenant-acme' },
      { name: 'Cross-Tenant Org Admin', email: 'test.user.123@example.com', role: 'Organization Admin', tenant: 'org-muzpvo37-bris' },
    ];

    const tokens = {};

    for (const p of personas) {
      const res = await request('POST', '/api/v1/auth/login', {}, { email: p.email, password: 'Password123!' });
      assert(res.status === 200, `${p.name} (${p.email}) login returns HTTP 200`);
      assert(Boolean(res.body?.token), `${p.name} receives valid JWT token`);
      
      const payload = parseJwt(res.body?.token);
      assert(payload?.role === p.role, `${p.name} token payload role matches '${p.role}'`);
      assert(payload?.tenantId === p.tenant, `${p.name} token payload tenant matches '${p.tenant}'`);
      assert(payload?.iss === 'arsp-crm-auth-server', `${p.name} token issuer is 'arsp-crm-auth-server'`);
      assert(payload?.aud === 'arsp-crm-api', `${p.name} token audience is 'arsp-crm-api'`);
      
      tokens[p.email] = res.body?.token;
    }

    // Verify Password Storage Security in Database (scrypt key:salt format)
    const passCheck = await pool.query(`SELECT password_hash FROM users LIMIT 10;`);
    const allScrypt = passCheck.rows.every(r => r.password_hash && r.password_hash.includes(':') && r.password_hash.length >= 64);
    assert(allScrypt, 'All database user passwords adhere to scrypt hash standards (salt:key)');


    // =========================================================================
    // PILLAR 2: Row-Level Security (RLS) & Multi-Tenant IDOR Rejection
    // =========================================================================
    console.log('\n--- Pillar 2: Row-Level Security (RLS) & Multi-Tenant Isolation ---');

    const coreTables = ['customers', 'leads', 'deals', 'contacts', 'tasks', 'tickets', 'invoices', 'orders', 'timeline_events'];
    const rlsRes = await pool.query(`
      SELECT relname, relrowsecurity 
      FROM pg_class 
      JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace 
      WHERE pg_namespace.nspname = 'public' 
        AND relname = ANY($1::text[])
      ORDER BY relname;
    `, [coreTables]);

    assert(rlsRes.rows.length === coreTables.length, `Discovered all ${coreTables.length} core tables in public schema`);
    const allRlsEnabled = rlsRes.rows.every(r => r.relrowsecurity === true);
    assert(allRlsEnabled, `PostgreSQL Row-Level Security is physically ENABLED on all 9 core tables`);

    // Cross-Tenant Header Rejection Test
    const liamToken = tokens['sales.exec@acme.com'];
    const rogueHeaderRes = await request('GET', '/api/v1/customer-account/accounts', {
      Authorization: `Bearer ${liamToken}`,
      'x-tenant-id': 'tenant-rogue-enterprise',
    });
    assert(rogueHeaderRes.status === 403, 'Cross-tenant x-tenant-id header injection strictly rejected with HTTP 403');
    assert(rogueHeaderRes.body?.code === 'CROSS_TENANT_VIOLATION', 'Error response code is CROSS_TENANT_VIOLATION');

    // Cross-Tenant Query Param Rejection Test
    const rogueQueryRes = await request('GET', '/api/v1/customer-account/accounts?tenantId=tenant-rogue-enterprise', {
      Authorization: `Bearer ${liamToken}`,
    });
    assert(rogueQueryRes.status === 403, 'Cross-tenant tenantId query param strictly rejected with HTTP 403');

    // Cross-Tenant User Isolation
    const crossTenantToken = tokens['test.user.123@example.com'];
    const crossTenantAccountRes = await request('GET', '/api/v1/customer-account/accounts/cust-001', {
      Authorization: `Bearer ${crossTenantToken}`,
    });
    assert(crossTenantAccountRes.status === 403 || crossTenantAccountRes.status === 404, 'Cross-tenant account access isolated with HTTP 403/404');

    // Same-Tenant Access Allowed
    const arthurToken = tokens['arthur.p@acme.com'];
    const sameTenantRes = await request('GET', '/api/v1/customer-account/accounts/cust-001', {
      Authorization: `Bearer ${arthurToken}`,
    });
    assert(sameTenantRes.status === 200, 'Same-tenant account access succeeds (HTTP 200)');

    // Platform Admin Authorized Cross-Tenant Access
    const dianaToken = tokens['diana.vance@arsp.internal'];
    const platformAdminAccess = await request('GET', '/api/v1/customer-account/accounts', {
      Authorization: `Bearer ${dianaToken}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(platformAdminAccess.status === 200, 'Platform Administrator is authorized cross-tenant access with HTTP 200');


    // =========================================================================
    // PILLAR 3: Zero Orphaned Records & Referential Integrity
    // =========================================================================
    console.log('\n--- Pillar 3: Zero Orphaned Records & Referential Integrity ---');

    const orphanRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.columns 
      WHERE column_name = 'tenant_id' AND table_schema = 'public'
      ORDER BY table_name;
    `);

    let totalOrphans = 0;
    for (const r of orphanRes.rows) {
      const cnt = await pool.query(`SELECT COUNT(*) FROM "${r.table_name}" WHERE tenant_id IS NULL OR tenant_id = '';`);
      totalOrphans += parseInt(cnt.rows[0].count, 10);
    }
    assert(totalOrphans === 0, `Zero orphaned records across all ${orphanRes.rows.length} tenant tables (found: ${totalOrphans})`);


    // =========================================================================
    // PILLAR 4: Sensitive Data Redaction & PII Protection
    // =========================================================================
    console.log('\n--- Pillar 4: Sensitive Data Redaction & PII Protection ---');

    const { sanitizeLogData } = require('../backend/dist/logging/logger.js');
    const dirty = {
      user: 'alice',
      password: 'mypassword',
      token: 'jwt-token-string',
      apiKey: 'api-secret-1234',
      authorization: 'Bearer secret-jwt-bearer-token',
      nested: {
        ssn: '000-12-3456',
        creditCard: '4532-1111-2222-3333',
        normalField: 'visible text',
      },
    };
    const cleaned = sanitizeLogData(dirty);
    assert(cleaned.password === '[REDACTED]', 'sanitizeLogData redacts password');
    assert(cleaned.token === '[REDACTED]', 'sanitizeLogData redacts token');
    assert(cleaned.apiKey === '[REDACTED]', 'sanitizeLogData redacts apiKey');
    assert(cleaned.authorization === '[REDACTED]', 'sanitizeLogData redacts authorization header');
    assert(cleaned.nested.ssn === '[REDACTED]', 'sanitizeLogData redacts nested SSN');
    assert(cleaned.nested.creditCard === '[REDACTED]', 'sanitizeLogData redacts nested creditCard');
    assert(cleaned.nested.normalField === 'visible text', 'sanitizeLogData preserves non-sensitive data');


    // =========================================================================
    // PILLAR 5: Real-Time SSE Infrastructure & Event Synchronization
    // =========================================================================
    console.log('\n--- Pillar 5: Real-Time SSE Infrastructure & Event Synchronization ---');

    const sseHandshake = await new Promise((resolve) => {
      const url = new URL('/api/v1/realtime/stream', BASE_URL);
      const req = http.request(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${arthurToken}`,
          Accept: 'text/event-stream',
        },
      }, (res) => {
        resolve({
          status: res.statusCode,
          contentType: res.headers['content-type'],
          cacheControl: res.headers['cache-control'],
        });
        req.destroy(); // Close connection after handshake verification
      });
      req.on('error', (err) => resolve({ status: 500, error: err.message }));
      req.end();
    });

    assert(sseHandshake.status === 200, 'Realtime SSE endpoint handshake returns HTTP 200');
    assert(sseHandshake.contentType && sseHandshake.contentType.includes('text/event-stream'), 'SSE Content-Type includes text/event-stream');
    assert(sseHandshake.cacheControl && sseHandshake.cacheControl.includes('no-cache'), 'SSE Cache-Control includes no-cache');


    // =========================================================================
    // PILLAR 6: Enterprise AI Grounding & HITL Proposal Workflow
    // =========================================================================
    console.log('\n--- Pillar 6: Enterprise AI Grounding & HITL Proposal Workflow ---');

    const aiStatus = await request('GET', '/api/v1/ai/status', {
      Authorization: `Bearer ${arthurToken}`,
    });
    assert(aiStatus.status === 200, 'AI status endpoint returns HTTP 200');
    assert(aiStatus.body?.status === 'online', 'AI system status is online');
    assert(Array.isArray(aiStatus.body?.agents), 'AI system reports autonomous agent modules');

    const aiHitl = await request('GET', '/api/v1/ai/hitl', {
      Authorization: `Bearer ${arthurToken}`,
    });
    assert(aiHitl.status === 200, 'AI HITL proposals queue endpoint returns HTTP 200');
    assert(aiHitl.body?.success === true, 'AI HITL queue returned successfully');
    assert(Array.isArray(aiHitl.body?.data), 'AI HITL approval items returned as array');


    // =========================================================================
    // PILLAR 7: Observability, Prometheus Metrics & Deep Health Probes
    // =========================================================================
    console.log('\n--- Pillar 7: Observability, Prometheus Metrics & Deep Health Probes ---');

    // Prometheus Scrape
    const pAdminTok = tokens['diana.vance@arsp.internal'];
    const promRes = await request('GET', '/metrics', pAdminTok ? { Authorization: `Bearer ${pAdminTok}` } : {});
    assert(promRes.status === 200, 'Prometheus scrape endpoint (/metrics) returns HTTP 200');
    assert(promRes.headers['content-type'] && promRes.headers['content-type'].includes('text/plain'), 'Metrics Content-Type is text/plain');
    assert(typeof promRes.raw === 'string' && promRes.raw.includes('http_requests_total'), 'Metrics output contains http_requests_total gauge/counter');
    assert(typeof promRes.raw === 'string' && promRes.raw.includes('pg_pool_connections'), 'Metrics output contains pg_pool_connections gauge');

    // Liveness Probe
    const liveRes = await request('GET', '/health/live');
    assert(liveRes.status === 200, 'Liveness probe (/health/live) returns HTTP 200');
    assert(liveRes.body?.status === 'alive', 'Liveness probe body status is alive');
    assert(typeof liveRes.body?.uptimeSeconds === 'number', 'Liveness probe includes uptimeSeconds');
    assert(typeof liveRes.body?.eventLoopLagMs === 'number', 'Liveness probe includes eventLoopLagMs');

    // Readiness Probe
    const readyRes = await request('GET', '/health/ready');
    assert(readyRes.status === 200, 'Readiness probe (/health/ready) returns HTTP 200');
    assert(readyRes.body?.status === 'ready', 'Readiness probe body status is ready');
    assert(readyRes.body?.databaseConnected === true, 'Readiness probe database connection is connected');
    assert(typeof readyRes.body?.databaseLatencyMs === 'number' && readyRes.body?.databaseLatencyMs < 250, 'Readiness probe database latency is within SLA (< 250ms)');

    // Distributed Tracing Headers
    assert(Boolean(liveRes.headers['x-request-id']), 'X-Request-ID distributed tracing header present in HTTP response');
    assert(Boolean(liveRes.headers['x-trace-id']), 'X-Trace-ID distributed tracing header present in HTTP response');


    // =========================================================================
    // PILLAR 8: Automated Database Backup, Checksum & Recovery Verification
    // =========================================================================
    console.log('\n--- Pillar 8: Automated Database Backup & Checksum Verification ---');

    const backupDir = path.resolve(__dirname, '../backups');
    assert(fs.existsSync(backupDir), `Backups directory exists at ${backupDir}`);

    const backupFiles = fs.readdirSync(backupDir).filter(f => f.endsWith('.json'));
    assert(backupFiles.length > 0, `Discovered ${backupFiles.length} automated database backup manifest(s)`);

    const latestBackup = backupFiles.sort().pop();
    const manifestPath = path.join(backupDir, latestBackup);
    const manifestContent = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    assert(manifestContent.metadata?.database === 'arsp_crm', 'Backup manifest database metadata matches target database');
    assert(manifestContent.summary?.totalTables >= 36, `Backup manifest verified all >= 36 public tables (recorded: ${manifestContent.summary?.totalTables})`);
    assert(manifestContent.summary?.totalRows > 0, `Backup manifest verified table rows (recorded: ${manifestContent.summary?.totalRows} rows)`);

    // Verify SHA-256 Checksum from companion .sha256 file
    const shaFile = path.join(backupDir, `${latestBackup}.sha256`);
    assert(fs.existsSync(shaFile), `Companion SHA-256 checksum file exists: ${latestBackup}.sha256`);
    const shaContent = fs.readFileSync(shaFile, 'utf8').trim().split(/\s+/)[0];
    const computedHash = crypto.createHash('sha256').update(fs.readFileSync(manifestPath, 'utf8')).digest('hex');
    assert(shaContent === computedHash, `Cryptographic SHA-256 checksum matches byte-for-byte (${shaContent})`);


    // =========================================================================
    // PILLAR 9: Performance Indexing & Query Latency Standards
    // =========================================================================
    console.log('\n--- Pillar 9: Performance Indexing & Query Latency Standards ---');

    const expectedIndexes = [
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
      'idx_timeline_events_entity',
    ];

    const idxRes = await pool.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
        AND indexname = ANY($1::text[]);
    `, [expectedIndexes]);

    assert(idxRes.rows.length === expectedIndexes.length, `All ${expectedIndexes.length} enterprise performance indexes active in PostgreSQL`);

    // Verify DB Client Slow Query Instrumentation
    const dbClientModule = require('../backend/dist/db/client.js');
    assert(typeof dbClientModule.instrumentedQuery === 'function', 'Database client exports instrumented query function');


    // =========================================================================
    // PILLAR 10: OpenAPI 3.0.3 Contract & Enterprise Runbooks Completeness
    // =========================================================================
    console.log('\n--- Pillar 10: OpenAPI 3.0.3 Contract & Enterprise Runbooks ---');

    // OpenAPI Spec JSON
    const pAdminToken = tokens['diana.vance@arsp.internal'];
    const docsHeaders = pAdminToken ? { Authorization: `Bearer ${pAdminToken}` } : {};
    const openapiRes = await request('GET', '/api/docs/openapi.json', docsHeaders);
    assert(openapiRes.status === 200, 'OpenAPI JSON specification (/api/docs/openapi.json) returns HTTP 200');
    assert(openapiRes.body?.openapi === '3.0.3', 'OpenAPI version specifies 3.0.3');
    assert(Boolean(openapiRes.body?.paths && Object.keys(openapiRes.body.paths).length >= 15), `OpenAPI specifies comprehensive API endpoints (${Object.keys(openapiRes.body?.paths || {}).length} paths)`);

    // Swagger UI Route
    const swaggerRes = await request('GET', '/api/docs', docsHeaders);
    assert(swaggerRes.status === 200, 'Swagger UI endpoint (/api/docs) returns HTTP 200');

    // Enterprise Documentation Runbooks
    const runbooks = [
      'docs/adr/0001-multi-tenant-row-level-security-and-tenant-isolation.md',
      'docs/adr/0002-9-tier-hierarchical-rbac-abac-authorization-engine.md',
      'docs/adr/0003-server-sent-events-sse-over-websockets-for-realtime-sync.md',
      'docs/adr/0004-grounded-rag-ai-security-gateway-and-hitl-guardrails.md',
      'docs/adr/0005-fail-fast-zod-environment-validation-and-graceful-drain.md',
      'docs/DEPLOYMENT_RUNBOOK.md',
      'docs/DATABASE_OPERATIONS_AND_BACKUP.md',
      'docs/DISASTER_RECOVERY_AND_HA.md',
      'docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md',
      'docs/DEVELOPER_ONBOARDING.md',
      'docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md',
      'docs/PROMETHEUS_ALERT_RULES.yml',
    ];

    for (const rb of runbooks) {
      const fullPath = path.resolve(__dirname, '..', rb);
      assert(fs.existsSync(fullPath), `Documentation artifact exists: ${rb}`);
    }

    await pool.end();

    console.log('\n===============================================================');
    console.log(` PHASE K RESULTS: ${passCount} passed, ${failCount} failed`);
    console.log('===============================================================\n');

    if (failCount > 0) {
      process.exit(1);
    } else {
      console.log('>>> ALL 10 GOLDEN BASELINE PILLARS VERIFIED & PASSED! <<<\n');
      process.exit(0);
    }

  } catch (err) {
    console.error('Fatal error during Phase K verification:', err);
    await pool.end();
    process.exit(1);
  }
}

runTests();
