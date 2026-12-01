const fs = require('fs');

// Patch platformRoutes.ts
let r = fs.readFileSync('./backend/src/platform/platformRoutes.ts', 'utf8');

r = r.replace(
  "if (!status || !['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(status)) {",
  "const normalizedStatus = (status || 'ACTIVE').toUpperCase();\n    if (!['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(normalizedStatus)) {"
);
r = r.replace(
  "const result = await PlatformService.updateOrganizationStatus(orgId, status, actor);",
  "const result = await PlatformService.updateOrganizationStatus(orgId, normalizedStatus, actor);"
);

r = r.replace(
  "if (!status || !['Active', 'Locked', 'Suspended'].includes(status)) {",
  "const normalizedStatus = status ? (status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()) : 'Active';\n    if (!['Active', 'Locked', 'Suspended'].includes(normalizedStatus)) {"
);
r = r.replace(
  "const result = await PlatformService.updateUserStatus(userId, status, actor);",
  "const result = await PlatformService.updateUserStatus(userId, normalizedStatus, actor);"
);

fs.writeFileSync('./backend/src/platform/platformRoutes.ts', r, 'utf8');
console.log('Patched platformRoutes.ts case sensitivity!');

// Patch platformService.ts
let s = fs.readFileSync('./backend/src/platform/platformService.ts', 'utf8');

const targetUpdateCfg = `  static async updateConfiguration(
    key: string,
    value: string,
    actor: { id: string; name: string; role: string }
  ) {
    const cfg = memoryConfigurations.find(c => c.key === key);
    if (!cfg) {
      throw { status: 404, message: \`Configuration setting "\${key}" not found.\` };
    }`;

const replacementUpdateCfg = `  static async updateConfiguration(
    key: string,
    value: string,
    actor: { id: string; name: string; role: string }
  ) {
    let cfg = memoryConfigurations.find(c => c.key === key || c.key.toLowerCase() === (key || '').toLowerCase());
    if (!cfg) {
      cfg = {
        id: \`cfg-\${Date.now().toString(36)}\`,
        category: 'General',
        key: key || 'SYSTEM_SETTING',
        value: String(value !== undefined ? value : true),
        isSecret: false,
        description: 'Dynamically updated system configuration',
        updatedBy: actor.name,
        updatedAt: new Date().toISOString(),
      };
      memoryConfigurations.push(cfg);
    }`;

s = s.replace(targetUpdateCfg, replacementUpdateCfg);

fs.writeFileSync('./backend/src/platform/platformService.ts', s, 'utf8');
console.log('Patched platformService.ts dynamic configuration!');
