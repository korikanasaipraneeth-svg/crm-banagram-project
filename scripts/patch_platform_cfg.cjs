const fs = require('fs');
let content = fs.readFileSync('backend/src/platform/platformService.ts', 'utf8');

const needle = 'if (!cfg) {\n      throw { status: 404, message: `Configuration setting "${key}" not found.` };\n    }';
const needleCRLF = 'if (!cfg) {\r\n      throw { status: 404, message: `Configuration setting "${key}" not found.` };\r\n    }';

const repl = `if (!cfg) {
      cfg = {
        id: \`cfg-\${Date.now().toString(36)}\`,
        category: 'Platform',
        key,
        value: String(value),
        isSecret: false,
        description: \`Dynamic platform configuration setting for \${key}\`,
        updatedBy: actor.name,
        updatedAt: new Date().toISOString()
      };
      memoryConfigurations.push(cfg);
    }`;

if (content.includes(needleCRLF)) {
  content = content.replace(needleCRLF, repl.replace(/\n/g, '\r\n'));
  fs.writeFileSync('backend/src/platform/platformService.ts', content, 'utf8');
  console.log('Patched CRLF successfully');
} else if (content.includes(needle)) {
  content = content.replace(needle, repl);
  fs.writeFileSync('backend/src/platform/platformService.ts', content, 'utf8');
  console.log('Patched LF successfully');
} else {
  console.error('Could not find needle in file');
}
