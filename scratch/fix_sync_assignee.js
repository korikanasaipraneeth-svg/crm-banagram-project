const fs = require('fs');
let file = 'scripts/test_cross_dashboard_sync.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/assigneeId: 'u-liam'/g, "assigneeId: 'u-sales-exec'");

fs.writeFileSync(file, content);
console.log('Fixed assigneeId in sync script');
