const fs = require('fs');
let c = fs.readFileSync('src/customer/customerRoutes.ts', 'utf8').split('\n');
[701, 738, 755, 765, 775].forEach(i => {
    c[i] = c[i].replace(/accountId/g, "getParam(req, 'id')");
});
fs.writeFileSync('src/customer/customerRoutes.ts', c.join('\n'));
console.log('Fixed accountId on specific lines.');
