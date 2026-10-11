
const fs = require('fs');
let c = fs.readFileSync('src/platform/platformService.ts', 'utf8');
c = c.replace(/await ticketId\) \}/g, 'await crmDataCore.getTicketById(ticketId) }');
fs.writeFileSync('src/platform/platformService.ts', c);

