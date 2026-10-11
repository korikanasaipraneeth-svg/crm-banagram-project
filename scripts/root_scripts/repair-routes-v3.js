const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'backend', 'src', 'executive', 'executiveRoutes.ts');
let content = fs.readFileSync(file, 'utf8');

const splitMatch = content.match(/executiveRouter\.use\(requireSalesExecutive\);/);
let mainRoutesStart = content.indexOf(splitMatch[0]) + splitMatch[0].length;
const startIdx = content.indexOf('export const executiveRouter = Router();') + 'export const executiveRouter = Router();'.length;

const secureHeader = `\n
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
executiveRouter.use(authenticateToken);
executiveRouter.use(requireRoles('Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin'));
executiveRouter.use(requireTenantIsolation);

// Attach legacy properties expected by services
executiveRouter.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
  req.department = req.authorizationContext?.department || req.user?.department;
  next();
});\n`;

const newContent = content.substring(0, startIdx) + secureHeader + content.substring(mainRoutesStart);
let cleanedContent = newContent.replace(/import \{ verifyToken \} from '\.\.\/auth\/crypto\.js';\n?/, '');

fs.writeFileSync(file, cleanedContent, 'utf8');
console.log('Secured executiveRoutes.ts');
