const fs = require('fs');
let file = 'backend/src/auth/authService.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/id: 'u-sales-exec',[\s]*organizationId: 'tenant-acme',[\s]*name: 'Liam Cooper',/m, `id: 'u-liam',\n    organizationId: 'tenant-acme',\n    name: 'Liam Cooper',`);

fs.writeFileSync(file, content);
console.log('Fixed authService Liam ID');
