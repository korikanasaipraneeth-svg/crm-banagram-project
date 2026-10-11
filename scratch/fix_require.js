const fs = require('fs');

function fixRequire(file) {
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes("import { pool } from '../db/client.js';")) {
    content = "import { pool } from '../db/client.js';\n" + content;
  }
  content = content.replace(/const \{ pool \} = require\('\.\.\/db\/client\.js'\);/g, '');
  fs.writeFileSync(file, content);
}

fixRequire('backend/src/executive/executiveService.ts');
fixRequire('backend/src/team/teamService.ts');
console.log('Fixed requires');
