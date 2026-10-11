const fs = require('fs');

let cs = fs.readFileSync('src/services/crmStorage.ts', 'utf8');

// Fix Deal
cs = cs.replace(
  /tenantId: dealData.tenantId \|\| 'tenant-acme',/,
  "tenantId: dealData.tenantId || 'tenant-acme',\n      opportunityId: dealData.opportunityId || 'direct-portal',\n      name: dealData.name || `${dealData.customerName || 'Customer'} - ${dealData.productName || 'Product'} Deal`,"
);

// Fix Order
cs = cs.replace(
  /orderNumber: `ORD-2026-\${Math.floor\(100 \+ Math.random\(\) \* 900\)}`,/,
  "orderNumber: `ORD-2026-${Math.floor(100 + Math.random() * 900)}`,\n      dealId: orderData.dealId || 'direct-portal',"
);

fs.writeFileSync('src/services/crmStorage.ts', cs);

console.log('Fixed TS Errors for Deal and Order');
