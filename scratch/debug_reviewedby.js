const fs = require('fs');
let file = 'scripts/test_enterprise_architecture.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("assert('Approval Actioned Successfully', actionResult.body.data.status === 'Approved');\n      assert('Reviewed By Recorded', actionResult.body.data.reviewedBy === 'David Kim');", "assert('Approval Actioned Successfully', actionResult.body.data.status === 'Approved');\n      console.log('ACTUAL REVIEWED BY:', actionResult.body.data.reviewedBy);\n      assert('Reviewed By Recorded', actionResult.body.data.reviewedBy === 'David Kim');");

fs.writeFileSync(file, content);
console.log('Added debug log for reviewedBy');
