const fs = require('fs');
let content = fs.readFileSync('backend/src/platform/platformService.ts', 'utf8');

content = content.replace(
  'const cfg = memoryConfigurations.find(c => c.key === key);',
  'let cfg: any = memoryConfigurations.find(c => c.key === key);'
);

fs.writeFileSync('backend/src/platform/platformService.ts', content, 'utf8');
console.log('Fixed let cfg');
