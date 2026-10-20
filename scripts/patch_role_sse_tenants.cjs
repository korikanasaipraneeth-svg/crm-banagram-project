const fs = require('fs');

const filesToStandardize = [
  'backend/src/executive/executiveRoutes.ts',
  'backend/src/sales/salesRoutes.ts',
  'backend/src/department/departmentRoutes.ts',
  'backend/src/orgadmin/orgAdminRoutes.ts',
  'backend/src/customer/customerRoutes.ts'
];

for (const filePath of filesToStandardize) {
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  // Standardize tenant check in SSE listener
  if (content.includes('event.tenantId && event.tenantId !== tenantId')) {
    content = content.replace(
      'event.tenantId && event.tenantId !== tenantId',
      '(event.organizationId || event.tenantId) && (event.organizationId || event.tenantId) !== tenantId'
    );
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated tenant check in ${filePath}`);
  }
}

console.log('Standardization complete.');
