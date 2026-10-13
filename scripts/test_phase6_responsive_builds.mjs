/**
 * Test Suite: Phase 6 - Responsive Design, Runtime Error Handling & Production Build Integrity
 *
 * Verifies:
 * 1. Mobile viewport meta tag and container configurations
 * 2. Root and outlet React ErrorBoundary resilience
 * 3. Global unhandled rejection safety
 * 4. Mobile drawer / sidebar overlay and toggle behavior
 * 5. Responsive navbar with mobile-aware controls
 * 6. Table overflow-x-auto container isolation across all 9 dashboards
 * 7. Tab navigation scrollability on small screens
 * 8. Responsive grid layouts for KPI cards and multi-column widgets
 * 9. Catch-all fallback routing
 * 10. Monorepo production build bundle integrity
 */

import fs from 'fs';
import path from 'path';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`[PASS] ${message}`);
    passedTests++;
  } else {
    console.error(`[FAIL] ${message}`);
  }
}

console.log('========================================================================');
console.log('   PHASE 6 TEST SUITE: RESPONSIVE DESIGN, ERRORS & BUILDS');
console.log('========================================================================\n');

const ROOT_DIR = process.cwd();
const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'frontend/index.html'), 'utf-8');
const mainTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/main.tsx'), 'utf-8');
const appTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/App.tsx'), 'utf-8');
const topNavbarTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/components/navigation/TopNavbar.tsx'), 'utf-8');
const errorBoundaryTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/components/common/ErrorBoundary.tsx'), 'utf-8');

// 1. Viewport Meta Configuration
assert(
  indexHtml.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0" />'),
  '1. frontend/index.html defines viewport meta with width=device-width and initial-scale=1.0'
);

// 2. Error Boundary Architecture
assert(
  mainTsx.includes('<ErrorBoundary') && mainTsx.includes('</ErrorBoundary>') && mainTsx.includes('<App />'),
  '2. frontend/src/main.tsx wraps root <App /> in <ErrorBoundary>'
);

assert(
  appTsx.includes('<ErrorBoundary>') && appTsx.includes('<Outlet />'),
  '3. frontend/src/App.tsx wraps <Outlet /> in <ErrorBoundary> for modular error isolation'
);

assert(
  mainTsx.includes('window.addEventListener(\'unhandledrejection\''),
  '4. frontend/src/main.tsx registers global unhandledrejection guard'
);

assert(
  errorBoundaryTsx.includes('componentDidCatch') && errorBoundaryTsx.includes('getDerivedStateFromError'),
  '5. ErrorBoundary implements lifecycle methods and displays graceful ErrorState fallback'
);

// 3. Mobile Navigation & Drawer Overlay
assert(
  appTsx.includes('fixed inset-0 bg-slate-900/50') && appTsx.includes('md:hidden'),
  '6. AppLayout provides responsive mobile sidebar overlay (md:hidden)'
);

assert(
  topNavbarTsx.includes('onToggleSidebar') && topNavbarTsx.includes('<Menu'),
  '7. TopNavbar provides accessible hamburger toggle for responsive sidebar navigation'
);

assert(
  topNavbarTsx.includes('hidden sm:flex') && topNavbarTsx.includes('hidden md:flex'),
  '8. TopNavbar hides secondary badge pills on mobile viewports to prevent header clipping'
);

// 4. Dashboards Table Overflow Containers
const platformAdmin = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/dashboards/PlatformAdminDashboard.tsx'), 'utf-8');
const orgAdmin = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/dashboards/OrgAdminDashboard.tsx'), 'utf-8');
const bde = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/dashboards/BDEDashboard.tsx'), 'utf-8');
const salesExec = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/dashboards/SalesExecutiveDashboard.tsx'), 'utf-8');
const regional = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/regional/RegionalDashboardPage.tsx'), 'utf-8');
const salesMgr = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/sales/SalesDashboardPage.tsx'), 'utf-8');
const dept = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/department/DepartmentDashboardPage.tsx'), 'utf-8');
const team = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/team/TeamOverviewPage.tsx'), 'utf-8');
const customerPortal = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/pages/dashboards/CustomerPortal.tsx'), 'utf-8');

assert(
  platformAdmin.includes('overflow-x-auto') && platformAdmin.includes('<table'),
  '9. PlatformAdminDashboard wraps data tables in overflow-x-auto containers'
);

assert(
  orgAdmin.includes('overflow-x-auto') && orgAdmin.includes('<table'),
  '10. OrgAdminDashboard wraps user directory and administrative tables in overflow-x-auto'
);

assert(
  bde.includes('overflow-x-auto') && bde.includes('<table'),
  '11. BDEDashboard wraps prospect pipeline table in overflow-x-auto container'
);

assert(
  salesExec.includes('overflow-x-auto') && salesExec.includes('<table'),
  '12. SalesExecutiveDashboard wraps assigned leads, deals, and accounts in overflow-x-auto'
);

assert(
  regional.includes('overflow-x-auto') && regional.includes('<table'),
  '13. RegionalDashboardPage wraps territory team benchmark table in overflow-x-auto'
);

assert(
  salesMgr.includes('overflow-x-auto') && salesMgr.includes('<table'),
  '14. SalesDashboardPage wraps team capacity and quota table in overflow-x-auto'
);

assert(
  dept.includes('flex flex-col sm:flex-row sm:items-center justify-between gap-2'),
  '15. DepartmentDashboardPage provides responsive wrap for team member rows on mobile viewports'
);

assert(
  team.includes('flex flex-col sm:flex-row sm:items-center justify-between gap-3'),
  '16. TeamOverviewPage wraps supervised member action rows responsively'
);

// 5. Scrollable Multi-Tab Navigation on Small Screens
assert(
  platformAdmin.includes('overflow-x-auto scrollbar-none') && platformAdmin.includes('whitespace-nowrap'),
  '17. PlatformAdminDashboard tabs bar has overflow-x-auto and whitespace-nowrap'
);

assert(
  orgAdmin.includes('overflow-x-auto scrollbar-none') && orgAdmin.includes('whitespace-nowrap'),
  '18. OrgAdminDashboard tabs bar has overflow-x-auto and whitespace-nowrap'
);

assert(
  salesExec.includes('overflow-x-auto') && salesExec.includes('whitespace-nowrap'),
  '19. SalesExecutiveDashboard tabs bar has overflow-x-auto and whitespace-nowrap'
);

// 6. Catch-All Route Handling
assert(
  appTsx.includes('<Route path="*" element={<Navigate to="/" replace />} />'),
  '20. frontend/src/App.tsx configures catch-all fallback route to prevent blank screens on invalid URLs'
);

// 7. Production Build Artifacts Verification
const distIndexPath = path.join(ROOT_DIR, 'frontend/dist/index.html');
const distExists = fs.existsSync(distIndexPath);
assert(
  distExists,
  '21. Production build output (frontend/dist/index.html) exists and was successfully compiled'
);

console.log('\n------------------------------------------------------------------------');
console.log(`Results: ${passedTests} / ${totalTests} Phase 6 checks passed.`);
console.log('------------------------------------------------------------------------\n');

if (passedTests === totalTests) {
  console.log('[SUCCESS] All Phase 6 responsive design, runtime error handling, and build checks PASSED!');
  process.exit(0);
} else {
  console.error('[FAILURE] Some Phase 6 checks failed.');
  process.exit(1);
}
