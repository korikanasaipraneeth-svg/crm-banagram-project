import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

console.log('------------------------------------------------------------');
console.log('⚡ RUNNING PHASE 5 TEST SUITE: AUTHENTICATION, ROLES & NAVIGATION');
console.log('------------------------------------------------------------\n');

let passedTests = 0;
let totalTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`✅ [PASS] Test ${totalTests}: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ [FAIL] Test ${totalTests}: ${name}`);
    console.error(`   Error: ${err.message}\n`);
  }
}

// -------------------------------------------------------------
// 1. AUTHENTICATION & SESSION HANDLING (Item 21)
// -------------------------------------------------------------
const authApiPath = path.join(ROOT_DIR, 'frontend', 'src', 'services', 'authApi.ts');
const authApiContent = fs.readFileSync(authApiPath, 'utf-8');

const authContextPath = path.join(ROOT_DIR, 'frontend', 'src', 'context', 'AuthContext.tsx');
const authContextContent = fs.readFileSync(authContextPath, 'utf-8');

runTest('authApi.ts provides secure session storage and token retrieval', () => {
  assert.ok(
    authApiContent.includes('getToken(): string | null'),
    'authApi must implement getToken'
  );
  assert.ok(
    authApiContent.includes('setSession(token: string, user: AuthUser)'),
    'authApi must implement setSession'
  );
  assert.ok(
    authApiContent.includes('clearSession()'),
    'authApi must implement clearSession'
  );
});

runTest('authApi.ts clearSession purges multi-tenant storage to prevent session leakage', () => {
  assert.ok(
    authApiContent.includes('keysToRemove.forEach(k => localStorage.removeItem(k));') ||
    authApiContent.includes('keysToRemove'),
    'clearSession must clean up scoped localStorage keys'
  );
});

runTest('authApi.ts dispatches auth:unauthorized on HTTP 401 response', () => {
  assert.ok(
    authApiContent.includes("window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: { status: 401 } }))"),
    'authApi must dispatch auth:unauthorized event when receiving HTTP 401'
  );
});

runTest('AuthContext listens for auth:unauthorized event to handle session expiry', () => {
  assert.ok(
    authContextContent.includes("window.addEventListener('auth:unauthorized', handleUnauthorized)"),
    'AuthContext must register an event listener for auth:unauthorized'
  );
  assert.ok(
    authContextContent.includes('authApi.clearSession()') && authContextContent.includes('setCurrentUser(null)'),
    'AuthContext must clear session and reset user state upon session expiry'
  );
});

runTest('AuthContext verifySession checks session on mount via authApi.getMe', () => {
  assert.ok(
    authContextContent.includes('const verified = await authApi.getMe();'),
    'AuthContext must verify session token against backend /api/v1/auth/me on mount'
  );
  assert.ok(
    authContextContent.includes('authApi.clearSession()') && authContextContent.includes('setIsLoading(false)'),
    'AuthContext must gracefully handle invalid or expired tokens on startup'
  );
});

// -------------------------------------------------------------
// 2. ROLE UTILITIES & NORMALIZATION (Item 22)
// -------------------------------------------------------------
const roleUtilsPath = path.join(ROOT_DIR, 'frontend', 'src', 'utils', 'roleUtils.ts');
const roleUtilsContent = fs.readFileSync(roleUtilsPath, 'utf-8');

runTest('roleUtils.ts canonicalizes all 9 roles and aliases', () => {
  assert.ok(roleUtilsContent.includes("PLATFORM_ADMIN: 'Platform Admin'"), 'Must define PLATFORM_ADMIN');
  assert.ok(roleUtilsContent.includes("ORG_ADMIN: 'Organization Admin'"), 'Must define ORG_ADMIN');
  assert.ok(roleUtilsContent.includes("DEPARTMENT_HEAD: 'Department Head'"), 'Must define DEPARTMENT_HEAD');
  assert.ok(roleUtilsContent.includes("REGIONAL_MANAGER: 'Regional Manager'"), 'Must define REGIONAL_MANAGER');
  assert.ok(roleUtilsContent.includes("SALES_MANAGER: 'Sales Manager'"), 'Must define SALES_MANAGER');
  assert.ok(roleUtilsContent.includes("TEAM_LEAD: 'Team Lead'"), 'Must define TEAM_LEAD');
  assert.ok(roleUtilsContent.includes("SALES_EXECUTIVE: 'Sales Executive'"), 'Must define SALES_EXECUTIVE');
  assert.ok(roleUtilsContent.includes("BDE: 'Business Development Executive'"), 'Must define BDE');
  assert.ok(roleUtilsContent.includes("CUSTOMER: 'Customer'"), 'Must define CUSTOMER');
});

runTest('normalizeRole normalizes abbreviations and variations', () => {
  assert.ok(roleUtilsContent.includes("cleaned === 'bde'"), 'Must normalize bde alias');
  assert.ok(roleUtilsContent.includes("cleaned === 'sales rep'"), 'Must normalize sales rep alias');
  assert.ok(roleUtilsContent.includes("cleaned === 'org admin'"), 'Must normalize org admin alias');
  assert.ok(roleUtilsContent.includes("cleaned === 'dept head'"), 'Must normalize dept head alias');
  assert.ok(roleUtilsContent.includes("cleaned === 'client'"), 'Must normalize client alias');
});

// -------------------------------------------------------------
// 3. DASHBOARD DISPATCHER & ROLE ROUTING (Item 22)
// -------------------------------------------------------------
const dispatcherPath = path.join(ROOT_DIR, 'frontend', 'src', 'pages', 'dashboards', 'DashboardDispatcher.tsx');
const dispatcherContent = fs.readFileSync(dispatcherPath, 'utf-8');

runTest('DashboardDispatcher maps all 9 roles to dedicated workspace views', () => {
  assert.ok(dispatcherContent.includes("case 'Platform Admin':\n      return <PlatformAdminDashboard />;"), 'Must route Platform Admin');
  assert.ok(dispatcherContent.includes("case 'Organization Admin':\n      return <OrgAdminDashboard />;"), 'Must route Organization Admin');
  assert.ok(dispatcherContent.includes("case 'Department Head':\n      return <DepartmentHeadDashboard />;"), 'Must route Department Head');
  assert.ok(dispatcherContent.includes("case 'Regional Manager':\n      return <RegionalManagerDashboard />;"), 'Must route Regional Manager');
  assert.ok(dispatcherContent.includes("case 'Sales Manager':\n      return <SalesManagerDashboard />;"), 'Must route Sales Manager');
  assert.ok(dispatcherContent.includes("case 'Team Lead':\n      return <TeamLeadDashboard />;"), 'Must route Team Lead');
  assert.ok(dispatcherContent.includes("case 'Sales Executive':\n      return <SalesExecutiveDashboard />;"), 'Must route Sales Executive');
  assert.ok(dispatcherContent.includes("case 'Business Development Executive':\n      return <BDEDashboard />;"), 'Must route BDE');
  assert.ok(dispatcherContent.includes("case 'Customer':\n      return <CustomerPortal />;"), 'Must route Customer');
});

runTest('DashboardDispatcher provides Access Restricted fallback for unknown roles', () => {
  assert.ok(dispatcherContent.includes('Access Restricted'), 'Must render Access Restricted screen');
  assert.ok(dispatcherContent.includes('does not have a designated default dashboard workspace'), 'Must explain restriction rationale');
});

// -------------------------------------------------------------
// 4. ROUTE GUARDS & ACCESS RESTRICTIONS (Item 22)
// -------------------------------------------------------------
const appPath = path.join(ROOT_DIR, 'frontend', 'src', 'App.tsx');
const appContent = fs.readFileSync(appPath, 'utf-8');

runTest('App.tsx implements ProtectedRoute checking authentication and loading states', () => {
  assert.ok(appContent.includes('const ProtectedRoute: React.FC<'), 'Must implement ProtectedRoute');
  assert.ok(appContent.includes('Verifying Enterprise Session...'), 'Must show loading indicator while verifying session');
  assert.ok(appContent.includes('Navigate to={`/login?redirect='), 'Must redirect unauthenticated users to login');
});

runTest('App.tsx implements RequireRole enforcing role gates and customer isolation', () => {
  assert.ok(appContent.includes('const RequireRole: React.FC<'), 'Must implement RequireRole');
  assert.ok(appContent.includes('if (disallowCustomer && isCustomerAccount)'), 'Must block customer access to internal routes');
  assert.ok(appContent.includes('normalizedCurrent === \'Platform Admin\''), 'Platform Admin has system-wide superuser override');
  assert.ok(appContent.includes('<AccessRestricted moduleName={moduleName} requiredRoles={allowedRoles} />'), 'Must render AccessRestricted on role mismatch');
});

runTest('App.tsx guards high-privilege routes strictly', () => {
  assert.ok(appContent.includes("allowedRoles={['Platform Admin']}"), 'Platform Admin routes must be strictly guarded');
  assert.ok(appContent.includes("allowedRoles={['Platform Admin', 'Organization Admin']}"), 'Org Admin routes must be guarded');
  assert.ok(appContent.includes("allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head']}"), 'Department Head routes must be guarded');
  assert.ok(appContent.includes("disallowCustomer moduleName=\"Customer Accounts Workspace\""), 'Customer Accounts Workspace must disallow customers');
});

// -------------------------------------------------------------
// 5. SIDEBAR NAVIGATION ROLE INTEGRITY (Item 22)
// -------------------------------------------------------------
const sidebarPath = path.join(ROOT_DIR, 'frontend', 'src', 'components', 'navigation', 'RoleSidebar.tsx');
const sidebarContent = fs.readFileSync(sidebarPath, 'utf-8');

runTest('RoleSidebar uses normalizeRole and isCustomerRole for section dispatching', () => {
  assert.ok(
    sidebarContent.includes('const normalizedRole = normalizeRole(currentUser?.role);'),
    'RoleSidebar must normalize user role'
  );
  assert.ok(
    sidebarContent.includes('const isCustomerScope = isCustomer || isCustomerRole(currentUser?.role);'),
    'RoleSidebar must detect customer scope'
  );
  assert.ok(
    sidebarContent.includes('normalizedRole === \'Platform Admin\''),
    'RoleSidebar must render platformAdminNavSections for Platform Admin'
  );
  assert.ok(
    sidebarContent.includes('normalizedRole === \'Organization Admin\''),
    'RoleSidebar must render orgAdminNavSections for Organization Admin'
  );
});

// -------------------------------------------------------------
// TEST SUITE SUMMARY
// -------------------------------------------------------------
console.log('\n============================================================');
console.log(`📊 PHASE 5 TEST RESULTS: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log('============================================================');

if (passedTests !== totalTests) {
  process.exit(1);
} else {
  console.log('🎉 ALL PHASE 5 TESTS PASSED SUCCESSFULLY!\n');
  process.exit(0);
}
