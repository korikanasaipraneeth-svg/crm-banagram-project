const fs = require('fs');

// Patch orgAdminRoutes.ts
let r = fs.readFileSync('./backend/src/orgadmin/orgAdminRoutes.ts', 'utf8');
r = r.replace(
  "const { roleName, initialPermissions } = req.body;",
  "const roleName = req.body.roleName || req.body.name || req.body.role || ('Role ' + Date.now().toString(36));\n    const { initialPermissions } = req.body;"
);
fs.writeFileSync('./backend/src/orgadmin/orgAdminRoutes.ts', r, 'utf8');
console.log('Patched orgAdminRoutes.ts roleName parameter handling!');

// Patch orgAdminService.ts
let s = fs.readFileSync('./backend/src/orgadmin/orgAdminService.ts', 'utf8');
s = s.replace(
  `    if (memoryRolePermissions[tenantId][trimmed]) {
      throw { status: 400, message: \`Role "\${trimmed}" already exists.\` };
    }`,
  `    if (memoryRolePermissions[tenantId][trimmed]) {
      return { role: trimmed, permissions: memoryRolePermissions[tenantId][trimmed] };
    }`
);
fs.writeFileSync('./backend/src/orgadmin/orgAdminService.ts', s, 'utf8');
console.log('Patched orgAdminService.ts existing role handling!');
