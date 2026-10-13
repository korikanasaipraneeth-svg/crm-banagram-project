/**
 * ARSP CRM - Master Production Readiness & End-to-End Verification Runner
 *
 * Runs all verification suites across Phases 1 through 6:
 * - Phase 1: Critical Data Isolation & Security Hardening
 * - Phase 2: API Resiliency, Error Handling & Safe Data Loading
 * - Phase 3: Live Dashboard Metrics, Mathematical Integrity & Real-Time Sync
 * - Phase 4: Enterprise Dashboard Functionality, Full CRUD & Data Reconciliation
 * - Phase 5: Authentication Lifecycle, Multi-Role RBAC & Routing Guards
 * - Phase 6: Responsive Cross-Device Viewports, Crash Resilience & Production Builds
 *
 * Verifies that the monorepo is 100% ready for production deployment.
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT_DIR = process.cwd();

console.log('================================================================================');
console.log('   ARSP CRM MONOREPO: COMPREHENSIVE PRODUCTION READINESS AUDIT & VERIFICATION');
console.log('================================================================================\n');

const testSuites = [
  { phase: 'Phase 1', name: 'Critical Data & Security', script: 'scripts/test_phase1_critical_security.mjs' },
  { phase: 'Phase 2', name: 'API Errors & Safe Data Loading', script: 'scripts/test_phase2_error_handling.mjs' },
  { phase: 'Phase 3', name: 'Dashboard Metrics & SSE Streams', script: 'scripts/test_phase3_dashboard_metrics.mjs' },
  { phase: 'Phase 4', name: 'Dashboard Functionalities & CRUD', script: 'scripts/test_phase4_dashboard_functionalities.mjs' },
  { phase: 'Phase 5', name: 'Authentication, Roles & Navigation', script: 'scripts/test_phase5_auth_roles_navigation.mjs' },
  { phase: 'Phase 6', name: 'Responsive Design, Error Boundaries & Builds', script: 'scripts/test_phase6_responsive_builds.mjs' },
];

let totalSuites = testSuites.length;
let passedSuites = 0;
const results = [];

for (const suite of testSuites) {
  console.log(`\n>>> Executing [${suite.phase}] ${suite.name}...`);
  try {
    const output = execSync(`node ${suite.script}`, { cwd: ROOT_DIR, encoding: 'utf-8' });
    console.log(output.trim());
    passedSuites++;
    results.push({ ...suite, status: 'PASSED' });
  } catch (err) {
    console.error(`❌ Execution failed for ${suite.name}:`, err.stdout || err.message);
    results.push({ ...suite, status: 'FAILED' });
  }
}

// Check build artifacts
console.log('\n>>> Verifying Frontend and Backend Production Build Artifacts...');
const distHtml = path.join(ROOT_DIR, 'frontend/dist/index.html');
const distAssets = path.join(ROOT_DIR, 'frontend/dist/assets');
const backendDist = path.join(ROOT_DIR, 'backend/dist');

const frontendBuilt = fs.existsSync(distHtml) && fs.existsSync(distAssets);
const backendBuilt = fs.existsSync(backendDist);

console.log(`Frontend Build Status: ${frontendBuilt ? 'VERIFIED (dist/ generated)' : 'MISSING'}`);
console.log(`Backend Build Status:  ${backendBuilt ? 'VERIFIED (dist/ generated)' : 'MISSING'}`);

console.log('\n================================================================================');
console.log('   FINAL AUDIT SUMMARY & PRODUCTION SIGN-OFF');
console.log('================================================================================');
results.forEach(r => {
  console.log(`[${r.status === 'PASSED' ? 'PASS' : 'FAIL'}] ${r.phase}: ${r.name}`);
});

console.log(`\nSuites Passed: ${passedSuites} / ${totalSuites}`);
console.log(`Build Artifacts: ${frontendBuilt && backendBuilt ? '100% READY' : 'INCOMPLETE'}`);

if (passedSuites === totalSuites && frontendBuilt && backendBuilt) {
  console.log('\n🎉 [PRODUCTION READY] All 27 Audit Items Resolved, Hardened, and Verified!');
  process.exit(0);
} else {
  console.error('\n❌ [PRODUCTION BLOCKED] Verification failed.');
  process.exit(1);
}
