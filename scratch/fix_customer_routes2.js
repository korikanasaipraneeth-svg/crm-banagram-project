const fs = require('fs');
let file = 'backend/src/customer/customerRoutes.ts';
let content = fs.readFileSync(file, 'utf8');

// The route that errored:
content = content.replace(/customerRouter\.post\('\/accounts\/:id\/invoices\/:invoiceId\/pay', \(req: Request, res: Response\) => \{/g, 'customerRouter.post(\'/accounts/:id/invoices/:invoiceId/pay\', async (req: Request, res: Response) => {');
content = content.replace(/const invoice = CustomerService\.getInvoices\([\s\S]*?\.find\(/g, 'const invList = await CustomerService.getInvoices(getParam(req, \'id\'), user.tenantId);\n    const invoice = invList.find(');

// Another route
content = content.replace(/customerRouter\.get\('\/accounts\/:id\/invoices\/:invoiceId', \(req: Request, res: Response\) => \{/g, 'customerRouter.get(\'/accounts/:id/invoices/:invoiceId\', async (req: Request, res: Response) => {');
content = content.replace(/const invoice = CustomerService\.getInvoices\([\s\S]*?\.find\(/g, 'const invList2 = await CustomerService.getInvoices(getParam(req, \'id\'), user.tenantId);\n    const invoice = invList2.find(');

fs.writeFileSync(file, content);
console.log('Fixed more async routes in customerRoutes');
