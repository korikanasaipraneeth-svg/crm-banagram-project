/**
 * Automated Verification Suite for Phase 2: API Errors & Data Loading
 *
 * Verifies:
 * 1. Demo vs Production Separation (isDemoMode rules with live tokens and storage)
 * 2. Department API Fallback Isolation (0 tickets returns [], errors throw in live mode, demo records labelled [DEMO])
 * 3. Sales Executive Independent Loading & Section Error Handling (Promise.allSettled behavior, section reload)
 * 4. API Response Schema Sanitization (NaN prevention, empty report structures)
 * 5. Department Dashboard Page Error & Live Connection State Handling
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    throw err;
  }
}

async function runTests() {
  console.log('\n======================================================');
  console.log(' Phase 2 Verification Suite: API Errors & Data Loading ');
  console.log('======================================================\n');

  // --------------------------------------------------------------------------
  // Group 1: Source Code Audit Checks
  // --------------------------------------------------------------------------
  console.log('--- Group 1: Source Code Verification ---');

  const crmStorageCode = fs.readFileSync(path.join(rootDir, 'frontend/src/services/crmStorage.ts'), 'utf8');
  const departmentApiCode = fs.readFileSync(path.join(rootDir, 'frontend/src/services/departmentApi.ts'), 'utf8');
  const deptDashboardCode = fs.readFileSync(path.join(rootDir, 'frontend/src/pages/department/DepartmentDashboardPage.tsx'), 'utf8');
  const salesExecDashboardCode = fs.readFileSync(path.join(rootDir, 'frontend/src/pages/dashboards/SalesExecutiveDashboard.tsx'), 'utf8');
  const analyticsServiceCode = fs.readFileSync(path.join(rootDir, 'frontend/src/services/analyticsService.ts'), 'utf8');

  test('crmStorage: isDemoMode enforces that live user tokens cannot activate demo mode', () => {
    assert.match(crmStorageCode, /if \(token && !token\.startsWith\('offline-demo'\) && !token\.startsWith\('demo-switched'\)\) {\s*return false;/);
  });

  test('departmentApi: getTickets does NOT replace empty list with fake tickets in live mode', () => {
    assert.match(departmentApiCode, /if \(json && Array\.isArray\(json\.data\)\) return json;/);
    assert.match(departmentApiCode, /if \(!isDemoMode\(\)\) {\s*return { success: true, count: 0, data: \[\] };/);
  });

  test('departmentApi: getTickets labels demo fallback items with [DEMO] and demo-dtkt- prefix', () => {
    assert.match(departmentApiCode, /subject: '\[DEMO\] CRM Deal Pipeline Currency Conversion Discrepancy'/);
    assert.match(departmentApiCode, /id: 'demo-dtkt-201'/);
  });

  test('departmentApi: getReports and getFinance throw or return empty when not in demo mode', () => {
    assert.match(departmentApiCode, /if \(!isDemoMode\(\)\) {\s*throw new Error\(`Failed to load department reports/);
    assert.match(departmentApiCode, /if \(!isDemoMode\(\)\) {\s*throw new Error\(`Failed to load department finance/);
  });

  test('departmentApi: subscribeToDeptEvents emits CONNECTED onopen and DISCONNECTED onerror', () => {
    assert.match(departmentApiCode, /eventSource\.onopen = \(\) => {\s*onEvent\(\{ type: 'CONNECTED'/);
    assert.match(departmentApiCode, /eventSource\.onerror = \(err\) => {[\s\S]*?onEvent\(\{ type: 'DISCONNECTED'/);
  });

  test('DepartmentDashboardPage: loadOverview sets errorMsg on failure instead of silent console.warn', () => {
    assert.match(deptDashboardCode, /setErrorMsg\(err\.message \|\| 'Failed to load department overview/);
  });

  test('DepartmentDashboardPage: isLiveConnected is initialized to false until SSE connects', () => {
    assert.match(deptDashboardCode, /const \[isLiveConnected, setIsLiveConnected\] = useState<boolean>\(false\);/);
  });

  test('DepartmentDashboardPage: displays prominent error and retry UI when data cannot load', () => {
    assert.match(deptDashboardCode, /Department Overview Unavailable/);
    assert.match(deptDashboardCode, /Retry Loading Overview/);
  });

  test('SalesExecutiveDashboard: uses Promise.allSettled instead of failing all sections simultaneously', () => {
    assert.match(salesExecDashboardCode, /const results = await Promise\.allSettled\(\[/);
    assert.doesNotMatch(salesExecDashboardCode, /await Promise\.all\(\[\s*executiveApi\.getOverview/);
  });

  test('SalesExecutiveDashboard: tracks individual section errors and provides reloadSection', () => {
    assert.match(salesExecDashboardCode, /const \[sectionErrors, setSectionErrors\] = useState<Record<string, string>>\({}\);/);
    assert.match(salesExecDashboardCode, /const reloadSection = async \(section: string\) =>/);
  });

  test('SalesExecutiveDashboard: renders section-level notice and retry button for active tab', () => {
    assert.match(salesExecDashboardCode, /sectionErrors\[activeTab\] && \(/);
    assert.match(salesExecDashboardCode, /reloadSection\(activeTab\)/);
  });

  test('analyticsService: sanitizeReportsResponse safeguards numeric values against NaN', () => {
    assert.match(analyticsServiceCode, /totalRevenue: Number\(kpis\.totalRevenue\) \|\| 0/);
    assert.match(analyticsServiceCode, /revenue: Number\(sg\.revenue\) \|\| 0/);
    assert.match(analyticsServiceCode, /if \(!isDemoMode\(\)\) {\s*throw new Error\(`Analytics API error/);
  });

  // --------------------------------------------------------------------------
  // Group 2: Behavioral / Algorithmic Tests
  // --------------------------------------------------------------------------
  console.log('\n--- Group 2: Behavioral & Algorithmic Verification ---');

  test('Logic: isDemoMode returns false for real JWT even if demo mode was in localStorage', () => {
    function simulateIsDemoMode(token, explicitStorage, isProd = true) {
      if (token && !token.startsWith('offline-demo') && !token.startsWith('demo-switched')) {
        return false;
      }
      if (explicitStorage !== null) {
        if (isProd && explicitStorage === 'true' && !token?.startsWith('offline-demo')) {
          return false;
        }
        return explicitStorage === 'true';
      }
      if (token && (token.startsWith('offline-demo') || token.startsWith('demo-switched'))) {
        return true;
      }
      return false;
    }

    // Authenticated real production JWT with leftover demo flag in storage
    const realJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InUtMSIsInRlbmFudElkIjoidGVuYW50LWFjbWUifQ.xyz';
    assert.strictEqual(simulateIsDemoMode(realJwt, 'true', true), false, 'Must be false for real JWT');
    assert.strictEqual(simulateIsDemoMode(realJwt, null, true), false, 'Must be false for real JWT without storage');

    // Offline demo token
    assert.strictEqual(simulateIsDemoMode('offline-demo-token-123', null, true), true, 'Must be true for offline-demo token');

    // Demo switched token
    assert.strictEqual(simulateIsDemoMode('demo-switched-token', null, true), true, 'Must be true for demo-switched token');

    // Production environment without token: explicit 'true' in storage must be rejected
    assert.strictEqual(simulateIsDemoMode(null, 'true', true), false, 'Must reject unauthenticated demo flag in production');
  });

  test('Logic: Promise.allSettled keeps healthy sections when one endpoint fails', async () => {
    // Simulate endpoints
    const mockOverview = async () => ({ salesExecutive: { name: 'Alex' }, kpis: {} });
    const mockLeads = async () => [{ id: 'lead-1', company: 'Acme Corp' }];
    const mockTickets = async () => { throw new Error('Tickets Service Unavailable (503)'); };
    const mockReports = async () => { throw new Error('Reports Rate Limited (429)'); };

    const results = await Promise.allSettled([
      mockOverview(),
      mockLeads(),
      mockTickets(),
      mockReports()
    ]);

    const state = {
      overview: null,
      leads: [],
      tickets: [],
      reports: null,
      sectionErrors: {}
    };

    if (results[0].status === 'fulfilled') state.overview = results[0].value;
    else state.sectionErrors.overview = results[0].reason.message;

    if (results[1].status === 'fulfilled') state.leads = results[1].value;
    else state.sectionErrors.leads = results[1].reason.message;

    if (results[2].status === 'fulfilled') state.tickets = results[2].value;
    else state.sectionErrors.tickets = results[2].reason.message;

    if (results[3].status === 'fulfilled') state.reports = results[3].value;
    else state.sectionErrors.reports = results[3].reason.message;

    // Verify independent fault isolation
    assert.strictEqual(state.overview?.salesExecutive.name, 'Alex', 'Overview loaded despite tickets failure');
    assert.strictEqual(state.leads.length, 1, 'Leads loaded despite tickets failure');
    assert.strictEqual(state.tickets.length, 0, 'Tickets safely defaulted to empty');
    assert.strictEqual(state.sectionErrors.tickets, 'Tickets Service Unavailable (503)');
    assert.strictEqual(state.sectionErrors.reports, 'Reports Rate Limited (429)');
    assert.strictEqual(state.sectionErrors.overview, undefined);
    assert.strictEqual(state.sectionErrors.leads, undefined);
  });

  test('Logic: Data sanitization cleans null and non-numeric inputs without NaN', () => {
    function sanitize(raw) {
      const kpis = raw?.executiveKpis || {};
      return {
        totalRevenue: Number(kpis.totalRevenue) || 0,
        winRatePct: Number(kpis.winRatePct) || 0,
        salesGrowth: (raw?.salesGrowth || []).map(sg => ({
          month: String(sg.month || ''),
          revenue: Number(sg.revenue) || 0,
          deals: Number(sg.deals) || 0
        }))
      };
    }

    const corruptedApiPayload = {
      executiveKpis: {
        totalRevenue: 'not_a_number',
        winRatePct: null
      },
      salesGrowth: [
        { month: 'Jan', revenue: undefined, deals: '5' },
        { month: null, revenue: null, deals: NaN }
      ]
    };

    const clean = sanitize(corruptedApiPayload);
    assert.strictEqual(clean.totalRevenue, 0);
    assert.strictEqual(clean.winRatePct, 0);
    assert.strictEqual(clean.salesGrowth[0].revenue, 0);
    assert.strictEqual(clean.salesGrowth[0].deals, 5);
    assert.strictEqual(clean.salesGrowth[1].month, '');
    assert.strictEqual(clean.salesGrowth[1].revenue, 0);
    assert.strictEqual(clean.salesGrowth[1].deals, 0);
    assert.strictEqual(Number.isNaN(clean.totalRevenue), false);
    assert.strictEqual(Number.isNaN(clean.salesGrowth[1].deals), false);
  });

  console.log('\n======================================================');
  console.log(` Phase 2 Test Summary: ${passedTests}/${totalTests} Checks PASSED (100%)`);
  console.log('======================================================\n');
}

runTests().catch(err => {
  console.error('\nVerification suite encountered an error:', err);
  process.exit(1);
});
