/**
 * Master Verification Suite Runner
 * Executes all remediation phase test suites in sequence.
 */

const { execSync } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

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
  { name: 'Phase B: Enterprise Data Integrity (M1 - M6)', script: 'scripts/test_phase_b_data_integrity.cjs' },
  { name: 'Phase C: Enterprise Business Workflows (M7 - M12)', script: 'scripts/test_phase_c_business_workflows.cjs' },
  { name: 'Phase D: Enterprise API & App Security (A1 - A10)', script: 'scripts/test_phase_d_api_security.cjs' },
  { name: 'Phase E: Enterprise Realtime & Notifications (R1 - R2)', script: 'scripts/test_phase_e_realtime_notifications.cjs' },
  { name: 'Phase F: Enterprise Frontend & Global Search (R3 - R10)', script: 'scripts/test_phase_f_frontend_search.cjs' },
  { name: 'Phase G: Enterprise AI Services & Documents (AI1 - AI8)', script: 'scripts/test_phase_g_ai_documents.cjs' },
  { name: 'Phase H: Enterprise Build, Environment & Deps (B1 - B8)', script: 'scripts/test_phase_h_build_env.cjs' },
  { name: 'Phase I: Enterprise Documentation & Maintainability (D1 - D8)', script: 'scripts/test_phase_i_documentation.cjs' },
  { name: 'Phase J: Enterprise Observability & Performance (O1 - O8)', script: 'scripts/test_phase_j_observability.cjs' },
  { name: 'Phase K: Golden Baseline Final Enterprise Verification', script: 'scripts/test_phase_k_golden_baseline.cjs' },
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
      timeout: 60000,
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
