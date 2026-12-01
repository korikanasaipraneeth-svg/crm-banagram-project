const { Pool } = require('pg');
const { performance } = require('perf_hooks');

const BASE_URL = 'http://localhost:5000';
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm',
});

let passed = 0;
let failed = 0;

function assert(name, condition, detail = '') {
  if (condition) {
    console.log(`  [PASS] ${name}${detail ? ' -> ' + detail : ''}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${name}${detail ? ' -> ' + detail : ''}`);
    failed++;
  }
}

async function api(method, path, headers = {}, body = null) {
  const t0 = performance.now();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ms = performance.now() - t0;
  let data = null;
  try { data = await res.json(); } catch (_) {}
  return { status: res.status, data, ms };
}

function percentile(arr, p) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Number(sorted[idx].toFixed(2));
}

async function run() {
  console.log('======================================================================');
  console.log(' TENANTHRX CRM — COMPLETE HARDENING, PBAC & LATENCY VERIFICATION');
  console.log('======================================================================\n');

  // 1. PBAC & Role Normalization Unit Checks
  console.log('--- 1. Role Normalization & PBAC Policy Engine ---');
  const authPolicy = await import('../backend/dist/security/authorizationPolicy.js');
  const { normalizeRole, buildAuthorizationContext, AbacPolicyEngine, UserRole, PERMISSIONS } = authPolicy;

  assert('normalizeRole("Customer / Client") -> Customer', normalizeRole('Customer / Client') === UserRole.CUSTOMER);
  assert('normalizeRole("BDE") -> Business Development Executive', normalizeRole('BDE') === UserRole.BDE);
  assert('normalizeRole("Team Manager") -> Team Lead', normalizeRole('Team Manager') === UserRole.TEAM_LEAD);
  assert('normalizeRole("Sales Representative") -> Sales Executive', normalizeRole('Sales Representative') === UserRole.SALES_EXECUTIVE);
  assert('normalizeRole("HackerRole") -> null (deny-by-default)', normalizeRole('HackerRole') === null);

  const custCtx = buildAuthorizationContext({
    id: 'u-cust', email: 'c@test.com', name: 'Cust', role: 'Customer / Client', tenantId: 'tenant-acme', customerId: 'cust-1',
  });
  assert('Customer / Client does NOT inherit Sales Executive leads.read', !custCtx.permissions.has(PERMISSIONS.LEADS_READ));
  assert('Customer / Client does NOT inherit deals.read', !custCtx.permissions.has(PERMISSIONS.DEALS_READ));

  const unknownCtx = buildAuthorizationContext({
    id: 'u-unk', email: 'u@test.com', name: 'Unk', role: 'UnknownRole', tenantId: 'tenant-acme',
  });
  assert('Unknown role receives 0 permissions (deny-by-default)', unknownCtx.permissions.size === 0);

  const execCtx = buildAuthorizationContext({
    id: 'u-exec', email: 'e@test.com', name: 'Exec', role: UserRole.SALES_EXECUTIVE, tenantId: 'tenant-acme',
  });
  assert('PBAC denies cross-tenant READ', !AbacPolicyEngine.evaluatePolicy(execCtx, { resource: 'leads', action: 'READ', organizationId: 'tenant-globex' }).allowed);
  assert('PBAC denies Sales Exec APPROVE 20% discount', !AbacPolicyEngine.evaluatePolicy(execCtx, { resource: 'deals', action: 'APPROVE', organizationId: 'tenant-acme', discountPct: 20 }).allowed);
  assert('PBAC denies Sales Exec CONFIDENTIAL classification', !AbacPolicyEngine.evaluatePolicy(execCtx, { resource: 'documents', action: 'READ', organizationId: 'tenant-acme', classification: 'CONFIDENTIAL' }).allowed);
  assert('PBAC denies Sales Exec READ of unowned lead', !AbacPolicyEngine.evaluatePolicy(execCtx, { resource: 'leads', action: 'READ', organizationId: 'tenant-acme', ownerId: 'other-user' }).allowed);
  assert('PBAC allows Sales Exec READ of owned lead', AbacPolicyEngine.evaluatePolicy(execCtx, { resource: 'leads', action: 'READ', organizationId: 'tenant-acme', ownerId: 'u-exec' }).allowed);

  // 2. Security Endpoint Hardening
  console.log('\n--- 2. Endpoint Security & Privilege Escalation Prevention ---');
  const unauthGoogle = await api('POST', '/api/v1/auth/google-client-id', {}, { clientId: '123-abc.apps.googleusercontent.com' });
  assert('Unauthenticated POST /auth/google-client-id rejected (401)', unauthGoogle.status === 401, `status=${unauthGoogle.status}`);

  const orgGoogle = await api('POST', '/api/v1/auth/google-client-id', { Authorization: 'Bearer demo-org-token' }, { clientId: '123-abc.apps.googleusercontent.com' });
  assert('Non-Platform Admin POST /auth/google-client-id rejected (403)', orgGoogle.status === 403, `status=${orgGoogle.status}`);

  const custDynamic = await api('POST', '/api/v1/dynamic/action', { Authorization: 'Bearer demo-customer-token' }, { actionName: 'TEST', module: 'TEST' });
  assert('Customer POST /dynamic/action rejected (403)', custDynamic.status === 403, `status=${custDynamic.status}`);

  const crossTenantWorkforce = await api('GET', '/api/v1/organization-admin/workforce', {
    Authorization: 'Bearer demo-org-token',
    'x-tenant-id': 'tenant-globex',
  });
  assert('Cross-tenant x-tenant-id header rejected (403)', crossTenantWorkforce.status === 403, `status=${crossTenantWorkforce.status}`);

  // 3. Real PostgreSQL Workforce & Migrations Verification
  console.log('\n--- 3. Live PostgreSQL Workforce & Migration Integrity ---');
  const wf = await api('GET', '/api/v1/organization-admin/workforce', {
    Authorization: 'Bearer demo-org-token',
    'x-tenant-id': 'tenant-acme',
  });
  assert('GET /organization-admin/workforce returns 200', wf.status === 200);
  const empNames = (wf.data?.employees || []).map(e => e.name);
  assert('Workforce contains real DB user Ashapu Lokesh', empNames.includes('Ashapu Lokesh'));
  assert('Workforce contains NO mock Arthur Pendelton', !empNames.includes('Arthur Pendelton'));
  assert('Workforce contains NO mock Alex Vance', !empNames.includes('Alex Vance'));

  const tablesToCheck = ['departments', 'inbound_emails', 'inbound_email_accounts', 'sales_teams', 'lead_scoring_rules', 'saved_reports', 'sales_targets', 'automation_rules', 'crm_event_outbox'];
  for (const t of tablesToCheck) {
    const r = await pool.query('SELECT to_regclass($1) AS reg', [`public.${t}`]);
    assert(`PostgreSQL table "${t}" exists`, !!r.rows[0].reg);
  }

  // 4. Latency Benchmark (15 iterations per endpoint)
  console.log('\n--- 4. API Latency Benchmark (15 samples each) ---');
  const endpoints = [
    { name: 'GET /health', path: '/health', headers: {} },
    { name: 'GET /organization-admin/workforce', path: '/api/v1/organization-admin/workforce', headers: { Authorization: 'Bearer demo-org-token', 'x-tenant-id': 'tenant-acme' } },
    { name: 'GET /organization-admin/departments', path: '/api/v1/organization-admin/departments', headers: { Authorization: 'Bearer demo-org-token', 'x-tenant-id': 'tenant-acme' } },
    { name: 'GET /search?q=Lokesh', path: '/api/v1/search?q=Lokesh', headers: { Authorization: 'Bearer demo-org-token', 'x-tenant-id': 'tenant-acme' } },
  ];

  for (const ep of endpoints) {
    const times = [];
    for (let i = 0; i < 15; i++) {
      const r = await api('GET', ep.path, ep.headers);
      if (r.status === 200) times.push(r.ms);
    }
    const p50 = percentile(times, 50);
    const p95 = percentile(times, 95);
    const p99 = percentile(times, 99);
    assert(`${ep.name} P95 < 200ms`, p95 > 0 && p95 < 200, `P50=${p50}ms, P95=${p95}ms, P99=${p99}ms`);
  }

  await pool.end();
  console.log('\n======================================================================');
  console.log(` VERIFICATION COMPLETE: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================================');
  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
