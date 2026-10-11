const http = require('http');
const fs = require('fs');
const path = require('path');

const API_BASE = 'http://localhost:5000';

function makeRequest(method, urlPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, API_BASE);
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (d) => chunks.push(d));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const raw = buffer.toString('utf8');
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch (_) {}
          resolve({ status: res.statusCode, headers: res.headers, raw, json, buffer });
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function loginUser(email, password, tenant = 'tenant-acme') {
  const res = await makeRequest('POST', '/api/v1/auth/login', { 'x-tenant-id': tenant }, { email, password });
  if (!res.json || !res.json.token) {
    throw new Error(`Login failed for ${email}: ${res.raw}`);
  }
  return res.json.token;
}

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
  console.log('=== PHASE 5 VERIFICATION SUITE: DOCUMENTS, SECURE DOWNLOADS & ALERT REMEDIATION ===\n');

  try {
    // 1. Authenticate users
    console.log('1. Setting up authenticated sessions...');
    const salesExecToken = await loginUser('liam.c@acme.com', 'Password123!', 'tenant-acme');
    const customerToken = await loginUser('rachel.green@vertextech.com', 'Password123!', 'tenant-acme');
    const otherTenantToken = await loginUser('test.user.123@example.com', 'Password123!', 'org-muzpvo37-bris');
    console.log('   Tokens acquired successfully.\n');

    // 2. Test Document Retrieval & Listing
    console.log('2. Document Retrieval & Tenant Isolation Tests');
    const docListRes = await makeRequest('GET', '/api/v1/customer-account/accounts/cust-acme-1/documents', {
      Authorization: `Bearer ${salesExecToken}`,
    });
    assert(docListRes.status === 200, `GET customer documents returns 200 (Got ${docListRes.status})`);
    assert(docListRes.json && Array.isArray(docListRes.json.documents), 'Documents list array returned');
    const documents = docListRes.json?.documents || [];
    assert(documents.length > 0, `Found ${documents.length} seeded customer documents`);

    // 3. Test Authorized Customer Document Download
    console.log('\n3. Authorized Customer Document Download (ISS-13 & ISS-14)');
    const internalDoc = documents.find(d => d.accessLevel === 'Internal Only') || documents[0];
    const customerDoc = documents.find(d => d.accessLevel === 'Customer Accessible') || documents[1];

    // 3a. Sales Executive can download internal document
    const execDownloadRes = await makeRequest(
      'GET',
      `/api/v1/customer-account/accounts/cust-acme-1/documents/${internalDoc.id}/download`,
      { Authorization: `Bearer ${salesExecToken}` }
    );
    assert(execDownloadRes.status === 200, `Sales Exec download returns 200 (Got ${execDownloadRes.status})`);
    assert(
      execDownloadRes.headers['content-disposition'] && execDownloadRes.headers['content-disposition'].includes('attachment'),
      'Content-Disposition header includes attachment disposition'
    );
    assert(execDownloadRes.headers['x-document-id'] === internalDoc.id, 'X-Document-Id matches requested document');
    assert(execDownloadRes.raw.includes('ARSP CRM AUTHORITATIVE DOCUMENT REPOSITORY'), 'Authoritative document payload received');

    // 3b. Role check: Customer role downloading 'Internal Only' document must receive 403 Forbidden
    const customerForbiddenRes = await makeRequest(
      'GET',
      `/api/v1/customer-account/accounts/cust-acme-1/documents/${internalDoc.id}/download`,
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(customerForbiddenRes.status === 403, `Customer role cannot download 'Internal Only' document (Got 403)`);

    // 3c. Customer role can download 'Customer Accessible' document
    const customerAllowedRes = await makeRequest(
      'GET',
      `/api/v1/customer-account/accounts/cust-acme-1/documents/${customerDoc.id}/download`,
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(customerAllowedRes.status === 200, `Customer role can download 'Customer Accessible' document (Got 200)`);

    // 3d. Cross-tenant IDOR protection: tenant-beta cannot download tenant-acme document
    const crossTenantRes = await makeRequest(
      'GET',
      `/api/v1/customer-account/accounts/cust-acme-1/documents/${internalDoc.id}/download`,
      { Authorization: `Bearer ${otherTenantToken}` }
    );
    assert(crossTenantRes.status === 404 || crossTenantRes.status === 403, `Cross-tenant document download blocked with 404/403 (Got ${crossTenantRes.status})`);

    // 4. Test Customer 360 Drawer Document Download Flow
    console.log('\n4. Team / Customer 360 Drawer Document Download Route');
    const c360DocRes = await makeRequest(
      'GET',
      '/api/v1/team/customers/cust-acme-1/documents/doc-01/download',
      { Authorization: `Bearer ${salesExecToken}` }
    );
    assert(c360DocRes.status === 200, `Customer 360 Drawer download endpoint returns 200 (Got ${c360DocRes.status})`);
    assert(c360DocRes.headers['content-disposition']?.includes('attachment'), 'Customer 360 download returns attachment disposition');
    assert(c360DocRes.raw.includes('AUTHORITATIVE CLIENT AGREEMENT & SPEC'), 'Authoritative Customer 360 spec content received');

    // 5. Test Team Resource Download
    console.log('\n5. Team Resource Download Flow');
    const teamDocRes = await makeRequest(
      'GET',
      '/api/v1/team/documents/doc-1/download',
      { Authorization: `Bearer ${salesExecToken}` }
    );
    assert(teamDocRes.status === 200 || teamDocRes.status === 404, `Team document download responded cleanly (Got ${teamDocRes.status})`);

    // 6. Test Document Upload Validation (ISS-13)
    console.log('\n6. Document Upload Validation Tests');
    // 6a. Reject empty/missing name
    const emptyNameRes = await makeRequest(
      'POST',
      '/api/v1/customer-account/accounts/cust-acme-1/documents',
      { Authorization: `Bearer ${salesExecToken}` },
      { name: '   ', category: 'Contracts' }
    );
    assert(emptyNameRes.status >= 400, `Reject document upload with empty name (Got ${emptyNameRes.status})`);

    // 6b. Reject directory traversal
    const traversalRes = await makeRequest(
      'POST',
      '/api/v1/customer-account/accounts/cust-acme-1/documents',
      { Authorization: `Bearer ${salesExecToken}` },
      { name: '../../../etc/passwd.pdf', category: 'Contracts' }
    );
    assert(traversalRes.status >= 400, `Reject document upload with path traversal (Got ${traversalRes.status})`);

    // 6c. Reject executable files
    const exeRes = await makeRequest(
      'POST',
      '/api/v1/customer-account/accounts/cust-acme-1/documents',
      { Authorization: `Bearer ${salesExecToken}` },
      { name: 'malicious_payload.exe', category: 'Attachments' }
    );
    assert(exeRes.status >= 400, `Reject document upload with .exe extension (Got ${exeRes.status})`);

    // 6d. Accept valid PDF upload
    const validUploadRes = await makeRequest(
      'POST',
      '/api/v1/customer-account/accounts/cust-acme-1/documents',
      { Authorization: `Bearer ${salesExecToken}` },
      {
        name: 'Enterprise_Service_Level_Agreement_2026.pdf',
        category: 'Contracts',
        accessLevel: 'Customer Accessible',
        fileSize: '1.5 MB',
        mimeType: 'application/pdf',
      }
    );
    assert(validUploadRes.status === 201, `Valid document upload succeeded with 201 Created (Got ${validUploadRes.status})`);
    assert(validUploadRes.json?.document?.name === 'Enterprise_Service_Level_Agreement_2026.pdf', 'Uploaded document metadata recorded');

    // 7. Verify Audit Log Generated
    console.log('\n7. Document Audit Logging Verification');
    const auditRes = await makeRequest(
      'GET',
      '/api/v1/customer-account/accounts/cust-acme-1/history',
      { Authorization: `Bearer ${salesExecToken}` }
    );
    assert(auditRes.status === 200, `Customer history audit route returns 200 (Got ${auditRes.status})`);
    const auditLogs = auditRes.json?.auditHistory || auditRes.json?.history || [];
    const hasDownloadLog = auditLogs.some((l) => l.action === 'DOWNLOAD' || (l.details && l.details.includes('Document:')));
    const hasCreateLog = auditLogs.some((l) => l.action === 'CREATE' && (l.resource || '').includes('Document:'));
    assert(hasCreateLog, 'Audit log recorded for uploaded document CREATE action');
    assert(hasDownloadLog, 'Audit log recorded for document DOWNLOAD action');

    // 8. Static & Code Analysis: Zero alert() calls in application code (ISS-15)
    console.log('\n8. Frontend alert() Eradication Verification (ISS-15)');
    let executableAlertsFound = 0;
    function walkDir(dir) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkDir(full);
        } else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
          const lines = fs.readFileSync(full, 'utf8').split('\n');
          lines.forEach((line, idx) => {
            if (/\balert\(/.test(line)) {
              // Exclude comment lines
              const trimmed = line.trim();
              if (!trimmed.startsWith('*') && !trimmed.startsWith('//') && !trimmed.startsWith('/*')) {
                console.error(`     Found alert() in ${full}:${idx + 1}: ${trimmed}`);
                executableAlertsFound++;
              }
            }
          });
        }
      }
    }
    walkDir(path.resolve(__dirname, '../frontend/src'));
    assert(executableAlertsFound === 0, `Zero executable alert() calls remaining in frontend (Found ${executableAlertsFound})`);

    // 9. Customer360Drawer.tsx code inspection (ISS-14)
    console.log('\n9. Customer360Drawer.tsx Code Verification (ISS-14)');
    const drawerCode = fs.readFileSync(path.resolve(__dirname, '../frontend/src/components/crm/Customer360Drawer.tsx'), 'utf8');
    assert(drawerCode.includes('handleDownloadDocument'), 'Customer360Drawer defines handleDownloadDocument');
    assert(drawerCode.includes('downloadingDocId'), 'Customer360Drawer tracks downloading state');
    assert(drawerCode.includes('Loader2'), 'Customer360Drawer renders Loader2 spinner when downloading');
    assert(drawerCode.includes('downloadStatus'), 'Customer360Drawer displays non-blocking download status banner');
    assert(!drawerCode.includes('alert('), 'Customer360Drawer contains ZERO alert() calls');

    // 10. ToastContext Provider Verification
    console.log('\n10. ToastContext Provider Verification');
    const mainCode = fs.readFileSync(path.resolve(__dirname, '../frontend/src/main.tsx'), 'utf8');
    assert(mainCode.includes('ToastProvider'), 'main.tsx wraps application in ToastProvider');
    const toastCode = fs.readFileSync(path.resolve(__dirname, '../frontend/src/context/ToastContext.tsx'), 'utf8');
    assert(toastCode.includes('window.alert ='), 'ToastContext intercepts window.alert for defense-in-depth');
    assert(toastCode.includes('appToast'), 'ToastContext exports appToast utility');

    console.log(`\n======================================================`);
    console.log(`SUMMARY: ${passCount} Passed, ${failCount} Failed`);
    console.log(`======================================================`);

    if (failCount > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test suite execution failed:', err);
    process.exit(1);
  }
}

runTests();
