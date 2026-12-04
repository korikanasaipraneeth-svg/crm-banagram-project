const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:5000';

async function login(email, password) {
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return { status: res.status, data };
}

function loadNavigationSearch() {
  // Compile roleUtils.ts and navigationSearch.ts on the fly for Node verification
  const feSrc = path.resolve(__dirname, '../../frontend/src');
  const roleUtilsCode = ts.transpileModule(
    fs.readFileSync(path.join(feSrc, 'utils/roleUtils.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText;
  const navSearchCode = ts.transpileModule(
    fs.readFileSync(path.join(feSrc, 'services/navigationSearch.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText;

  const roleMod = { exports: {} };
  new Function('exports', 'module', roleUtilsCode)(roleMod.exports, roleMod);
  const navMod = { exports: {} };
  const customRequire = (id) => {
    if (id.includes('roleUtils')) return roleMod.exports;
    if (id.includes('crmStorage')) return {};
    throw new Error(`Unexpected import: ${id}`);
  };
  new Function('exports', 'module', 'require', navSearchCode)(navMod.exports, navMod, customRequire);
  return navMod.exports.searchDashboardNavigation;
}

(async () => {
  console.log('=== GLOBAL DASHBOARD SEARCH VERIFICATION SUITE ===');
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  const searchDashboardNavigation = loadNavigationSearch();

  // 1. Frontend Navigation Search Tests (all 13 keywords + role scoping)
  const navKeywords = [
    ['work', 'Department Head', 'Work Assignment', '/app/department/assignments'],
    ['employee', 'Department Head', 'Employee Management', '/app/department/employees'],
    ['task', 'Department Head', 'Task & Activity', '/app/department/tasks'],
    ['attendance', 'Department Head', 'Attendance & Workforce', '/app/department/attendance'],
    ['customer', 'Department Head', 'Customer Management', '/app/department/customers'],
    ['lead', 'Department Head', 'Lead & Sales', '/app/department/leads-sales'],
    ['deal', 'Department Head', 'Lead & Sales', '/app/department/leads-sales'],
    ['ticket', 'Department Head', 'Tickets & Support', '/app/department/support'],
    ['finance', 'Department Head', 'Department Finance', '/app/department/finance'],
    ['department', 'Department Head', 'Department Dashboard', '/app/dashboard'],
    ['performance', 'Department Head', 'Performance & Targets', '/app/department/performance'],
    ['orders', 'Department Head', 'Orders & Products', '/app/department/orders-products'],
    ['products', 'Department Head', 'Orders & Products', '/app/department/orders-products'],
  ];

  await test('Navigation Search: all 13 keywords match registered Department Head modules & real routes', () => {
    for (const [kw, role, expectedName, expectedPath] of navKeywords) {
      const res = searchDashboardNavigation(`  ${kw.toUpperCase()}  `, role);
      assert.ok(res.length > 0, `Expected navigation match for "${kw}"`);
      assert.ok(
        res.some((r) => r.title === expectedName && r.targetUrl === expectedPath),
        `Expected "${expectedName}" (${expectedPath}) for "${kw}", got: ${res.map((x) => x.title).join(', ')}`
      );
    }
  });

  await test('Navigation Search: Customer role strictly isolated to Customer Portal tabs', () => {
    const res = searchDashboardNavigation('employee', 'Customer / Client');
    assert.equal(res.length, 0, 'Customer should not see Employee Management');
    const ticketRes = searchDashboardNavigation('ticket', 'Customer / Client');
    assert.ok(ticketRes.some((r) => r.targetUrl === '/app/dashboard?tab=tickets'));
  });

  // 2. Backend Search API Security & Functional Tests
  await test('Backend Search: unauthenticated request rejected with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/search?q=work`);
    assert.equal(res.status, 401);
  });

  const deptAuth = await login('dept.head@acme.com', 'Password123!');
  const custAuth = await login('rachel.green@vertextech.com', 'Password123!');
  const deptToken = deptAuth.data?.token;
  const custToken = custAuth.data?.token;

  await test('Backend Search: Department Head authenticates & searches all 13 keywords cleanly', async () => {
    assert.ok(deptToken, 'Department Head login token required');
    for (const [kw] of navKeywords) {
      const res = await fetch(`${BASE_URL}/api/v1/search?q=${encodeURIComponent(` ${kw} `)}`, {
        headers: { Authorization: `Bearer ${deptToken}`, 'x-tenant-id': 'tenant-acme' },
      });
      assert.equal(res.status, 200, `Search for "${kw}" returned ${res.status}`);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.ok(Array.isArray(body.results));
      assert.ok(body.counts && typeof body.counts.ALL === 'number');
    }
  });

  await test('Backend Search: Employee DB query returns real records with Department Head routes', async () => {
    const empRes = await fetch(`${BASE_URL}/api/v1/search?q=gmail&category=EMPLOYEE`, {
      headers: { Authorization: `Bearer ${deptToken}`, 'x-tenant-id': 'tenant-acme' },
    });
    assert.equal(empRes.status, 200);
    const empBody = await empRes.json();
    assert.ok(empBody.results.length > 0, 'Expected real employee records for "gmail"');
    assert.ok(empBody.results.every((r) => r.type === 'EMPLOYEE'));
    assert.ok(empBody.results[0].targetUrl.startsWith('/app/department/employees'));
  });

  await test('Backend Search: Cross-tenant header rejected with 403 for non-Platform Admin', async () => {
    const res = await fetch(`${BASE_URL}/api/v1/search?q=acme`, {
      headers: { Authorization: `Bearer ${deptToken}`, 'x-tenant-id': 'tenant-other' },
    });
    assert.equal(res.status, 403);
  });

  await test('Backend Search: Customer role cannot access internal Leads, Deals, Tasks, or Employees', async () => {
    assert.ok(custToken, 'Customer login token required');
    const res = await fetch(`${BASE_URL}/api/v1/search?q=a`, {
      headers: { Authorization: `Bearer ${custToken}`, 'x-tenant-id': 'tenant-acme' },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.counts.LEAD, 0);
    assert.equal(body.counts.DEAL, 0);
    assert.equal(body.counts.TASK, 0);
    assert.equal(body.counts.EMPLOYEE, 0);
  });

  console.log(`\nGlobal Search Test Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
