
const fs = require('fs');
let c = fs.readFileSync('src/index.ts', 'utf8');
c = c.replace(/const result = await \s*invoiceId,/g, 'const result = await crmDataCore.recordInvoicePayment(invoiceId,');
fs.writeFileSync('src/index.ts', c);

