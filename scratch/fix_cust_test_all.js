const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

// The request signature in test_customer_account_system.cjs is:
// function request(method, path, body = null, headers = {})
// But right now, almost all requests are like:
// await request('GET', \`/api/v1/customer-account/accounts\`)
// await request('POST', \`/api/v1/...\`, { ... })

const newContent = content.replace(/await request\('([^']+)', `([^`]+)`(, [^\)]+)?\)/g, (match, method, path, bodyPart) => {
  if (method === 'GET') {
     // If there is no body part, add null, authHeader
     if (!bodyPart) {
        return \`await request('\${method}', \`\${path}\`, null, authHeader('liam'))\`;
     } else if (bodyPart.includes('authHeader')) {
        return match; // already fixed
     } else {
        return \`await request('\${method}', \`\${path}\`, \${bodyPart}, authHeader('liam'))\`;
     }
  } else {
     // POST, PATCH etc. They usually have a bodyPart
     if (bodyPart && !bodyPart.includes('authHeader')) {
        return \`await request('\${method}', \`\${path}\`\${bodyPart}, authHeader('liam'))\`;
     }
     return match;
  }
});

fs.writeFileSync(file, newContent);
console.log('Fixed ALL requests automatically');
