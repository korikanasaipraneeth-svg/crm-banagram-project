const fs = require('fs');
let c = fs.readFileSync('./backend/src/department/departmentService.ts', 'utf8');

c = c.replace(
  "orderId, tenantId, deptName, payload.customerId, payload.productName, payload.quantity || 1,",
  "orderId, tenantId, deptName, customerId, productName, payload.quantity || 1,"
);

c = c.replace(
  "documentId, tenantId, deptName, payload.title, payload.category || 'General',",
  "documentId, tenantId, deptName, title, payload.category || 'General',"
);

fs.writeFileSync('./backend/src/department/departmentService.ts', c, 'utf8');
console.log('Fixed variable usage in departmentService insert queries!');
