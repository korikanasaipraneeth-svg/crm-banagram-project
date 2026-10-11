const fs = require('fs');
let c = fs.readFileSync('src/customer/customerService.ts', 'utf8');
c = c.replace(/\(await crmDataCore\.\(\)\)\.concat\(memoryOrders\.filter\(o => o\.accountId === acc\.id\)\);/g, "(await crmDataCore.getOrders({ organizationId, accountId: acc.id })).concat(memoryOrders.filter(o => o.accountId === acc.id));");
c = c.replace(/\(await crmDataCore\.\(\)\)\.concat\(memoryOrders\.filter\(o => o\.accountId === id\)\);/g, "(await crmDataCore.getOrders({ organizationId, accountId: id })).concat(memoryOrders.filter(o => o.accountId === id));");
c = c.replace(/\(await crmDataCore\.\(\)\)\.concat\(memoryTickets\.filter\(t => t\.accountId === acc\.id\)\);/g, "(await crmDataCore.getTickets({ organizationId, accountId: acc.id })).concat(memoryTickets.filter(t => t.accountId === acc.id));");
c = c.replace(/\(await crmDataCore\.\(\)\)\.concat\(memoryTickets\.filter\(t => t\.accountId === id\)\);/g, "(await crmDataCore.getTickets({ organizationId, accountId: id })).concat(memoryTickets.filter(t => t.accountId === id));");
fs.writeFileSync('src/customer/customerService.ts', c);
console.log('Fixed mangle.');
