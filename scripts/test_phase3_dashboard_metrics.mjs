/**
 * Phase 3 Verification Suite: Dashboard Metrics, Charts & Live Connection Status
 *
 * Verifies:
 * 1. Team Lead hardcoded KPIs remediation in TeamOverviewPage.tsx (Audit Item 9 / S.No. 2)
 * 2. Sales Manager metrics & zero-value fallbacks in SalesDashboardPage.tsx (Audit Item 10 / S.No. 6)
 * 3. Regional Manager API failure vs genuine zero results in RegionalDashboardPage.tsx (Audit Item 11 / S.No. 7)
 * 4. Real-time Live status indicator binding & SSE events (Audit Item 12 / S.No. 12 & 13)
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';

const ROOT_DIR = process.cwd();
let passed = 0;
let total = 0;

function runTest(name, fn) {
  total++;
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

console.log('\n--- Phase 3 Verification: Dashboard Metrics & Charts ---\n');

// ---------------------------------------------------------------------------
// 1. Team Lead KPIs & Live Indicator (TeamOverviewPage.tsx)
// ---------------------------------------------------------------------------
console.log('1. Verifying Team Lead KPIs & Live Status (TeamOverviewPage.tsx)...');
const teamOverviewPath = path.join(ROOT_DIR, 'frontend', 'src', 'pages', 'team', 'TeamOverviewPage.tsx');
const teamOverviewSrc = fs.readFileSync(teamOverviewPath, 'utf8');

runTest('TeamOverviewPage: Does not use silent hardcoded fallback { current: 47, target: 50 } without condition', () => {
  assert(!teamOverviewSrc.includes('overview?.kpis || {\n    dailyCalls: { current: 47'),
    'TeamOverviewPage still falls back directly to hardcoded 47 calls without dynamic computation');
});

runTest('TeamOverviewPage: Computes live aggregated metrics from overview.members when overview.kpis is missing', () => {
  assert(teamOverviewSrc.includes('computedFromMembers') && teamOverviewSrc.includes('callsToday'),
    'TeamOverviewPage does not compute metrics dynamically from members');
});

runTest('TeamOverviewPage: In demo mode, clearly labels demo KPIs with [DEMO]', () => {
  assert(teamOverviewSrc.includes('[DEMO] Outbound & follow-up outreach') && teamOverviewSrc.includes('[DEMO] Daily Quota'),
    'TeamOverviewPage does not label demo KPIs with [DEMO]');
});

runTest('TeamOverviewPage: In live mode with no members, falls back to genuine zero metrics', () => {
  assert(teamOverviewSrc.includes('liveEmptyKpis') && teamOverviewSrc.includes('No squad calls logged today'),
    'TeamOverviewPage does not define live empty zero metrics');
});

runTest('TeamOverviewPage: Binds "Live Engine Connected" dynamically to isLive state', () => {
  assert(teamOverviewSrc.includes('isLive ? \'Live Engine Connected\' : \'Live Engine Connecting...\''),
    'TeamOverviewPage does not bind Live Engine Connected text dynamically to isLive');
  assert(teamOverviewSrc.includes('isLive ? \'bg-emerald-400 animate-pulse\' : \'bg-amber-400\''),
    'TeamOverviewPage does not bind indicator pulse dynamically to isLive');
});

runTest('TeamOverviewPage: Renders explicit error screen on API failure with Retry button', () => {
  assert(teamOverviewSrc.includes('!overview && !loading && errorMsg'),
    'TeamOverviewPage does not check !overview && !loading && errorMsg');
  assert(teamOverviewSrc.includes('Failed to Load Squad Overview'),
    'TeamOverviewPage does not render "Failed to Load Squad Overview" error card');
  assert(teamOverviewSrc.includes('Retry Connection'),
    'TeamOverviewPage does not have Retry Connection button in error screen');
});

// ---------------------------------------------------------------------------
// 2. Sales Manager Metrics & Scope (SalesDashboardPage.tsx)
// ---------------------------------------------------------------------------
console.log('\n2. Verifying Sales Manager Metrics & Scope (SalesDashboardPage.tsx)...');
const salesDashboardPath = path.join(ROOT_DIR, 'frontend', 'src', 'pages', 'sales', 'SalesDashboardPage.tsx');
const salesDashboardSrc = fs.readFileSync(salesDashboardPath, 'utf8');

runTest('SalesDashboardPage: Does not mask 0 active deals with fallback "|| 2"', () => {
  assert(!salesDashboardSrc.includes('value={summary.activeDealsCount || 2}'),
    'SalesDashboardPage still uses summary.activeDealsCount || 2 fallback');
  assert(salesDashboardSrc.includes('value={summary.activeDealsCount ?? 0}'),
    'SalesDashboardPage does not use nullish coalescing summary.activeDealsCount ?? 0');
});

runTest('SalesDashboardPage: Does not mask 0 at-risk deals with fallback "|| 1"', () => {
  assert(!salesDashboardSrc.includes('value={summary.atRiskDealsCount || 1}'),
    'SalesDashboardPage still uses summary.atRiskDealsCount || 1 fallback');
  assert(salesDashboardSrc.includes('value={summary.atRiskDealsCount ?? 0}'),
    'SalesDashboardPage does not use nullish coalescing summary.atRiskDealsCount ?? 0');
});

runTest('SalesDashboardPage: Does not mask achievement with fallback "|| 89.6%" or target "|| 280000"', () => {
  assert(!salesDashboardSrc.includes('summary.targetAchievementPct || 89.6'),
    'SalesDashboardPage still uses fallback 89.6%');
  assert(!salesDashboardSrc.includes('summary.salesTarget || 280000'),
    'SalesDashboardPage still uses fallback 280000');
});

runTest('SalesDashboardPage: Avoids $NaNk by safely parsing totalPipeline', () => {
  assert(salesDashboardSrc.includes('(Number(summary.totalPipeline) || 0)'),
    'SalesDashboardPage does not safely coerce summary.totalPipeline');
});

runTest('SalesDashboardPage: Initializes isLive to false and binds live badge dynamically', () => {
  assert(salesDashboardSrc.includes('const [isLive, setIsLive] = useState(false);'),
    'SalesDashboardPage isLive is not initialized to false');
  assert(salesDashboardSrc.includes('isLive ? \'Live Connected\' : \'Connecting...\''),
    'SalesDashboardPage does not bind badge text to isLive');
});

runTest('SalesDashboardPage: Dynamically updates Health Bar deal risk & overdue action items', () => {
  assert(salesDashboardSrc.includes('summary.atRiskDealsCount ?? 0') && salesDashboardSrc.includes("=== 1 ? 'Deal' : 'Deals'} At Risk"),
    'SalesDashboardPage does not display dynamic at-risk deal count');
  assert(salesDashboardSrc.includes('summary.overdueFollowupsCount ?? 0'),
    'SalesDashboardPage does not display dynamic overdue follow-up count');
});

runTest('SalesDashboardPage: Overdue follow-up alert is conditional on overdueFollowupsCount > 0', () => {
  assert(salesDashboardSrc.includes('Number(summary.overdueFollowupsCount || 0) > 0'),
    'SalesDashboardPage does not conditionally branch overdue follow-ups');
  assert(salesDashboardSrc.includes('All Squad Actions On Schedule'),
    'SalesDashboardPage does not display "All Squad Actions On Schedule" when zero overdue');
});

// ---------------------------------------------------------------------------
// 3. Regional Manager Metrics & Zero vs Error (RegionalDashboardPage.tsx)
// ---------------------------------------------------------------------------
console.log('\n3. Verifying Regional Manager Metrics & Error Distinctions (RegionalDashboardPage.tsx)...');
const regionalDashboardPath = path.join(ROOT_DIR, 'frontend', 'src', 'pages', 'regional', 'RegionalDashboardPage.tsx');
const regionalDashboardSrc = fs.readFileSync(regionalDashboardPath, 'utf8');

runTest('RegionalDashboardPage: Initializes isLiveConnected to false', () => {
  assert(regionalDashboardSrc.includes('const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);'),
    'RegionalDashboardPage isLiveConnected is not initialized to false');
});

runTest('RegionalDashboardPage: Renders explicit Error State when API fails (!data && errorMsg && !isLoading)', () => {
  assert(regionalDashboardSrc.includes('!data && errorMsg && !isLoading'),
    'RegionalDashboardPage does not distinguish API error from loaded data');
  assert(regionalDashboardSrc.includes('Unable to Load Regional Operations'),
    'RegionalDashboardPage does not display "Unable to Load Regional Operations" error state');
  assert(regionalDashboardSrc.includes('Retry Connection'),
    'RegionalDashboardPage does not provide a Retry Connection button in the error state');
});

runTest('RegionalDashboardPage: Banner badge dynamically shows Live Active vs Connecting', () => {
  assert(regionalDashboardSrc.includes('isLiveConnected ? \'Live Real-Time Active\' : \'Connecting to Live Engine...\''),
    'RegionalDashboardPage does not bind live badge text to isLiveConnected');
});

runTest('RegionalDashboardPage: Avoids $NaNk by safely parsing regionalPipeline', () => {
  assert(regionalDashboardSrc.includes('(Number(metrics.regionalPipeline) || 0)'),
    'RegionalDashboardPage does not safely coerce metrics.regionalPipeline');
});

// ---------------------------------------------------------------------------
// 4. SSE Events Implementation in teamApi, salesApi, regionalApi
// ---------------------------------------------------------------------------
console.log('\n4. Verifying SSE Events in API Services...');
const teamApiSrc = fs.readFileSync(path.join(ROOT_DIR, 'frontend', 'src', 'services', 'teamApi.ts'), 'utf8');
const salesApiSrc = fs.readFileSync(path.join(ROOT_DIR, 'frontend', 'src', 'services', 'salesApi.ts'), 'utf8');
const regionalApiSrc = fs.readFileSync(path.join(ROOT_DIR, 'frontend', 'src', 'services', 'regionalApi.ts'), 'utf8');

runTest('teamApi: Emits "connected" on open and "disconnected" on error in subscribeToTeamEvents', () => {
  assert(teamApiSrc.includes("onEvent('connected',"), 'teamApi does not emit connected event');
  assert(teamApiSrc.includes("onEvent('disconnected',"), 'teamApi does not emit disconnected event');
});

runTest('salesApi: Calls onOpen callback when SSE connection opens in subscribeToSalesEvents', () => {
  assert(salesApiSrc.includes('eventSource.onopen = () => {') && salesApiSrc.includes('if (onOpen) onOpen();'),
    'salesApi does not trigger onOpen callback on connection open');
});

runTest('regionalApi: Emits { type: "CONNECTED" } on open and { type: "DISCONNECTED" } on error', () => {
  assert(regionalApiSrc.includes("onEvent({ type: 'CONNECTED'"), 'regionalApi does not emit CONNECTED event');
  assert(regionalApiSrc.includes("onEvent({ type: 'DISCONNECTED'"), 'regionalApi does not emit DISCONNECTED event');
});

console.log(`\n========================================`);
console.log(` Phase 3 Results: ${passed} / ${total} Tests Passed`);
console.log(`========================================\n`);

if (passed !== total) {
  process.exit(1);
} else {
  process.exit(0);
}
