/**
 * Master Verification Suite Runner
 * Executes all remediation phase test suites in sequence.
 */

const { execSync } = require('child_process');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

const SUITES = [
  { name: 'Phase 1: Authentication & Roles', script: 'scripts/test_phase1_auth.cjs' },
  { name: 'Phase 2: Multi-Tenancy & RLS', script: 'scripts/test_phase2_multitenant.cjs' },
  { name: 'Phase 3: Real Database Data Fallbacks', script: 'scripts/test_phase3_mock_data_fallbacks.cjs' },
  { name: 'Phase 4: Dashboard & Role Routes', script: 'scripts/test_phase4_routing_dashboards.cjs' },
  { name: 'Phase 5: Documents & Real Alerts', script: 'scripts/test_phase5_documents_and_alerts.cjs' },
  { name: 'Phase 6: Errors, Forms & Idempotency', script: 'scripts/test_phase6_errors_forms_idempotency.cjs' },
  { name: 'Phase 7: Leads & Customer CRUD', script: 'scripts/test_phase7_leads_customers_crud.cjs' },
  { name: 'Phase 8: Opportunities & Pipeline', script: 'scripts/test_phase8_opportunities_pipeline.cjs' },
  { name: 'Phase 9: Tasks & Follow-ups', script: 'scripts/test_phase9_tasks_followups.cjs' },
  { name: 'Phase 10: Reports & Analytics Exports', script: 'scripts/test_phase10_reports_exports.cjs' },
  { name: 'Phase 11: Real-time Sync & Notifications', script: 'scripts/test_phase11_realtime_notifications.cjs' },
  { name: 'Phase 12: Search, Filters & Pagination', script: 'scripts/test_phase12_search_filters_pagination.cjs' },
  { name: 'Phase 13: UI/UX & Responsive Layout', script: 'scripts/test_phase13_ui_ux_responsive.cjs' },
  { name: 'Phase 14: Performance & Redaction', script: 'scripts/test_phase14_performance_security.cjs' },
  { name: 'Phase 15: Final Regression & Audit', script: 'scripts/test_phase15_final_regression_audit.cjs' },
  { name: 'Customer Accounts Verification', script: 'scripts/test_customer_account_system.cjs' },
  { name: 'Enterprise Architecture Verification', script: 'scripts/test_enterprise_architecture.cjs' },
  { name: 'Cross-Dashboard Sync Verification', script: 'scripts/test_cross_dashboard_sync.cjs' },
];

console.log('===============================================================');
console.log(' ARSP-CRM Enterprise Remediation Master Test Runner');
console.log('===============================================================\n');

let totalSuites = SUITES.length;
let passedSuites = 0;
let failedSuites = 0;

for (const suite of SUITES) {
  process.stdout.write(`Running [${suite.name}]... `);
  try {
    const output = execSync(`node ${suite.script}`, {
      cwd: ROOT_DIR,
      stdio: 'pipe',
      timeout: 30000,
    }).toString();
    passedSuites++;
    console.log('PASSED');
  } catch (err) {
    failedSuites++;
    console.log('FAILED');
    console.error(err.stdout ? err.stdout.toString() : err.message);
  }
}

console.log('\n===============================================================');
console.log(` Master Regression Results: ${passedSuites} / ${totalSuites} suites passed (${failedSuites} failed)`);
console.log('===============================================================\n');

if (failedSuites > 0) {
  process.exit(1);
} else {
  console.log('>>> 100% REGRESSION PASS RATE ACROSS ALL REMEDIATION PHASES! <<<\n');
  process.exit(0);
}
