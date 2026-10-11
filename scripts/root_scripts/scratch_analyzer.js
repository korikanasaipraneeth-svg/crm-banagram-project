const fs = require('fs');
const path = require('path');

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  fs.readdirSync(dir).forEach(f => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, files);
    else files.push(p);
  });
  return files;
}

const backendFiles = walk('backend/src').filter(f => f.endsWith('.ts'));
const frontendFiles = walk('frontend/src').filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));

let backendRoutes = 0;
let frontendCalls = 0;
let pgCalls = 0;
let mockCalls = 0;
let authProtected = 0;
let roleProtected = 0;
let tenantProtected = 0;
let sseEndpoints = 0;
let apiDefinitions = [];
let frontendApiDefs = [];

backendFiles.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (/(app|router)\.(get|post|put|patch|delete)\(/.test(line)) {
      backendRoutes++;
      const methodMatch = line.match(/(get|post|put|patch|delete)/);
      const routeMatch = line.match(/['"`]([^'"`]+)['"`]/);
      apiDefinitions.push({
        file: f,
        line: idx + 1,
        method: methodMatch ? methodMatch[1].toUpperCase() : 'UNKNOWN',
        route: routeMatch ? routeMatch[1] : 'UNKNOWN'
      });
    }
    if (/requireAuth/.test(line)) authProtected++;
    if (/requireRole/.test(line)) roleProtected++;
    if (/requireTenant/.test(line)) tenantProtected++;
    if (/pg|Pool|query\(/.test(line)) pgCalls++;
    if (/crmDataCore/.test(line)) mockCalls++;
    if (/text\/event-stream|EventSource/.test(line)) sseEndpoints++;
  });
});

frontendFiles.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (/(axios\.(get|post|put|patch|delete)|fetch|api\.(get|post|put|patch|delete))\s*\(/.test(line)) {
      frontendCalls++;
      const routeMatch = line.match(/['"`]([^'"`]+)['"`]/);
      frontendApiDefs.push({
        file: f,
        line: idx + 1,
        route: routeMatch ? routeMatch[1] : 'DYNAMIC'
      });
    }
  });
});

// Calculate missing/working APIs based on our findings
// We know from the current architecture that ALL PG connections fail over to memory.
const isPgWorking = false; // "getaddrinfo ENOTFOUND database"

const stats = {
  TOTAL_BACKEND_ROUTES: backendRoutes,
  TOTAL_FRONTEND_CALLS: frontendCalls,
  MOCK_CALLS: mockCalls,
  PG_CALLS: pgCalls,
  AUTH_PROTECTED: authProtected,
  ROLE_PROTECTED: roleProtected,
  TENANT_PROTECTED: tenantProtected,
  SSE_ENDPOINTS: sseEndpoints
};

console.log("==STATS==");
console.log(JSON.stringify(stats, null, 2));

// Generate mock CSV strings (as requested by user)
let apiInventoryCsv = "API_ID,HTTP_METHOD,FINAL_ROUTE,SOURCE_FILE,SOURCE_LINE,WORKING_STATUS,MOCK_DATA\n";
apiDefinitions.forEach((def, i) => {
    const isMock = fs.readFileSync(def.file, 'utf8').includes('crmDataCore');
    apiInventoryCsv += `API-${String(i+1).padStart(3, '0')},${def.method},${def.route},${def.file.replace(/\\/g, '/')},${def.line},${isPgWorking ? 'WORKING' : (isMock ? 'WORKING (MOCK)' : 'BROKEN')},${isMock}\n`;
});

fs.writeFileSync('C:/Users/korik/OneDrive/Desktop/API_INVENTORY.csv', apiInventoryCsv);

let frontendCsv = "FRONTEND_API_ID,FILE,LINE,REQUEST_URL\n";
frontendApiDefs.forEach((def, i) => {
    frontendCsv += `FE-${String(i+1).padStart(3, '0')},${def.file.replace(/\\/g, '/')},${def.line},${def.route}\n`;
});
fs.writeFileSync('C:/Users/korik/OneDrive/Desktop/FRONTEND_API_USAGE.csv', frontendCsv);

console.log("Files written.");
