const fs = require('fs');
const path = require('path');

const appTsx = fs.readFileSync('frontend/src/App.tsx', 'utf8');
const routeMatches = [...appTsx.matchAll(/<Route\s+path=["']([^"']+)["']/g)].map(m => m[1]);

const backendFiles = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.ts')) backendFiles.push(p);
  }
}
walk('backend/src');

const endpoints = [];
for (const f of backendFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  const lines = txt.split('\n');
  lines.forEach((l, idx) => {
    const m = l.match(/(?:app|router)\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/);
    if (m) {
      endpoints.push({
        file: f.replace(/\\/g, '/'),
        line: idx + 1,
        method: m[1].toUpperCase(),
        path: m[2]
      });
    }
  });
}

// Also list all page files
const pageFiles = [];
function walkPages(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkPages(p);
    else if (e.name.endsWith('.tsx')) pageFiles.push(p.replace(/\\/g, '/'));
  }
}
walkPages('frontend/src/pages');

fs.writeFileSync(
  'QA_AUDIT_REPORT/evidence/discovery_inventory.json',
  JSON.stringify({
    frontendRouteCount: routeMatches.length,
    uniqueFrontendRoutes: [...new Set(routeMatches)].length,
    frontendRoutes: routeMatches,
    pageFilesCount: pageFiles.length,
    pageFiles,
    backendEndpointCount: endpoints.length,
    backendEndpoints: endpoints
  }, null, 2)
);

console.log('Frontend routes:', routeMatches.length, '(unique:', new Set(routeMatches).size + ')');
console.log('Page files:', pageFiles.length);
console.log('Backend endpoints:', endpoints.length);
