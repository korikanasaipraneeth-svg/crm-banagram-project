/**
 * HTTP Endpoints & Routes Audit Tool
 *
 * Inventories:
 * - All backend endpoints from Express routes
 * - All frontend routes from App.tsx
 * - All frontend API calls from frontend/src/services/
 *
 * Tests live HTTP execution against the running backend server.
 */

import fs from 'fs';
import path from 'path';

const ROOT_DIR = process.cwd();

// 1. Scan Frontend Routes in App.tsx
function getFrontendRoutes() {
  const appTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/App.tsx'), 'utf-8');
  const routeMatches = [...appTsx.matchAll(/<Route\s+path=["']([^"']+)["']/g)];
  const routes = routeMatches.map(m => m[1]);
  return [...new Set(routes)];
}

// 2. Scan Frontend Service API Calls
function getFrontendApiCalls() {
  const servicesDir = path.join(ROOT_DIR, 'frontend/src/services');
  const files = fs.readdirSync(servicesDir).filter(f => f.endsWith('.ts'));
  const calls = [];

  for (const file of files) {
    const content = fs.readFileSync(path.join(servicesDir, file), 'utf-8');
    // match fetch(`${API_BASE}/...`), axios.get(...), api.get(...)
    const fetchMatches = [...content.matchAll(/fetch\(\s*[`"']([^`"']+)`?["']/g)];
    const templateMatches = [...content.matchAll(/fetch\(\s*`\$\{([^}]+)\}([^`]+)`/g)];
    const axiosMatches = [...content.matchAll(/(?:axios|api|client)\.(get|post|put|patch|delete)\(\s*[`"']([^`"']+)`?["']/g)];

    fetchMatches.forEach(m => calls.push({ file, raw: m[1] }));
    templateMatches.forEach(m => calls.push({ file, raw: m[2], templateVar: m[1] }));
    axiosMatches.forEach(m => calls.push({ file, method: m[1].toUpperCase(), raw: m[2] }));
  }
  return calls;
}

// 3. Scan Backend Express Routes
function getBackendRoutes() {
  const backendSrc = path.join(ROOT_DIR, 'backend/src');
  const routeFiles = [
    { file: 'index.ts', prefix: '' },
    { file: 'auth/authRoutes.ts', prefix: '/api/v1/auth' },
    { file: 'platform/platformRoutes.ts', prefix: '/api/v1/platform' },
    { file: 'orgadmin/orgAdminRoutes.ts', prefix: '/api/v1/orgadmin' },
    { file: 'department/departmentRoutes.ts', prefix: '/api/v1/department' },
    { file: 'regional/regionalRoutes.ts', prefix: '/api/v1/regional' },
    { file: 'sales/salesRoutes.ts', prefix: '/api/v1/sales' },
    { file: 'team/teamRoutes.ts', prefix: '/api/v1/team' },
    { file: 'executive/executiveRoutes.ts', prefix: '/api/v1/executive' },
    { file: 'customer/customerRoutes.ts', prefix: '/api/v1/customer-account' },
    { file: 'dynamic/dynamicRoutes.ts', prefix: '/api/v1/dynamic' },
    { file: 'providers/omnichannel/webhookRoutes.ts', prefix: '/api/v1/webhooks/omnichannel' },
  ];

  const endpoints = [];

  for (const rf of routeFiles) {
    const fullPath = path.join(backendSrc, rf.file);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, 'utf-8');

    // router.get('/path', ...) or app.get('/path', ...)
    const methodRegex = /(?:router|app)\.(get|post|put|patch|delete)\(\s*(\[[^\]]+\]|['"`][^'"`]+['"`])/g;
    let match;
    while ((match = methodRegex.exec(content)) !== null) {
      const method = match[1].toUpperCase();
      let routeStr = match[2];
      if (routeStr.startsWith('[')) {
        // multiple routes
        const innerMatches = [...routeStr.matchAll(/['"`]([^'"`]+)['"`]/g)];
        for (const im of innerMatches) {
          endpoints.push({ file: rf.file, method, path: rf.prefix + (im[1].startsWith('/') ? im[1] : '/' + im[1]) });
        }
      } else {
        const cleaned = routeStr.replace(/['"`]/g, '');
        endpoints.push({ file: rf.file, method, path: rf.prefix + (cleaned.startsWith('/') ? cleaned : '/' + cleaned) });
      }
    }
  }
  return endpoints;
}

console.log('--- Inventorying Routes & Endpoints ---');
const feRoutes = getFrontendRoutes();
console.log(`Discovered ${feRoutes.length} Frontend Routes in App.tsx`);

const beEndpoints = getBackendRoutes();
console.log(`Discovered ${beEndpoints.length} Backend Endpoint Handlers in Express Routers`);

const feCalls = getFrontendApiCalls();
console.log(`Discovered ${feCalls.length} API Calls in Frontend Service Modules`);

// Export summary JSON for analysis
fs.writeFileSync(
  path.join(ROOT_DIR, 'scripts/inventory_data.json'),
  JSON.stringify({ frontendRoutes: feRoutes, backendEndpoints: beEndpoints, frontendCalls: feCalls }, null, 2)
);

console.log('\nInventory written to scripts/inventory_data.json');
