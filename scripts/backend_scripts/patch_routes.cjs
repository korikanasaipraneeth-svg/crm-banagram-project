const fs = require('fs');

let content = fs.readFileSync('src/executive/executiveRoutes.ts', 'utf8');

const imports = `import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
import { validate } from '../middleware/validationMiddleware.js';
import { createLeadSchema, updateLeadSchema, convertLeadSchema, updateDealStageSchema, createTaskSchema, updateTaskStatusSchema, aiQuerySchema, createQuotationSchema, logActivitySchema } from '../middleware/schemas.js';`;

content = content.replace(/import \{ authenticateToken, requireRoles, requireTenantIsolation \} from '\.\.\/security\/authorizationPolicy\.js';/, imports);

content = content.replace(/executiveRouter\.post\('\/leads', async \(req: Request, res: Response\) => \{/, "executiveRouter.post('/leads', validate(createLeadSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.patch\('\/leads\/:id', async \(req: Request, res: Response\) => \{/, "executiveRouter.patch('/leads/:id', validate(updateLeadSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.post\('\/leads\/:id\/convert', async \(req: Request, res: Response\) => \{/, "executiveRouter.post('/leads/:id/convert', validate(convertLeadSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.patch\('\/deals\/:id\/stage', async \(req: Request, res: Response\) => \{/, "executiveRouter.patch('/deals/:id/stage', validate(updateDealStageSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.post\('\/tasks', async \(req: Request, res: Response\) => \{/, "executiveRouter.post('/tasks', validate(createTaskSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.patch\('\/tasks\/:id\/status', async \(req: Request, res: Response\) => \{/, "executiveRouter.patch('/tasks/:id/status', validate(updateTaskStatusSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.post\('\/ai\/query', async \(req: Request, res: Response\) => \{/, "executiveRouter.post('/ai/query', validate(aiQuerySchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.post\('\/quotations', async \(req: Request, res: Response\) => \{/, "executiveRouter.post('/quotations', validate(createQuotationSchema), async (req: Request, res: Response) => {");
content = content.replace(/executiveRouter\.post\('\/activities', async \(req: Request, res: Response\) => \{/, "executiveRouter.post('/activities', validate(logActivitySchema), async (req: Request, res: Response) => {");

fs.writeFileSync('src/executive/executiveRoutes.ts', content);
console.log("executiveRoutes.ts patched with Zod validations.");
