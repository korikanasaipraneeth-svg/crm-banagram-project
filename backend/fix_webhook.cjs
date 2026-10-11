
const fs = require('fs');
let c = fs.readFileSync('src/providers/omnichannel/webhookRoutes.ts', 'utf8');
c = c.replace(/await customer\.id, \{/g, 'await crmDataCore.addTimelineEvent(customer.id, {');
fs.writeFileSync('src/providers/omnichannel/webhookRoutes.ts', c);

