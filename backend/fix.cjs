const fs = require('fs');
let c = fs.readFileSync('src/customer/customerRoutes.ts', 'utf8');
c = c.replace(/getParam\(req, 'id'\)\);/g, "getParam(req, 'id'), user.tenantId);");
c = c.replace(/user\.tenantId\)\);/g, "user.tenantId);");
fs.writeFileSync('src/customer/customerRoutes.ts', c);
console.log('Fixed.');
