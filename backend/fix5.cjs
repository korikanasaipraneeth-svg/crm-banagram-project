const fs = require('fs');
let c = fs.readFileSync('src/customer/customerRoutes.ts', 'utf8');
c = c.replace(/\(accountId\)/g, "(accountId, user.tenantId)");
c = c.replace(/getInvoices\(''\)/g, "getInvoices('', user.tenantId)");
fs.writeFileSync('src/customer/customerRoutes.ts', c);
console.log('Fixed accountId.');
