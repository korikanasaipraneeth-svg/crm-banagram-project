const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
if (!process.env.DATABASE_URL) {
  // read from backend/.env if needed
  try {
    const envContent = fs.readFileSync(path.join(__dirname, '../backend/.env'), 'utf-8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const idx = trimmed.indexOf('=');
        const k = trimmed.substring(0, idx).trim();
        const v = trimmed.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) process.env[k] = v;
      }
    }
  } catch (e) {}
}

const ROOT_DIR = path.resolve(__dirname, '..');

// ---------------------------------------------------------
// 1. BACKEND ROUTE EXTRACTION
// ---------------------------------------------------------
const { app } = require('../backend/dist/index.js');
const { pool } = require('../backend/dist/db/client.js');

function cleanRegexp(regexp) {
  if (!regexp) return '';
  let str = regexp.source || regexp.toString();
  return str
    .replace('\\/?(?=\\/|$)', '')
    .replace('^\\', '')
    .replace('\\/?$', '')
    .replace(/\\\//g, '/')
    .replace('(?=\\/|$)', '')
    .replace('^', '')
    .replace('$', '')
    .replace('/i', '')
    .replace('/^', '');
}

function extractBackendRoutes(stack, currentPrefix = '') {
  let routes = [];

  for (const layer of stack) {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map(m => m.toUpperCase());
      const rawPath = layer.route.path;
      const paths = Array.isArray(rawPath) ? rawPath : [rawPath];
      
      const middlewares = layer.route.stack.map(s => s.name || 'anonymous');

      for (const p of paths) {
        let fullPath = (currentPrefix + (p === '/' ? '' : p)).replace(/\/+/g, '/');
        if (!fullPath.startsWith('/')) fullPath = '/' + fullPath;
        if (fullPath.length > 1 && fullPath.endsWith('/')) fullPath = fullPath.slice(0, -1);

        for (const m of methods) {
          routes.push({
            method: m,
            path: fullPath,
            middlewares,
            isAuthProtected: middlewares.some(name => 
              name.toLowerCase().includes('auth') || 
              name.toLowerCase().includes('token') ||
              name.toLowerCase().includes('role') ||
              name.toLowerCase().includes('permission')
            )
          });
        }
      }
    } else if (layer.name === 'router' && layer.handle && layer.handle.stack) {
      let routerPrefix = currentPrefix;
      if (layer.regexp) {
        let match = cleanRegexp(layer.regexp);
        if (match && match !== '/') {
          if (!match.startsWith('/')) match = '/' + match;
          routerPrefix = (currentPrefix + match).replace(/\/+/g, '/');
        }
      }
      routes = routes.concat(extractBackendRoutes(layer.handle.stack, routerPrefix));
    }
  }

  return routes;
}

const backendRoutesRaw = extractBackendRoutes(app._router.stack);

// Deduplicate exact (method, path)
const backendRoutes = [];
const seenBackend = new Set();
for (const r of backendRoutesRaw) {
  const key = `${r.method} ${r.path}`;
  if (!seenBackend.has(key)) {
    seenBackend.add(key);
    backendRoutes.push(r);
  }
}

// ---------------------------------------------------------
// 2. FRONTEND ROUTE EXTRACTION FROM App.tsx
// ---------------------------------------------------------
function extractFrontendRoutes() {
  const appTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/App.tsx'), 'utf-8');
  const lines = appTsx.split('\n');

  const directRoutes = [];
  const redirects = [];
  const stack = []; // for nested routes

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Redirect detection: <Route path="..." element={<Navigate to="..." ... />} />
    const navMatch = line.match(/<Route\s+path=["']([^"']+)["']\s+element=\{<Navigate\s+to=["']([^"']+)["']/);
    if (navMatch) {
      redirects.push({
        from: navMatch[1],
        to: navMatch[2],
        line: i + 1
      });
      continue;
    }

    // Direct route detection: <Route path="..." ... />
    const routeMatch = line.match(/<Route\s+path=["']([^"']+)["']/);
    if (routeMatch) {
      let rPath = routeMatch[1];
      let currentParent = stack.filter(Boolean).join('/').replace(/\/+/g, '/');
      let fullPath = '';
      if (rPath.startsWith('/')) {
        fullPath = rPath;
      } else {
        fullPath = (currentParent + '/' + rPath).replace(/\/+/g, '/');
      }
      if (!fullPath.startsWith('/')) fullPath = '/' + fullPath;
      if (fullPath.length > 1 && fullPath.endsWith('/')) fullPath = fullPath.slice(0, -1);

      // Check protection wrappers around this route
      const isProtected = line.includes('RequireAuth') || 
                          line.includes('RequireRole') || 
                          line.includes('ProtectedRoute') ||
                          lines.slice(Math.max(0, i - 5), i).some(l => l.includes('RequireRole') || l.includes('RequireAuth'));

      directRoutes.push({
        path: fullPath,
        rawPath: rPath,
        line: i + 1,
        isProtected
      });

      if (!line.includes('/>') && line.includes('<Route')) {
        stack.push(rPath);
      }
    }

    if (line.includes('</Route>')) {
      stack.pop();
    }
  }

  // Deduplicate direct routes
  const uniqueDirect = [];
  const seenDirect = new Set();
  for (const dr of directRoutes) {
    if (!seenDirect.has(dr.path)) {
      seenDirect.add(dr.path);
      uniqueDirect.push(dr);
    }
  }

  return { directRoutes: uniqueDirect, redirects };
}

const { directRoutes, redirects } = extractFrontendRoutes();

// ---------------------------------------------------------
// 3. AGGREGATE & CATEGORIZE
// ---------------------------------------------------------

// Group backend routes by namespace
const backendByNamespace = {};
const backendByMethod = { GET: 0, POST: 0, PUT: 0, PATCH: 0, DELETE: 0, OPTIONS: 0 };

for (const r of backendRoutes) {
  backendByMethod[r.method] = (backendByMethod[r.method] || 0) + 1;

  // determine namespace
  const parts = r.path.split('/').filter(Boolean);
  let ns = 'root';
  if (parts.length > 0) {
    if (parts[0] === 'api') {
      if (parts[1] === 'v1' && parts[2]) {
        ns = `api/v1/${parts[2]}`;
      } else if (parts[1]) {
        ns = `api/${parts[1]}`;
      } else {
        ns = 'api';
      }
    } else {
      ns = parts[0];
    }
  }
  if (!backendByNamespace[ns]) backendByNamespace[ns] = [];
  backendByNamespace[ns].push(r);
}

// Group frontend routes by top-level section
const frontendBySection = {};
for (const r of directRoutes) {
  const parts = r.path.split('/').filter(Boolean);
  const sec = parts.length > 0 ? parts[0] : 'root';
  if (!frontendBySection[sec]) frontendBySection[sec] = [];
  frontendBySection[sec].push(r);
}

// ---------------------------------------------------------
// 4. PRINT REPORT
// ---------------------------------------------------------
console.log('========================================================================');
console.log('   ARSP CRM — ROUTE AUDIT DISCOVERY & VERIFICATION REPORT');
console.log('========================================================================\n');

console.log(`[BACKEND API ROUTES]:`);
console.log(`- Total Unique Endpoints: ${backendRoutes.length}`);
console.log(`- HTTP Method Breakdown:`);
for (const [m, count] of Object.entries(backendByMethod)) {
  if (count > 0) console.log(`    * ${m.padEnd(7)}: ${count}`);
}
console.log(`- Endpoint Namespaces (${Object.keys(backendByNamespace).length} namespaces):`);
for (const [ns, list] of Object.entries(backendByNamespace).sort((a,b) => b[1].length - a[1].length)) {
  console.log(`    * /${ns.padEnd(28)} : ${list.length.toString().padStart(3)} routes`);
}

console.log(`\n[FRONTEND CLIENT ROUTES]:`);
console.log(`- Direct Functional Page Routes : ${directRoutes.length}`);
console.log(`- Standardized Navigation Redirects: ${redirects.length}`);
console.log(`- Total Frontend Route Handlers : ${directRoutes.length + redirects.length}`);
console.log(`- Frontend Sections (${Object.keys(frontendBySection).length} sections):`);
for (const [sec, list] of Object.entries(frontendBySection).sort((a,b) => b[1].length - a[1].length)) {
  console.log(`    * /${sec.padEnd(28)} : ${list.length.toString().padStart(3)} routes`);
}

const grandTotal = backendRoutes.length + directRoutes.length + redirects.length;
console.log(`\n========================================================================`);
console.log(`   GRAND TOTAL ENTERPRISE ROUTES: ${grandTotal}`);
console.log(`   - Backend Live API Routes     : ${backendRoutes.length}`);
console.log(`   - Frontend Active Page Routes : ${directRoutes.length}`);
console.log(`   - Frontend System Redirects   : ${redirects.length}`);
console.log(`========================================================================\n`);

// Save JSON audit artifact
const auditJson = {
  timestamp: new Date().toISOString(),
  summary: {
    grandTotalRoutes: grandTotal,
    backendTotal: backendRoutes.length,
    backendByMethod,
    backendNamespaceCount: Object.keys(backendByNamespace).length,
    frontendDirectTotal: directRoutes.length,
    frontendRedirectTotal: redirects.length,
    frontendSectionCount: Object.keys(frontendBySection).length
  },
  backendRoutes,
  frontendDirectRoutes: directRoutes,
  frontendRedirects: redirects
};

fs.writeFileSync(path.join(ROOT_DIR, 'scripts/route_audit_catalog.json'), JSON.stringify(auditJson, null, 2));
console.log('[SAVED] Detailed route catalog written to scripts/route_audit_catalog.json');

// Close db pool and cleanly exit
if (pool) {
  pool.end().then(() => {
    process.exit(0);
  }).catch(() => process.exit(0));
} else {
  process.exit(0);
}
