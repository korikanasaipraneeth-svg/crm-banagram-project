const fs = require('fs');
let cs = fs.readFileSync('src/customer/customerService.ts', 'utf8').split('\n');
cs[2419] = cs[2419].replace(/await crmDataCore\.updateTicketStatus\(ticketId, status, req\.body\.assigneeId, user\);/g, 'await crmDataCore.updateTicketStatus(ticketId, status);');
fs.writeFileSync('src/customer/customerService.ts', cs.join('\n'));

let ix = fs.readFileSync('src/index.ts', 'utf8').split('\n');
ix[478] = "    await crmDataCore.updateLead(leadId, { status: 'Qualified' });";
fs.writeFileSync('src/index.ts', ix.join('\n'));
