const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const catalog = require('./route_audit_catalog.json');

console.log('========================================================================');
console.log('   ARSP CRM — IN-DEPTH ENTERPRISE ROUTE AUDIT & INVENTORY');
console.log('========================================================================\n');

// 1. FRONTEND ROUTES AUDIT
console.log('------------------------------------------------------------------------');
console.log('1. FRONTEND ROUTES AUDIT');
console.log('------------------------------------------------------------------------');
const directRoutes = catalog.frontendDirectRoutes;
const redirects = catalog.frontendRedirects;

console.log('Total Frontend Functional Routes: ' + directRoutes.length);
console.log('Total Frontend Route Redirects  : ' + redirects.length);
console.log('Total Frontend Managed Paths    : ' + (directRoutes.length + redirects.length));

// Group by top-level section
const frontendSections = {};
for (const r of directRoutes) {
  const parts = r.path.split('/').filter(Boolean);
  const sec = parts[0] || 'root';
  if (!frontendSections[sec]) frontendSections[sec] = [];
  frontendSections[sec].push(r);
}

console.log('\nFrontend Route Distribution by Primary Module/Role:');
for (const [sec, list] of Object.entries(frontendSections).sort((a,b) => b[1].length - a[1].length)) {
  console.log('  * /' + sec.padEnd(25) + ': ' + list.length.toString().padStart(3) + ' pages');
}

// 2. BACKEND API AUDIT
console.log('\n------------------------------------------------------------------------');
console.log('2. BACKEND API ENDPOINTS AUDIT');
console.log('------------------------------------------------------------------------');
const backendRoutes = catalog.backendRoutes;
console.log('Total Physical Reachable HTTP Handlers : ' + backendRoutes.length);

// Breakdown by HTTP method
const methodCounts = {};
for (const r of backendRoutes) {
  methodCounts[r.method] = (methodCounts[r.method] || 0) + 1;
}
console.log('\nHTTP Method Breakdown:');
for (const [m, count] of Object.entries(methodCounts)) {
  console.log('  * ' + m.padEnd(7) + ': ' + count);
}

function cleanCanonical(rawPath) {
  let p = rawPath.replace(/\/+/g, '/');
  
  // Clean regex artifacts like /api/v1/customer|
  p = p.replace(/\|/g, '');

  const aliases = [
    [/^\/api\/v1\/customer-account(?=\/|$)/, '/api/v1/customers'],
    [/^\/api\/customer-account(?=\/|$)/, '/api/v1/customers'],
    [/^\/api\/customers(?=\/|$)/, '/api/v1/customers'],
    [/^\/api\/customer(?=\/|$)/, '/api/v1/customers'],
    [/^\/api\/v1\/customer(?=\/|$)/, '/api/v1/customers'],
    [/^\/api\/v1\/platform-admin(?=\/|$)/, '/api/v1/platform'],
    [/^\/api\/platform-admin(?=\/|$)/, '/api/v1/platform'],
    [/^\/api\/platform(?=\/|$)/, '/api/v1/platform'],
    [/^\/api\/v1\/organization-admin(?=\/|$)/, '/api/v1/orgadmin'],
    [/^\/api\/organization-admin(?=\/|$)/, '/api/v1/orgadmin'],
    [/^\/api\/v1\/org(?=\/|$)/, '/api/v1/orgadmin'],
    [/^\/api\/org(?=\/|$)/, '/api/v1/orgadmin'],
    [/^\/api\/orgadmin(?=\/|$)/, '/api/v1/orgadmin'],
    [/^\/api\/department(?=\/|$)/, '/api/v1/department'],
    [/^\/api\/regional(?=\/|$)/, '/api/v1/regional'],
    [/^\/api\/sales(?=\/|$)/, '/api/v1/sales'],
    [/^\/api\/team(?=\/|$)/, '/api/v1/team'],
    [/^\/api\/executive(?=\/|$)/, '/api/v1/executive'],
    [/^\/api\/auth(?=\/|$)/, '/api/v1/auth'],
    [/^\/api\/search(?=\/|$)/, '/api/v1/search'],
    [/^\/api(?!\/v1)(?=\/|$)/, '/api/v1']
  ];
  for (const [regex, repl] of aliases) {
    if (regex.test(p)) {
      p = p.replace(regex, repl);
      break;
    }
  }
  return p;
}

const canonicalMap = new Map();
catalog.backendRoutes.forEach(r => {
  const cPath = cleanCanonical(r.path);
  const key = r.method + ' ' + cPath;
  if (!canonicalMap.has(key)) {
    canonicalMap.set(key, { method: r.method, path: cPath, aliases: [r.path] });
  } else {
    canonicalMap.get(key).aliases.push(r.path);
  }
});

console.log('Total Canonical Unique API Endpoints  : ' + canonicalMap.size);
console.log('Total Reachable Aliased Endpoint Paths: ' + backendRoutes.length);

// Group canonical endpoints by domain module
const domains = {};
for (const [k, v] of canonicalMap.entries()) {
  const parts = v.path.split('/').filter(Boolean);
  let domain = 'SYSTEM & HEALTH';
  if (parts.length >= 3 && parts[0] === 'api' && parts[1] === 'v1') {
    domain = parts[2].toUpperCase();
  } else if (parts.length >= 2 && parts[0] === 'api') {
    domain = parts[1].toUpperCase();
  }
  domains[domain] = (domains[domain] || 0) + 1;
}

console.log('\nCanonical API Endpoints by Domain Module:');
for (const [mod, count] of Object.entries(domains).sort((a,b) => b[1] - a[1])) {
  console.log('  * ' + mod.padEnd(20) + ': ' + count.toString().padStart(3) + ' endpoints');
}

// 3. OVERALL TOTALS
console.log('\n========================================================================');
console.log('   TOTAL APPLICATION ROUTE AUDIT SUMMARY');
console.log('========================================================================');
console.log('1. Frontend Active UI Pages         : ' + directRoutes.length);
console.log('2. Frontend Navigation Redirects     : ' + redirects.length);
console.log('   -> Total Frontend Routes          : ' + (directRoutes.length + redirects.length));
console.log('3. Backend Canonical API Endpoints   : ' + canonicalMap.size);
console.log('4. Backend Total Handlers (w/aliases): ' + backendRoutes.length);
console.log('------------------------------------------------------------------------');
console.log('GRAND TOTAL (Canonical Endpoints + Frontend Pages):');
console.log('   ' + canonicalMap.size + ' API endpoints + ' + directRoutes.length + ' UI pages + ' + redirects.length + ' redirects = ' + (canonicalMap.size + directRoutes.length + redirects.length) + ' total operational routes');
console.log('GRAND TOTAL (Reachable Express HTTP Handlers + Frontend Handlers):');
console.log('   ' + backendRoutes.length + ' backend handlers + ' + (directRoutes.length + redirects.length) + ' frontend handlers = ' + (backendRoutes.length + directRoutes.length + redirects.length) + ' total system handlers');
console.log('========================================================================\n');

// Write out the catalog with canonical routes included
const canonicalList = Array.from(canonicalMap.values());
fs.writeFileSync(path.join(ROOT_DIR, 'scripts/canonical_backend_routes.json'), JSON.stringify(canonicalList, null, 2));
console.log('[SAVED] scripts/canonical_backend_routes.json written successfully.');
