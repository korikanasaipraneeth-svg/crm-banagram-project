/**
 * Phase I Verification Test Suite: Documentation & Maintainability (D1–D8)
 * 
 * Asserts full compliance across:
 * - D1: OpenAPI 3.0.3 Contract & Swagger UI Endpoints
 * - D2: Complete ADR Architecture Decision Records (0001–0005)
 * - D3: Production Deployment Runbook & Environment Promotion Guide
 * - D4: Database Backup, Restore & PITR Operations Guide + Backup Script
 * - D5: High Availability & Disaster Recovery Runbook
 * - D6: Incident Response & Coordinated Vulnerability Disclosure (CVD) Policy
 * - D7: Developer Onboarding & Engineering Handbook
 * - D8: Enterprise SOC2 Type II Compliance & Audit Readiness Guide
 */

const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passCount++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failCount++;
  }
}

async function runTests() {
  console.log('\n===============================================================');
  console.log('   PHASE I VERIFICATION: DOCUMENTATION & MAINTAINABILITY (D1-D8)');
  console.log('===============================================================\n');

  // -------------------------------------------------------------
  // D1: OpenAPI 3.0.3 Specification & Swagger UI
  // -------------------------------------------------------------
  console.log('--- Testing D1: OpenAPI 3.0.3 Contract & Interactive Documentation ---');
  try {
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'diana.vance@arsp.internal', password: 'Password123!' }),
    });
    const loginData = await loginRes.json();
    const authHeaders = loginData?.token ? { Authorization: `Bearer ${loginData.token}` } : {};
    const res = await fetch(`${BASE_URL}/api/docs/openapi.json`, { headers: authHeaders });
    assert(res.status === 200, 'GET /api/docs/openapi.json returns HTTP 200');
    assert(res.headers.get('content-type')?.includes('application/json'), 'Content-Type is application/json');

    const spec = await res.json();
    assert(spec.openapi && spec.openapi.startsWith('3.0'), `OpenAPI version is 3.0.x (found: ${spec.openapi})`);
    assert(spec.info && (spec.info.title === 'ARSP CRM Enterprise REST API' || spec.info.title === 'TENANTHRX CRM Enterprise REST API'), 'Spec title is valid Enterprise REST API title');
    assert(spec.info && (spec.info.version === '4.0.0-enterprise' || spec.info.version === '1.0.0'), 'Spec version is valid enterprise version');

    // Verify key paths exist
    const requiredPaths = [
      '/api/v1/auth/login',
      '/api/v1/auth/me',
      '/api/v1/health/live',
      '/api/v1/health/ready',
      '/api/v1/realtime/ticket',
      '/api/v1/realtime/stream',
      '/api/v1/ai/grounded-query',
      '/api/v1/ai/copilot/actions/propose',
      '/api/v1/ai/copilot/actions/execute',
      '/api/v1/deals',
      '/api/v1/leads',
      '/api/v1/customers',
      '/api/v1/global-search',
    ];
    for (const p of requiredPaths) {
      assert(!!spec.paths[p], `OpenAPI path "${p}" is documented`);
    }

    // Verify securitySchemes
    assert(!!spec.components?.securitySchemes?.BearerAuth, 'SecurityScheme BearerAuth is defined');
    assert(spec.components?.securitySchemes?.BearerAuth?.type === 'http', 'BearerAuth type is http');
    assert(spec.components?.securitySchemes?.BearerAuth?.scheme === 'bearer', 'BearerAuth scheme is bearer');

    // Verify schemas
    assert(!!spec.components?.schemas?.ErrorEnvelope, 'ErrorEnvelope schema is defined');
    assert(!!spec.components?.schemas?.Deal, 'Deal schema is defined');
    assert(!!spec.components?.schemas?.Lead, 'Lead schema is defined');
    assert(!!spec.components?.schemas?.Customer, 'Customer schema is defined');
    assert(!!spec.components?.schemas?.AuditEvent, 'AuditEvent schema is defined');

    // Test alias endpoints
    const aliasRes1 = await fetch(`${BASE_URL}/docs/openapi.json`, { headers: authHeaders });
    assert(aliasRes1.status === 200, 'GET /docs/openapi.json alias responds with 200');

    // Test Swagger UI endpoint
    const uiRes = await fetch(`${BASE_URL}/api/docs`, { headers: authHeaders });
    assert(uiRes.status === 200, 'GET /api/docs returns HTTP 200');
    assert(uiRes.headers.get('content-type')?.includes('text/html'), 'GET /api/docs returns HTML');
    const htmlText = await uiRes.text();
    assert(htmlText.includes('SwaggerUIBundle'), 'Swagger UI bundle is embedded');
    assert(htmlText.includes('/api/docs/openapi.json'), 'Swagger UI links to /api/docs/openapi.json');

    // Verify static openapi.json file on disk
    const diskPath = path.resolve(__dirname, '../docs/openapi.json');
    assert(fs.existsSync(diskPath), 'Static docs/openapi.json exists on disk');
    const diskSpec = JSON.parse(fs.readFileSync(diskPath, 'utf8'));
    assert(diskSpec.info.title === 'ARSP CRM Enterprise REST API' || diskSpec.info.title === 'TENANTHRX CRM Enterprise REST API', 'Static openapi.json is valid and matches title');
  } catch (err) {
    assert(false, `D1 API Docs verification encountered error: ${err.message}`);
  }

  // -------------------------------------------------------------
  // D2: Architecture Decision Records (ADRs)
  // -------------------------------------------------------------
  console.log('\n--- Testing D2: Architecture Decision Records (ADRs 0001-0005) ---');
  const adrDir = path.resolve(__dirname, '../docs/adr');
  assert(fs.existsSync(adrDir), 'docs/adr directory exists');

  const adrReadme = path.join(adrDir, 'README.md');
  assert(fs.existsSync(adrReadme), 'docs/adr/README.md exists');
  const readmeContent = fs.readFileSync(adrReadme, 'utf8');
  assert(readmeContent.includes('ADR-0001') && readmeContent.includes('ADR-0005'), 'README lists ADR-0001 through ADR-0005');

  const adrs = [
    {
      file: '0001-multi-tenant-row-level-security-and-tenant-isolation.md',
      expectedWords: ['Row-Level Security', 'tenant_id', 'Accepted', 'Consequences'],
    },
    {
      file: '0002-9-tier-hierarchical-rbac-abac-authorization-engine.md',
      expectedWords: ['9-Tier', 'RBAC', 'ABAC', 'maskPII', 'Accepted'],
    },
    {
      file: '0003-server-sent-events-sse-over-websockets-for-realtime-sync.md',
      expectedWords: ['Server-Sent Events', 'SSE', 'events_outbox', 'replay', 'Accepted'],
    },
    {
      file: '0004-grounded-rag-ai-security-gateway-and-hitl-guardrails.md',
      expectedWords: ['Grounded RAG', 'Human-In-The-Loop', 'Prompt Injection', 'Accepted'],
    },
    {
      file: '0005-fail-fast-zod-environment-validation-and-graceful-drain.md',
      expectedWords: ['Zod', 'Fail-Fast', 'Graceful Drain', 'SIGTERM', 'Accepted'],
    },
  ];

  for (const adr of adrs) {
    const fullPath = path.join(adrDir, adr.file);
    assert(fs.existsSync(fullPath), `ADR file exists: docs/adr/${adr.file}`);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const allFound = adr.expectedWords.every(w => content.toLowerCase().includes(w.toLowerCase()));
      assert(allFound, `ADR docs/adr/${adr.file} contains all key architectural terms`);
    }
  }

  // -------------------------------------------------------------
  // D3: Production Deployment Runbook
  // -------------------------------------------------------------
  console.log('\n--- Testing D3: Production Deployment Runbook ---');
  const deployPath = path.resolve(__dirname, '../docs/DEPLOYMENT_RUNBOOK.md');
  assert(fs.existsSync(deployPath), 'docs/DEPLOYMENT_RUNBOOK.md exists');
  if (fs.existsSync(deployPath)) {
    const content = fs.readFileSync(deployPath, 'utf8');
    assert(content.includes('Architecture') && content.includes('Promotion'), 'Contains Architecture and Promotion sections');
    assert(content.includes('DATABASE_URL') && content.includes('JWT_SECRET'), 'Documents mandatory environment variables');
    assert(content.includes('Zero-Downtime Deployment') || content.includes('Graceful Drain'), 'Documents Zero-Downtime / Drain mechanics');
    assert(content.includes('Rollback Procedures'), 'Documents Rollback Procedures');
    assert(content.includes('/health/live') && content.includes('/health/ready'), 'Documents dual health probes');
  }

  // -------------------------------------------------------------
  // D4: Database Operations, Backup Guide & Verification Script
  // -------------------------------------------------------------
  console.log('\n--- Testing D4: Database Operations, Backup Guide & Script ---');
  const dbOpsPath = path.resolve(__dirname, '../docs/DATABASE_OPERATIONS_AND_BACKUP.md');
  assert(fs.existsSync(dbOpsPath), 'docs/DATABASE_OPERATIONS_AND_BACKUP.md exists');
  if (fs.existsSync(dbOpsPath)) {
    const content = fs.readFileSync(dbOpsPath, 'utf8');
    assert(content.includes('RPO') && content.includes('RTO'), 'Documents RPO and RTO SLAs');
    assert(content.includes('Point-in-Time Recovery') || content.includes('PITR'), 'Documents PITR procedures');
    assert(content.includes('Retention') && content.includes('pg_restore'), 'Documents retention schedule and restore command');
  }

  const backupScriptPath = path.resolve(__dirname, '../scripts/backup_database.cjs');
  assert(fs.existsSync(backupScriptPath), 'scripts/backup_database.cjs exists');
  if (fs.existsSync(backupScriptPath)) {
    const { runBackup } = require(backupScriptPath);
    assert(typeof runBackup === 'function', 'scripts/backup_database.cjs exports runBackup()');
    try {
      const backupResult = await runBackup();
      assert(backupResult && backupResult.success === true, 'Backup verification utility executes successfully');
      assert(backupResult.tableCount > 0, `Discovered ${backupResult.tableCount} tables`);
      assert(backupResult.rowCount > 0, `Verified ${backupResult.rowCount} rows`);
      assert(fs.existsSync(backupResult.backupFile), 'Backup manifest file was written');
      assert(fs.existsSync(`${backupResult.backupFile}.sha256`), 'SHA-256 checksum file was generated');
    } catch (e) {
      assert(false, `Backup script execution failed: ${e.message}`);
    }
  }

  // -------------------------------------------------------------
  // D5: High Availability & Disaster Recovery Runbook
  // -------------------------------------------------------------
  console.log('\n--- Testing D5: High Availability & Disaster Recovery Runbook ---');
  const haPath = path.resolve(__dirname, '../docs/DISASTER_RECOVERY_AND_HA.md');
  assert(fs.existsSync(haPath), 'docs/DISASTER_RECOVERY_AND_HA.md exists');
  if (fs.existsSync(haPath)) {
    const content = fs.readFileSync(haPath, 'utf8');
    assert(content.includes('99.99%'), 'Specifies 99.99% availability objective');
    assert(content.includes('Multi-AZ') || content.includes('Standby'), 'Documents Multi-AZ redundancy');
    assert(content.includes('Failure Scenarios') || content.includes('Recovery Matrix'), 'Contains Failure Scenarios Matrix');
    assert(content.includes('Multi-Region Disaster Recovery'), 'Contains Regional Disaster Recovery Playbook');
    assert(content.includes('Drill Schedule') || content.includes('Chaos'), 'Specifies drill schedules and chaos testing');
  }

  // -------------------------------------------------------------
  // D6: Incident Response & Security Vulnerability Policy
  // -------------------------------------------------------------
  console.log('\n--- Testing D6: Incident Response & Security Vulnerability Policy ---');
  const incidentPath = path.resolve(__dirname, '../docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md');
  assert(fs.existsSync(incidentPath), 'docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md exists');
  if (fs.existsSync(incidentPath)) {
    const content = fs.readFileSync(incidentPath, 'utf8');
    assert(content.includes('P1 - Critical') && content.includes('P4 - Low'), 'Defines P1-P4 Severity Classification Matrix');
    assert(content.includes('Containment') && content.includes('Eradication') && content.includes('Post-Mortem'), 'Defines 5-phase Incident Lifecycle');
    assert(content.includes('Coordinated Vulnerability Disclosure') || content.includes('CVD'), 'Establishes Coordinated Vulnerability Disclosure policy');
    assert(content.includes('Safe Harbor'), 'Includes ethical researcher Safe Harbor commitment');
    assert(content.includes('GDPR') && content.includes('72'), 'Specifies GDPR 72-hour mandatory breach notification');
  }

  // -------------------------------------------------------------
  // D7: Developer Onboarding Guide
  // -------------------------------------------------------------
  console.log('\n--- Testing D7: Developer Onboarding Guide ---');
  const devPath = path.resolve(__dirname, '../docs/DEVELOPER_ONBOARDING.md');
  assert(fs.existsSync(devPath), 'docs/DEVELOPER_ONBOARDING.md exists');
  if (fs.existsSync(devPath)) {
    const content = fs.readFileSync(devPath, 'utf8');
    assert(content.includes('Prerequisites') && content.includes('Quickstart'), 'Contains Prerequisites and Quickstart sections');
    assert(content.includes('platform-admin@example.com') && content.includes('tenant-acme'), 'Documents seed demo credentials');
    assert(content.includes('npm run dev') && content.includes('test:remediation'), 'Documents development and testing commands');
    assert(content.includes('Tenant Scoping') && content.includes('Human-In-The-Loop'), 'Highlights core security guardrails');
  }

  // -------------------------------------------------------------
  // D8: SOC2 Type II Compliance & Audit Readiness Guide
  // -------------------------------------------------------------
  console.log('\n--- Testing D8: SOC2 Type II Compliance & Audit Readiness Guide ---');
  const soc2Path = path.resolve(__dirname, '../docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md');
  assert(fs.existsSync(soc2Path), 'docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md exists');
  if (fs.existsSync(soc2Path)) {
    const content = fs.readFileSync(soc2Path, 'utf8');
    assert(content.includes('CC6.1') && content.includes('CC6.3') && content.includes('CC6.8'), 'Maps Security Common Criteria controls');
    assert(content.includes('A1.1') && content.includes('A1.2'), 'Maps Availability controls');
    assert(content.includes('PI1.1') && content.includes('PI1.2'), 'Maps Processing Integrity controls');
    assert(content.includes('C1.1') && content.includes('P1.1'), 'Maps Confidentiality and Privacy controls');
    assert(content.includes('Auditor Evidence Gathering'), 'Includes Auditor Evidence Gathering Runbook');
  }

  // -------------------------------------------------------------
  // Final Test Summary
  // -------------------------------------------------------------
  console.log('\n===============================================================');
  console.log(`   PHASE I VERIFICATION COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('===============================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
