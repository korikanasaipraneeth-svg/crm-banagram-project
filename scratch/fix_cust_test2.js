const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

const AUTH_BLOCK = `
const TOKENS = {};
function authHeader(userKey) {
  if (!TOKENS[userKey]) throw new Error(\`No token for \${userKey}\`);
  return { 'Authorization': \`Bearer \${TOKENS[userKey]}\` };
}

const authCreds = {
  liam: { email: 'sales.exec@acme.com', password: 'Password123!', role: 'Sales Executive' },
  teamLead: { email: 'team.lead@acme.com', password: 'Password123!', role: 'Team Lead' },
  salesManager: { email: 'sales.manager@acme.com', password: 'Password123!', role: 'Sales Manager' },
  deptHead: { email: 'dept.head@acme.com', password: 'Password123!', role: 'Department Head' },
  regionalMgr: { email: 'regional.mgr@acme.com', password: 'Password123!', role: 'Regional Manager' },
  orgAdmin: { email: 'org.admin@acme.com', password: 'Password123!', role: 'Organization Admin' },
};
`;

const LOGIN_LOOP = `
  for (const [key, creds] of Object.entries(authCreds)) {
    try {
      const res = await request('POST', '/auth/login', {
        email: creds.email,
        password: creds.password,
      });
      if (res.data && res.data.token) {
        TOKENS[key] = res.data.token;
      }
    } catch (e) {}
  }
`;

content = content.replace("const API_URL = 'http://localhost:5000/api/v1';", "const API_URL = 'http://localhost:5000/api/v1';\n" + AUTH_BLOCK);
content = content.replace("let totalPassed = 0;", "let totalPassed = 0;\n" + LOGIN_LOOP);

fs.writeFileSync(file, content);
console.log('Fixed auth for customer script');
