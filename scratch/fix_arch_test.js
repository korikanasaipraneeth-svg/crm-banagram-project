const fs = require('fs');
let file = 'scripts/test_enterprise_architecture.cjs';
let content = fs.readFileSync(file, 'utf8');

// I will just define authHeader and TOKENS, and login loop!
const AUTH_BLOCK = `
const TOKENS = {};
function authHeader(userKey) {
  if (!TOKENS[userKey]) return { 'Authorization': \`Bearer demo-sales-exec-token\` };
  return { 'Authorization': \`Bearer \${TOKENS[userKey]}\` };
}

const authCreds = {
  liam: { email: 'sales.exec@acme.com', password: 'Password123!', role: 'Sales Executive' },
};
`;

const LOGIN_LOOP = `
  for (const [key, creds] of Object.entries(authCreds)) {
    try {
      const res = await request('POST', '/api/v1/auth/login', {}, {
        email: creds.email,
        password: creds.password,
      });
      if (res.body && res.body.token) {
        TOKENS[key] = res.body.token;
      }
    } catch (e) {}
  }
`;

content = content.replace("const BASE_URL = 'http://localhost:5000';", "const BASE_URL = 'http://localhost:5000';\n" + AUTH_BLOCK);
content = content.replace("let failed = 0;", "let failed = 0;\n" + LOGIN_LOOP);

content = content.replace(/null, authHeader\('liam'\)/g, "{ ...authHeader('liam') }");

fs.writeFileSync(file, content);
console.log('Fixed arch test script');
