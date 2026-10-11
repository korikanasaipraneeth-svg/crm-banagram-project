const fs = require('fs');

// Fix CustomerPortal
let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');
cp = cp.replace(/stage: 'DISCOVERY'/g, "stage: 'OPEN'");
fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);

// Fix crmStorage
let cs = fs.readFileSync('src/services/crmStorage.ts', 'utf8');
cs = cs.replace(/stage: dealData.stage \|\| 'DISCOVERY',/g, "stage: dealData.stage || 'OPEN',");
cs = cs.replace(/paymentStatus: 'PENDING',/g, "paymentStatus: 'UNPAID',");
fs.writeFileSync('src/services/crmStorage.ts', cs);

console.log('Fixed TS Errors');
