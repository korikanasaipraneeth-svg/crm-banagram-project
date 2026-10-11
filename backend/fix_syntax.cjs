const fs = require('fs');

let cs = fs.readFileSync('src/customer/customerService.ts', 'utf8');
cs = cs.replace(/const coreCust = await id\);/g, 'const coreCust = await crmDataCore.getCustomerById(id);');
fs.writeFileSync('src/customer/customerService.ts', cs);

let ds = fs.readFileSync('src/department/departmentService.ts', 'utf8');
ds = ds.replace(/\.\.\.await tenantId\)\.slice/g, '...(await crmDataCore.getTimeline(tenantId)).slice');
fs.writeFileSync('src/department/departmentService.ts', ds);

console.log('Fixed customer and department service syntax.');
