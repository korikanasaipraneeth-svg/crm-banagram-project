const fs = require('fs');
let file = 'backend/src/middleware/schemas.ts';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/\)\.strict\(\)/g, ').passthrough()');
fs.writeFileSync(file, content);
console.log('Fixed schemas');
