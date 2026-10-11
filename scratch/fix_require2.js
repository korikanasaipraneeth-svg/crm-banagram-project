const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/const \{ pool \} = require\('\.\.\/db\/client\.js'\);/g, '');
fs.writeFileSync(file, content);
console.log('Fixed require');
