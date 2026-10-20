const fs = require('fs');
let c = fs.readFileSync('./backend/src/sales/salesService.ts', 'utf8');

c = c.replace(
  "const companyKeyword = customer?.company?.toLowerCase().split(' ')[0];",
  "const companyName = customer?.company || customer?.name || '';\n    const companyKeyword = companyName ? companyName.toLowerCase().split(' ')[0] : '';"
);

c = c.replace(
  "createdAt: t.createdDate.split('T')[0],",
  "createdAt: t.createdDate ? String(t.createdDate).split('T')[0] : new Date().toISOString().split('T')[0],"
);

c = c.replace(
  "date: tl.timestamp.split('T')[0],",
  "date: tl.timestamp ? String(tl.timestamp).split('T')[0] : new Date().toISOString().split('T')[0],"
);

fs.writeFileSync('./backend/src/sales/salesService.ts', c, 'utf8');
console.log('Patched salesService.ts split issue!');
