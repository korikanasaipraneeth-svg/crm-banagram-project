const fs = require('fs');
let file = 'scripts/test_enterprise_architecture.cjs';
let content = fs.readFileSync(file, 'utf8');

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

content = content.replace("let failed = 0;\n" + LOGIN_LOOP, "let failed = 0;");
content = content.replace("async function runTests() {", "async function runTests() {\n" + LOGIN_LOOP);

fs.writeFileSync(file, content);
console.log('Fixed arch test script syntax');
