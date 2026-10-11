const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  fs.readdirSync(dir).forEach(file => {
    const dirFile = path.join(dir, file);
    if (fs.statSync(dirFile).isDirectory()) {
      filelist = walkSync(dirFile, filelist);
    } else {
      if (dirFile.endsWith('.ts')) filelist.push(dirFile);
    }
  });
  return filelist;
};

const routeRoles = {
  'orgAdminRoutes.ts': "['Organization Admin', 'Platform Admin']",
  'departmentRoutes.ts': "['Department Head', 'Organization Admin', 'Platform Admin']",
  'regionalRoutes.ts': "['Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']",
  'salesRoutes.ts': "['Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']",
  'teamRoutes.ts': "['Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']",
  'executiveRoutes.ts': "['Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']",
  'platformRoutes.ts': "['Platform Admin']",
  'customerRoutes.ts': "['Sales Executive', 'Sales Representative', 'BDE', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']"
};

const files = walkSync(path.join(__dirname, 'backend', 'src'));

files.forEach(file => {
  const filename = path.basename(file);
  if (!routeRoles[filename]) return;

  let content = fs.readFileSync(file, 'utf8');
  
  // Extract the router name, e.g., "export const orgAdminRouter = Router();"
  const routerMatch = content.match(/export const (\w+) = Router\(\);/);
  if (!routerMatch) return;
  const routerName = routerMatch[1];

  // We need to find where the `routerName.use(` or `// =================` begins for the main routes.
  // We'll search for the `Router.use(require...)` or similar usage, or the first major route comment.
  const mainRoutesStart = content.indexOf(`\n// =================`);
  if (mainRoutesStart === -1) return;

  // We are going to wipe out everything between "export const X = Router();" and "mainRoutesStart"
  const startIdx = content.indexOf(routerMatch[0]) + routerMatch[0].length;
  
  // Build the secure middleware and standard SSE route
  const rolesArray = routeRoles[filename];
  const sseEventName = filename.replace('Routes.ts', '');
  
  let secureHeader = `\n
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
${routerName}.use(authenticateToken);
${routerName}.use(requireRoles(...${rolesArray}));
${routerName}.use(requireTenantIsolation);

// Attach legacy properties expected by services
${routerName}.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
  req.department = req.authorizationContext?.department || req.user?.department;
  next();
});

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
${routerName}.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId;
  const department = req.department;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(\`data: \${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\\n\\n\`);

  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\\n\\n'); } catch (_) {}
  }, 25000);

  req.on('close', () => clearInterval(heartbeat));
});\n`;

  // Prepend the new secure section to the rest of the routes
  const newContent = content.substring(0, startIdx) + secureHeader + content.substring(mainRoutesStart);
  
  // Ensure the imports are clean
  let cleanedContent = newContent.replace(/import \{ verifyToken \} from '\.\.\/auth\/crypto\.js';\n?/, '');
  
  fs.writeFileSync(file, cleanedContent, 'utf8');
  console.log('Secured:', filename);
});
