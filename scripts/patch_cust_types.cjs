const fs = require('fs');
let c = fs.readFileSync('./backend/src/customer/customerService.ts', 'utf8');

c = c.replace(
  "address: { country: 'USA' },",
  "address: { street: '', city: '', state: '', postalCode: '', country: 'USA' },"
);

c = c.replace(
  "healthStatus: 'Good',",
  "healthStatus: 'HEALTHY',"
);

c = c.replace(
  `    const idx = memoryAccounts.findIndex(a => a.id === id && (actor.role === 'Platform Admin' || a.organizationId === organizationId));
    if (idx !== -1) {
      memoryAccounts.splice(idx, 1);
    }
    this.recordAudit(
      id,
      removed.organizationId,`,
  `    const idx = memoryAccounts.findIndex(a => a.id === id && (actor.role === 'Platform Admin' || a.organizationId === organizationId));
    const removed = idx !== -1 ? memoryAccounts.splice(idx, 1)[0] : { name: 'Customer Account', organizationId };
    this.recordAudit(
      id,
      removed.organizationId,`
);

fs.writeFileSync('./backend/src/customer/customerService.ts', c, 'utf8');
console.log('Fixed TypeScript types in customerService.ts!');
