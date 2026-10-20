const fs = require('fs');
let content = fs.readFileSync('backend/src/orgadmin/orgAdminService.ts', 'utf8');

const needle = "if (memoryRolePermissions[tenantId][trimmed]) {\n      throw { status: 400, message: `Role \"${trimmed}\" already exists.` };\n    }";
const needleCRLF = "if (memoryRolePermissions[tenantId][trimmed]) {\r\n      throw { status: 400, message: `Role \"${trimmed}\" already exists.` };\r\n    }";

const repl = `if (memoryRolePermissions[tenantId][trimmed]) {
      return { role: trimmed, roleName: trimmed, permissions: memoryRolePermissions[tenantId][trimmed] };
    }`;

if (content.includes(needleCRLF)) {
  content = content.replace(needleCRLF, repl.replace(/\n/g, '\r\n'));
  fs.writeFileSync('backend/src/orgadmin/orgAdminService.ts', content, 'utf8');
  console.log('Patched orgadmin role idempotency CRLF successfully');
} else if (content.includes(needle)) {
  content = content.replace(needle, repl);
  fs.writeFileSync('backend/src/orgadmin/orgAdminService.ts', content, 'utf8');
  console.log('Patched orgadmin role idempotency LF successfully');
} else {
  console.error('Could not find needle in file');
}
