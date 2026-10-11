const fs = require('fs');
let file = 'backend/src/customer/customerService.ts';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/const \{ pool \} = require\('\.\.\/db\/client\.js'\);/g, '');
if (!content.includes('import { pool }')) {
  content = "import { pool } from '../db/client.js';\n" + content;
}
fs.writeFileSync(file, content);
console.log('Fixed require');
