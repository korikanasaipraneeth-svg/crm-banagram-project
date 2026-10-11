const fs = require('fs');
let cs = fs.readFileSync('src/customer/customerService.ts', 'utf8');
cs = cs.replace(/await crmDataCore\.updateTicketStatus\(ticketId, updates\.status as any, \(updates as any\)\.resolution, \{[\s\S]*?\}\);/g, "await crmDataCore.updateTicketStatus(ticketId, updates.status, { id: actor?.id || 'u-liam' });");
fs.writeFileSync('src/customer/customerService.ts', cs);
