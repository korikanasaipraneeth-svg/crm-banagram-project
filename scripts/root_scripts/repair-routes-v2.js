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
  
  const routerMatch = content.match(/export const (\w+) = Router\(\);/);
  if (!routerMatch) return;
  const routerName = routerMatch[1];
  
  // Find where the routes actually begin by finding the router.use(require...) 
  // or `// =================` if the first script already fixed it.
  const splitMatch = content.match(new RegExp(`\/\/ Protect all[\\s\\S]*?${routerName}\\.use\\(require\\w+\\);`)) || content.match(/\/\/ SECURE GLOBAL MIDDLEWARE PIPELINE/);
  
  if (!splitMatch) {
    console.log('Could not find split point for', filename);
    return;
  }
  
  let mainRoutesStart = content.indexOf(splitMatch[0]) + splitMatch[0].length;
  // If it was already secured by my first script, I'll just skip or re-apply. Let's just re-apply for consistency.
  if (content.match(/\/\/ SECURE GLOBAL MIDDLEWARE PIPELINE/)) {
     // Already secured, no need to touch, unless we want to reset.
     // Skip for now.
     console.log('Already secured:', filename);
     return;
  }

  const startIdx = content.indexOf(routerMatch[0]) + routerMatch[0].length;
  
  const rolesArray = routeRoles[filename];
  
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
});\n\n`;

  const newContent = content.substring(0, startIdx) + secureHeader + content.substring(mainRoutesStart);
  
  let cleanedContent = newContent.replace(/import \{ verifyToken \} from '\.\.\/auth\/crypto\.js';\n?/, '');
  
  fs.writeFileSync(file, cleanedContent, 'utf8');
  console.log('Secured:', filename);
});
