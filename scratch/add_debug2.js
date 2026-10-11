const fs = require('fs');
let file = 'scripts/test_cross_dashboard_sync.cjs';
let content = fs.readFileSync(file, 'utf8');

const regex = /console\.log\('execTasksList ids:', execTasksList\.map\(t => t\.id\)\.join\(', '\)\);/m;
const replacement = `console.log('execTasksList ids:', execTasksList.map(t => t.id).join(', '));
      console.log('API RESPONSE:', JSON.stringify(execTasksRes.data));`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Added API RESPONSE logging');
