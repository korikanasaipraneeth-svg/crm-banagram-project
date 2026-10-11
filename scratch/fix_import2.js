const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/^import \{ pool \} from '\.\.\/db\/client\.js';\n/, '');
fs.writeFileSync(file, content);

let file2 = 'backend/src/team/teamService.ts';
let content2 = fs.readFileSync(file2, 'utf8');
content2 = content2.replace(/^import \{ pool \} from '\.\.\/db\/client\.js';\n/, '');
fs.writeFileSync(file2, content2);
console.log('Removed duplicate import');
