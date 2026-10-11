const fs = require('fs');
let file = 'backend/src/customer/customerRoutes.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/customerRouter\.get\('\/accounts\/:id\/orders', \(req: Request, res: Response\) => \{/g, 'customerRouter.get(\'/accounts/:id/orders\', async (req: Request, res: Response) => {');
content = content.replace(/const orders = CustomerService\.getOrders\(getParam\(req, 'id'\), user\.tenantId\);/g, 'const orders = await CustomerService.getOrders(getParam(req, \'id\'), user.tenantId);');

content = content.replace(/customerRouter\.get\('\/accounts\/:id\/invoices', \(req: Request, res: Response\) => \{/g, 'customerRouter.get(\'/accounts/:id/invoices\', async (req: Request, res: Response) => {');
content = content.replace(/const invoices = CustomerService\.getInvoices\(getParam\(req, 'id'\), user\.tenantId\);/g, 'const invoices = await CustomerService.getInvoices(getParam(req, \'id\'), user.tenantId);');

content = content.replace(/customerRouter\.get\('\/accounts\/:id', validate\(idSchema\), \(req: Request, res: Response\) => \{/g, 'customerRouter.get(\'/accounts/:id\', validate(idSchema), async (req: Request, res: Response) => {');
content = content.replace(/const orders = CustomerService\.getOrders\(accountId, user\.tenantId\);/g, 'const orders = await CustomerService.getOrders(accountId, user.tenantId);');
content = content.replace(/const invoices = CustomerService\.getInvoices\(accountId, user\.tenantId\);/g, 'const invoices = await CustomerService.getInvoices(accountId, user.tenantId);');

fs.writeFileSync(file, content);
console.log('Fixed async routes in customerRoutes');
