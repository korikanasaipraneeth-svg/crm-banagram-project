
const fs = require('fs');
let ix = fs.readFileSync('src/index.ts', 'utf8').split('\n');
ix[479] = '';
fs.writeFileSync('src/index.ts', ix.join('\n'));

