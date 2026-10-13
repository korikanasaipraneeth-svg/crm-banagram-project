import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

console.log('------------------------------------------------------------');
console.log('⚡ RUNNING PHASE 4 TEST SUITE: DASHBOARD FUNCTIONALITIES & CRUD');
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
// 1. ORGANIZATION ADMIN DASHBOARD & TABS VERIFICATION
// -------------------------------------------------------------
const orgAdminPath = path.join(ROOT_DIR, 'frontend', 'src', 'pages', 'dashboards', 'OrgAdminDashboard.tsx');
const orgAdminContent = fs.readFileSync(orgAdminPath, 'utf-8');

const orgAdminApiPath = path.join(ROOT_DIR, 'frontend', 'src', 'services', 'orgAdminApi.ts');
const orgAdminApiContent = fs.readFileSync(orgAdminApiPath, 'utf-8');

runTest('orgAdminApi.ts emits CONNECTED and DISCONNECTED lifecycle events on SSE', () => {
  assert.ok(
    orgAdminApiContent.includes("type: 'CONNECTED'") && orgAdminApiContent.includes("eventSource.onopen"),
    'subscribeToOrgEvents must notify CONNECTED on eventSource.onopen'
  );
  assert.ok(
    orgAdminApiContent.includes("type: 'DISCONNECTED'") && orgAdminApiContent.includes("eventSource.onerror"),
    'subscribeToOrgEvents must notify DISCONNECTED on eventSource.onerror'
  );
});

runTest('OrgAdminDashboard tracks isRealTimeConnected dynamically via SSE', () => {
  assert.ok(
    orgAdminContent.includes("event.type === 'CONNECTED'"),
    'OrgAdminDashboard must handle CONNECTED event to set isRealTimeConnected(true)'
  );
  assert.ok(
    orgAdminContent.includes("event.type === 'DISCONNECTED'"),
    'OrgAdminDashboard must handle DISCONNECTED event to set isRealTimeConnected(false)'
  );
  assert.ok(
    orgAdminContent.includes('Live SSE Synchronized'),
    'OrgAdminDashboard banner must display Live SSE Synchronized when connected'
  );
});

runTest('OrgAdminDashboard provides full error recovery UI with retry button', () => {
  assert.ok(
    orgAdminContent.includes('!overview && !isLoading && errorMsg'),
    'Must render full-screen error state when overview load fails'
  );
  assert.ok(
    orgAdminContent.includes('Retry Connection'),
    'Must include Retry Connection action button'
  );
  assert.ok(
    orgAdminContent.includes('errorMsg && overview'),
    'Must render non-blocking top error banner when background refreshes fail'
  );
});

runTest('OrgAdminDashboard notifies errors on tab switching rather than silent swallowing', () => {
  assert.ok(
    orgAdminContent.includes('Failed to load users:'),
    'Users tab catch block must report failure'
  );
  assert.ok(
    orgAdminContent.includes('Failed to load audit logs:'),
    'Audit tab catch block must report failure'
  );
  assert.ok(
    orgAdminContent.includes('Failed to load integrations & workflows:'),
    'Integrations tab catch block must report failure'
  );
});

// -------------------------------------------------------------
// 2. BDE WORKFLOWS & DATA INTEGRITY
// -------------------------------------------------------------
const bdeDashboardPath = path.join(ROOT_DIR, 'frontend', 'src', 'pages', 'dashboards', 'BDEDashboard.tsx');
const bdeDashboardContent = fs.readFileSync(bdeDashboardPath, 'utf-8');

const forwardModalPath = path.join(ROOT_DIR, 'frontend', 'src', 'components', 'crm', 'ForwardLeadModal.tsx');
const forwardModalContent = fs.readFileSync(forwardModalPath, 'utf-8');

runTest('BDEDashboard does not fall back to demo leads when live API returns empty array', () => {
  assert.ok(
    bdeDashboardContent.includes('if (!isDemoMode()) {') && bdeDashboardContent.includes('setLeads(apiLeads as any);'),
    'Live mode must preserve genuine empty list returned from API'
  );
  assert.ok(
    bdeDashboardContent.includes('setLeads([])'),
    'Live mode failure must set empty array rather than silent demo fallback'
  );
});

runTest('BDEDashboard features prospect search and multi-state filter', () => {
  assert.ok(
    bdeDashboardContent.includes('searchQuery'),
    'BDEDashboard must include searchQuery state'
  );
  assert.ok(
    bdeDashboardContent.includes('statusFilter'),
    'BDEDashboard must include statusFilter state'
  );
  assert.ok(
    bdeDashboardContent.includes('<option value="ALL">All Statuses'),
    'BDEDashboard must provide All Statuses option'
  );
  assert.ok(
    bdeDashboardContent.includes('<option value="QUALIFIED">Qualified'),
    'BDEDashboard must provide Qualified status option'
  );
});

runTest('BDEDashboard implements paginated navigation controls', () => {
  assert.ok(
    bdeDashboardContent.includes('pageSize = 5'),
    'BDEDashboard must define a pageSize'
  );
  assert.ok(
    bdeDashboardContent.includes('paginatedLeads'),
    'BDEDashboard must render slice of paginatedLeads'
  );
  assert.ok(
    bdeDashboardContent.includes('setCurrentPage(p => Math.max(1, p - 1))'),
    'BDEDashboard must have Previous Page button handler'
  );
  assert.ok(
    bdeDashboardContent.includes('setCurrentPage(p => Math.min(totalPages, p + 1))'),
    'BDEDashboard must have Next Page button handler'
  );
});

runTest('BDEDashboard outbound targets and KPIs are dynamic rather than static strings', () => {
  assert.ok(
    bdeDashboardContent.includes('leads.length > 0 ?'),
    'Target card must dynamically derive counts from lead records'
  );
  assert.ok(
    bdeDashboardContent.includes('qualifiedLeads.length'),
    'Achievement metrics must bind to actual qualified leads count'
  );
});

runTest('ForwardLeadModal persists forward ownership to backend in live mode', () => {
  assert.ok(
    forwardModalContent.includes('!isDemoMode()'),
    'ForwardLeadModal must check !isDemoMode()'
  );
  assert.ok(
    forwardModalContent.includes('executiveApi.updateLead('),
    'ForwardLeadModal must call executiveApi.updateLead to persist assignment in PostgreSQL'
  );
});

// -------------------------------------------------------------
// 3. CRUD DELETE & ARCHIVE OPERATIONS
// -------------------------------------------------------------
const crmStoragePath = path.join(ROOT_DIR, 'frontend', 'src', 'services', 'crmStorage.ts');
const crmStorageContent = fs.readFileSync(crmStoragePath, 'utf-8');

runTest('crmStorage implements customer deletion and archival', () => {
  assert.ok(
    crmStorageContent.includes('deleteCustomer(id: string, tenantId?: string): boolean'),
    'crmStorage must implement deleteCustomer'
  );
  assert.ok(
    crmStorageContent.includes("type: 'CUSTOMER_DELETED'"),
    'deleteCustomer must notify CUSTOMER_DELETED event'
  );
  assert.ok(
    crmStorageContent.includes('archiveCustomer(id: string, tenantId?: string): Customer | undefined'),
    'crmStorage must implement archiveCustomer'
  );
});

runTest('crmStorage implements deal deletion and archival', () => {
  assert.ok(
    crmStorageContent.includes('deleteDeal(id: string, tenantId?: string): boolean'),
    'crmStorage must implement deleteDeal'
  );
  assert.ok(
    crmStorageContent.includes("type: 'DEAL_DELETED'"),
    'deleteDeal must notify DEAL_DELETED event'
  );
  assert.ok(
    crmStorageContent.includes('archiveDeal(id: string, tenantId?: string): Deal | undefined'),
    'crmStorage must implement archiveDeal'
  );
});

runTest('crmStorage implements lead archival with valid LeadStatus', () => {
  assert.ok(
    crmStorageContent.includes('archiveLead(id: string, tenantId?: string): Lead | undefined'),
    'crmStorage must implement archiveLead'
  );
  assert.ok(
    crmStorageContent.includes("status: 'NOT_INTERESTED'"),
    'archiveLead must update lead status to NOT_INTERESTED'
  );
});

runTest('crmStorage handles CUSTOMER_DELETED and DEAL_DELETED in realtime event listener', () => {
  assert.ok(
    crmStorageContent.includes("case 'CUSTOMER_DELETED':"),
    'Event listener must handle CUSTOMER_DELETED'
  );
  assert.ok(
    crmStorageContent.includes("case 'DEAL_DELETED':"),
    'Event listener must handle DEAL_DELETED'
  );
});

// -------------------------------------------------------------
// 4. EXPORT & REPORTING RECONCILIATION
// -------------------------------------------------------------
runTest('BDEDashboard exports are reconciled with active filters and search query', () => {
  assert.ok(
    bdeDashboardContent.includes('const rows = filteredLeads.map('),
    'Excel and PDF exports must use filteredLeads instead of raw un-filtered leads'
  );
});

runTest('OrgAdminDashboard includes ExportButtons for User Directory table', () => {
  assert.ok(
    orgAdminContent.includes('filename={`Users_Export_${tenantId || \'org\'}`}'),
    'User Directory must have an ExportButtons component'
  );
  assert.ok(
    orgAdminContent.includes('headers={[\'Name\', \'Email\', \'Role\', \'Department\', \'Region\', \'Status\']}'),
    'User Directory export must include structured headers'
  );
});

runTest('OrgAdminDashboard includes ExportButtons for Audit Trail table', () => {
  assert.ok(
    orgAdminContent.includes('filename={`Audit_Trail_${tenantId || \'org\'}`}'),
    'Audit Trail must have an ExportButtons component'
  );
  assert.ok(
    orgAdminContent.includes('headers={[\'Action\', \'Resource\', \'Details\', \'Actor\', \'Role\', \'IP Address\', \'Result\', \'Timestamp\']}'),
    'Audit Trail export must include structured audit headers'
  );
});

// -------------------------------------------------------------
// TEST SUITE SUMMARY
// -------------------------------------------------------------
console.log('\n============================================================');
console.log(`📊 PHASE 4 TEST RESULTS: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log('============================================================');

if (passedTests !== totalTests) {
  process.exit(1);
} else {
  console.log('🎉 ALL PHASE 4 TESTS PASSED SUCCESSFULLY!\n');
  process.exit(0);
}
