const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

const newContent = content.replace(/await request\('([^']+)', `([^`]+)`(, [^\)]+)?\)/g, (match, method, path, bodyPart) => {
  if (method === 'GET') {
     if (!bodyPart) {
        return "await request('" + method + "', `" + path + "`, null, authHeader('liam'))";
     } else if (bodyPart.includes('authHeader')) {
        return match; 
     } else {
        return "await request('" + method + "', `" + path + "`" + bodyPart + ", authHeader('liam'))";
     }
  } else {
     if (bodyPart && !bodyPart.includes('authHeader')) {
        return "await request('" + method + "', `" + path + "`" + bodyPart + ", authHeader('liam'))";
     }
     return match;
  }
});

fs.writeFileSync(file, newContent);
console.log('Fixed ALL requests automatically');
