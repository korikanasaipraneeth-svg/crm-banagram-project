import fs from 'fs';
import path from 'path';

const ROOT_DIR = process.cwd();

console.log('========================================================================');
console.log('   ARSP CRM — COMPREHENSIVE FULL-APPLICATION SCAN & AUDIT');
console.log('   Detecting 404, 301, 302, 500, Broken Routes & Page Breakdowns');
console.log('========================================================================\n');

// -----------------------------------------------------------------------------
// 1. RECONSTRUCT FRONTEND ROUTE TREE FROM App.tsx
// -----------------------------------------------------------------------------
function extractFrontendRoutes() {
  const appTsx = fs.readFileSync(path.join(ROOT_DIR, 'frontend/src/App.tsx'), 'utf-8');
  
  const directRoutes = new Set();
  const redirects = new Map(); // fromPath -> toPath
  
  // Match parent routes and nested routes
  // Simplistic hierarchical scanner for <Route path="..." ...>
  const lines = appTsx.split('\n');
  const stack = []; // active path stack
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check if line defines a Route with Navigate
    const navMatch = line.match(/<Route\s+path=["']([^"']+)["']\s+element=\{<Navigate\s+to=["']([^"']+)["']/);
    if (navMatch) {
      const from = navMatch[1];
      const to = navMatch[2];
      redirects.set(from, to);
      continue;
    }
    
    // Check if line opens a Route: <Route path="abc" ...
    const openRouteMatch = line.match(/<Route\s+path=["']([^"']+)["']/);
    if (openRouteMatch) {
      let rPath = openRouteMatch[1];
      // compute absolute route
      let currentParent = stack.filter(Boolean).join('/').replace(/\/+/g, '/');
      let fullPath = '';
      if (rPath.startsWith('/')) {
        fullPath = rPath;
      } else {
        fullPath = (currentParent + '/' + rPath).replace(/\/+/g, '/');
      }
      if (!fullPath.startsWith('/')) fullPath = '/' + fullPath;
      directRoutes.add(fullPath);
      
      // if self-closing
      if (!line.includes('/>') && line.includes('<Route')) {
        stack.push(rPath);
      }
    }
    
    // Check if line closes a Route: </Route>
    if (line.includes('</Route>')) {
      stack.pop();
    }
  }
  
  return { directRoutes: Array.from(directRoutes), redirects };
}

const { directRoutes, redirects } = extractFrontendRoutes();
console.log(`[1] Frontend Routes Discovered: ${directRoutes.length} active routes, ${redirects.size} redirects`);

// Check for broken redirects (redirect to non-existent route or cyclic redirects)
console.log('\n--- Checking Redirect Consistency ---');
let brokenRedirects = 0;
for (const [from, to] of redirects.entries()) {
  // normalize wildcards
  const normalizedFrom = from.replace('/*', '');
  const normalizedTo = to.replace('/*', '');
  
  // check if 'to' exists in directRoutes or redirects
  const toExists = directRoutes.some(r => {
    if (r === normalizedTo) return true;
    if (r.includes(':')) {
      // dynamic parameter match
      const rRegex = new RegExp('^' + r.replace(/:[^/]+/g, '[^/]+') + '$');
      return rRegex.test(normalizedTo);
    }
    return false;
  }) || redirects.has(normalizedTo);
  
  if (!toExists && !normalizedTo.startsWith('http')) {
    console.warn(`[WARN] Redirect from ${from} -> ${to} targets unknown route!`);
    brokenRedirects++;
  }
  
  // Cycle check
  if (redirects.get(to) === from) {
    console.error(`[ERROR] Circular redirect detected: ${from} <-> ${to}`);
    brokenRedirects++;
  }
}
if (brokenRedirects === 0) {
  console.log('[PASS] All redirects cleanly resolve with ZERO cycles or dead targets.');
}

// -----------------------------------------------------------------------------
// 2. SCAN ALL FRONTEND NAVIGATION LINKS ACROSS ENTIRE CODEBASE
// -----------------------------------------------------------------------------
console.log('\n--- Scanning All Frontend Internal Navigation Links ---');
function getAllFiles(dir, exts = ['.tsx', '.ts', '.jsx', '.js']) {
  let files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
      files = files.concat(getAllFiles(full, exts));
    } else if (entry.isFile() && exts.some(e => entry.name.endsWith(e))) {
      files.push(full);
    }
  }
  return files;
}

const frontendSrcFiles = getAllFiles(path.join(ROOT_DIR, 'frontend/src'));
const internalLinks = [];

for (const file of frontendSrcFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  const relPath = path.relative(ROOT_DIR, file).replace(/\\/g, '/');
  
  // 1. navigate('...') or navigate(`...`)
  const navMatches = [...content.matchAll(/navigate\(\s*['"`]([^'"`$]+)['"`]\s*\)/g)];
  for (const m of navMatches) {
    if (m[1].startsWith('/') && !m[1].startsWith('//')) {
      internalLinks.push({ file: relPath, target: m[1], type: 'navigate' });
    }
  }
  
  // 2. <Link to="..." or <NavLink to="..."
  const linkMatches = [...content.matchAll(/<NavLink?\s+[^>]*to=['"`]([^'"`$]+)['"`]/g)];
  for (const m of linkMatches) {
    if (m[1].startsWith('/') && !m[1].startsWith('//')) {
      internalLinks.push({ file: relPath, target: m[1], type: 'Link' });
    }
  }
  
  // 3. targetUrl: '...' (e.g. in search results or navigation menus)
  const targetMatches = [...content.matchAll(/targetUrl:\s*['"`]([^'"`$]+)['"`]/g)];
  for (const m of targetMatches) {
    if (m[1].startsWith('/') && !m[1].startsWith('//')) {
      internalLinks.push({ file: relPath, target: m[1], type: 'targetUrl' });
    }
  }
}

console.log(`Discovered ${internalLinks.length} internal navigation links across ${frontendSrcFiles.length} frontend files.`);

// Verify each link against frontend route tree
function routeMatches(target, registeredRoute) {
  if (registeredRoute === target) return true;
  if (registeredRoute === '*') return true;
  if (registeredRoute.endsWith('/*')) {
    const base = registeredRoute.slice(0, -2);
    if (target.startsWith(base)) return true;
  }
  if (registeredRoute.includes(':')) {
    const regPattern = '^' + registeredRoute.replace(/:[a-zA-Z0-9_]+/g, '[^/?#]+') + '$';
    if (new RegExp(regPattern).test(target)) return true;
  }
  return false;
}

const deadLinks = [];
for (const link of internalLinks) {
  const cleanTarget = link.target.split('?')[0].split('#')[0];
  
  const isDirectMatch = directRoutes.some(r => routeMatches(cleanTarget, r));
  const isRedirectMatch = Array.from(redirects.keys()).some(r => routeMatches(cleanTarget, r));
  
  if (!isDirectMatch && !isRedirectMatch) {
    deadLinks.push(link);
  }
}

if (deadLinks.length > 0) {
  console.warn(`[WARN] Found ${deadLinks.length} internal links with potential unmapped routes:`);
  deadLinks.slice(0, 15).forEach(dl => {
    console.warn(`  - [${dl.type}] "${dl.target}" in ${dl.file}`);
  });
} else {
  console.log('[PASS] 100% of scanned frontend navigation links map to valid registered routes.');
}

// -----------------------------------------------------------------------------
// 3. SCAN ALL FRONTEND API CALLS & VERIFY BACKEND LIVE RESPONSES
// -----------------------------------------------------------------------------
console.log('\n--- Scanning & Testing All Frontend API Calls Against Backend ---');

const apiEndpointsToTest = new Set();

for (const file of frontendSrcFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  
  // Match endpoints in strings: '/api/v1/...' or '/api/...'
  const apiMatches = [...content.matchAll(/['"`](\/api(?:\/v1)?\/[a-zA-Z0-9_\-/\.]+)(?:[?'"`]|$)/g)];
  for (const m of apiMatches) {
    let ep = m[1];
    // ignore dynamic params like ${id} if truncated
    if (!ep.includes('$') && !ep.endsWith('/')) {
      apiEndpointsToTest.add(ep);
    }
  }
}

console.log(`Discovered ${apiEndpointsToTest.size} distinct API endpoint paths in frontend source.`);

// Test them against running server
async function testAllApiEndpoints() {
  const BASE_URL = 'http://localhost:5000';
  
  // Authenticate as platform admin
  let token = 'demo-admin-token';
  try {
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alex.mercer@acme.com', password: 'Password123!' })
    });
    const loginData = await loginRes.json();
    if (loginData.token) token = loginData.token;
  } catch (err) {
    console.log('Using default token');
  }

  const results = {
    total: apiEndpointsToTest.size,
    success: 0,
    notFound404: [],
    serverError500: [],
    redirect3xx: [],
    clientError4xx: []
  };

  for (const ep of apiEndpointsToTest) {
    try {
      const res = await fetch(`${BASE_URL}${ep}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Tenant-ID': 'tenant-acme',
          'Accept': 'application/json'
        }
      });

      const status = res.status;
      if (status >= 200 && status < 300) {
        results.success++;
      } else if (status === 404) {
        results.notFound404.push({ endpoint: ep, status });
      } else if (status >= 500) {
        results.serverError500.push({ endpoint: ep, status });
      } else if (status >= 300 && status < 400) {
        results.redirect3xx.push({ endpoint: ep, status });
      } else {
        results.clientError4xx.push({ endpoint: ep, status });
      }
    } catch (err) {
      results.serverError500.push({ endpoint: ep, error: err.message });
    }
  }

  return results;
}

const apiAudit = await testAllApiEndpoints();
console.log(`API Audit Results:`);
console.log(`- 2xx Success: ${apiAudit.success}`);
console.log(`- 404 Not Found: ${apiAudit.notFound404.length}`);
console.log(`- 500 Server Error: ${apiAudit.serverError500.length}`);
console.log(`- 3xx Redirect: ${apiAudit.redirect3xx.length}`);
console.log(`- Other 4xx: ${apiAudit.clientError4xx.length}`);

if (apiAudit.notFound404.length > 0) {
  console.log('\n[404 NOT FOUND ENDPOINTS]:');
  apiAudit.notFound404.forEach(e => console.log(`  - ${e.endpoint} (Status: ${e.status})`));
}

if (apiAudit.serverError500.length > 0) {
  console.log('\n[500 SERVER ERROR ENDPOINTS]:');
  apiAudit.serverError500.forEach(e => console.log(`  - ${e.endpoint} (Status: ${e.status || e.error})`));
}

if (apiAudit.redirect3xx.length > 0) {
  console.log('\n[3xx REDIRECT ENDPOINTS]:');
  apiAudit.redirect3xx.forEach(e => console.log(`  - ${e.endpoint} (Status: ${e.status})`));
}

// -----------------------------------------------------------------------------
// 4. CHECK FOR BROKEN ASSET REFERENCES & IMPORTS
// -----------------------------------------------------------------------------
console.log('\n--- Checking Static Asset References & Imports ---');
let brokenAssets = 0;
for (const file of frontendSrcFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  const importMatches = [...content.matchAll(/import\s+[^'"]+\s+from\s+['"]([^'"]+\.(png|jpg|jpeg|svg|gif|webp|ico))['"]/g)];
  for (const m of importMatches) {
    const importPath = m[1];
    const resolvedPath = path.resolve(path.dirname(file), importPath);
    if (!fs.existsSync(resolvedPath)) {
      console.warn(`[WARN] Missing asset file: ${importPath} imported in ${path.relative(ROOT_DIR, file)}`);
      brokenAssets++;
    }
  }
}
if (brokenAssets === 0) {
  console.log('[PASS] All imported static assets exist on disk.');
}

console.log('\n========================================================================');
console.log('   AUDIT SCAN COMPLETE');
console.log('========================================================================');
