/**
 * ARSP CRM — Phase 4 Verification Suite
 * Tests L-01 (Backup Artifact Protection & Exclusion), L-02 (Diagnostic Script Hygiene),
 * L-03 (Nginx Configuration Hardening & Header Verification), L-04 (Documentation & Runbook Verification)
 */

const fs = require('fs');
const http = require('http');

const BASE_URL = 'http://127.0.0.1:5000';

function makeRequest(method, path) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = http.request(
      url,
      {
        method,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data,
          });
        });
      }
    );

    req.on('error', reject);
    req.end();
  });
}

async function runSuite() {
  console.log('======================================================================');
  console.log(' PHASE 4 VERIFICATION SUITE (L-01, L-02, L-03, L-04)');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  // -------------------------------------------------------------------
  // 1. L-01: Backup Artifact Protection & Git/Docker Exclusion
  // -------------------------------------------------------------------
  console.log('--- 1. L-01: Backup Artifact Hygiene & Exclusion ---');

  const gitignoreContent = fs.readFileSync('.gitignore', 'utf8');
  assert(
    gitignoreContent.includes('backups/') && gitignoreContent.includes('*.dump'),
    '.gitignore contains backups/ and *.dump exclusions'
  );

  const dockerignoreContent = fs.readFileSync('.dockerignore', 'utf8');
  assert(
    dockerignoreContent.includes('backups') && dockerignoreContent.includes('*.dump'),
    'Root .dockerignore excludes backups directory and dump files'
  );

  const backendDockerignore = fs.readFileSync('backend/.dockerignore', 'utf8');
  assert(
    backendDockerignore.includes('backups') && backendDockerignore.includes('*.dump'),
    'backend/.dockerignore excludes backups directory and dump files'
  );

  // Verify static HTTP server does NOT serve backups directory
  const backupHttpRes = await makeRequest('GET', '/backups/arsp_crm_manifest_2026-10-14T13-36-13-127Z.json');
  assert(
    backupHttpRes.statusCode === 404,
    `HTTP server does not expose backups directory (Status: ${backupHttpRes.statusCode})`
  );

  // -------------------------------------------------------------------
  // 2. L-02: Scratch Diagnostic Scripts Hygiene & Packaging Exclusion
  // -------------------------------------------------------------------
  console.log('\n--- 2. L-02: Diagnostic Scripts Packaging Exclusion ---');

  assert(
    gitignoreContent.includes('scratch/'),
    '.gitignore contains scratch/ exclusion'
  );

  assert(
    dockerignoreContent.includes('scratch'),
    'Root .dockerignore excludes scratch directory'
  );

  assert(
    backendDockerignore.includes('scratch'),
    'backend/.dockerignore excludes scratch directory'
  );

  // Verify static HTTP server does NOT serve scratch directory
  const scratchHttpRes = await makeRequest('GET', '/scratch/clean.js');
  assert(
    scratchHttpRes.statusCode === 404,
    `HTTP server does not expose scratch directory (Status: ${scratchHttpRes.statusCode})`
  );

  // -------------------------------------------------------------------
  // 3. L-03: Nginx Reverse Proxy Hardening
  // -------------------------------------------------------------------
  console.log('\n--- 3. L-03: Nginx Reverse Proxy & HTTP Hardening ---');

  const nginxContent = fs.readFileSync('nginx/nginx.conf', 'utf8');

  assert(
    nginxContent.includes('server_tokens off;'),
    'Nginx configuration disables server_tokens version emission'
  );

  assert(
    nginxContent.includes('X-Frame-Options') &&
    nginxContent.includes('X-Content-Type-Options') &&
    nginxContent.includes('X-XSS-Protection') &&
    nginxContent.includes('Referrer-Policy') &&
    nginxContent.includes('Content-Security-Policy') &&
    nginxContent.includes('Permissions-Policy'),
    'Nginx configuration enforces complete security headers suite'
  );

  assert(
    nginxContent.includes('location ~ ^/api/(v1/)?auth/'),
    'Nginx configuration applies rate limiting to both /api/v1/auth and /api/auth'
  );

  assert(
    nginxContent.includes('client_body_buffer_size') &&
    nginxContent.includes('client_header_buffer_size') &&
    nginxContent.includes('client_body_timeout'),
    'Nginx configuration applies buffer limits and client timeout guards'
  );

  assert(
    nginxContent.includes('TLSv1.2 TLSv1.3'),
    'Nginx configuration specifies modern TLS 1.2/1.3 protocols'
  );

  // -------------------------------------------------------------------
  // 4. L-04: Documentation & Operational Runbooks Completeness
  // -------------------------------------------------------------------
  console.log('\n--- 4. L-04: Documentation & Operational Runbooks ---');

  const deploymentDoc = fs.readFileSync('docs/DEPLOYMENT_RUNBOOK.md', 'utf8');
  assert(
    deploymentDoc.includes('Secret Rotation') &&
    deploymentDoc.includes('JWT_SECRET') &&
    deploymentDoc.includes('ENCRYPTION_SALT'),
    'docs/DEPLOYMENT_RUNBOOK.md documents secret rotation procedures'
  );

  assert(
    deploymentDoc.includes('Artifact Hygiene') &&
    deploymentDoc.includes('backups/') &&
    deploymentDoc.includes('scratch/'),
    'docs/DEPLOYMENT_RUNBOOK.md documents packaging and artifact hygiene'
  );

  const incidentDoc = fs.readFileSync('docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md', 'utf8');
  assert(
    incidentDoc.includes('Incident Response Lifecycle') &&
    incidentDoc.includes('Containment & Isolation') &&
    incidentDoc.includes('UPDATE sessions SET is_revoked'),
    'docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md documents emergency token revocation'
  );

  const dbOpsDoc = fs.readFileSync('docs/DATABASE_OPERATIONS_AND_BACKUP.md', 'utf8');
  assert(
    dbOpsDoc.includes('Recovery Point Objective (RPO)') &&
    dbOpsDoc.includes('Recovery Time Objective (RTO)'),
    'docs/DATABASE_OPERATIONS_AND_BACKUP.md documents enterprise RPO/RTO SLAs'
  );

  // -------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log(` PHASE 4 RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runSuite().catch((err) => {
  console.error('[FATAL SUITE ERROR]', err);
  process.exit(1);
});
