const fs = require('fs');
let s = fs.readFileSync('backend/src/customer/customerService.ts', 'utf8');

s = s.replace(
    "'Task Validation',\n      'CREATED',", 
    "'Task Validation',\n      'STATUS_CHANGE',"
);
s = s.replace(
    "'Task Validation',\r\n      'CREATED',", 
    "'Task Validation',\r\n      'STATUS_CHANGE',"
);

fs.writeFileSync('backend/src/customer/customerService.ts', s);
console.log('Fixed TS error');
