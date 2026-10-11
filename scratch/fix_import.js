const fs = require('fs');

function fixRequire(file) {
  let content = fs.readFileSync(file, 'utf8');
  // Remove all instances
  content = content.replace(/import \{ pool \} from '\.\.\/db\/client\.js';\n/g, '');
  // Add one instance
  content = "import { pool } from '../db/client.js';\n" + content;
  fs.writeFileSync(file, content);
}

fixRequire('backend/src/executive/executiveService.ts');
fixRequire('backend/src/team/teamService.ts');
console.log('Fixed imports');
