
const fs = require('fs');
let c = fs.readFileSync('src/index.ts', 'utf8');
c = c.replace(/await \{[\s\S]*?organizationId: lead\.organizationId/g, 'await crmDataCore.recordAuditLog({\n    organizationId: lead.organizationId');
fs.writeFileSync('src/index.ts', c);

