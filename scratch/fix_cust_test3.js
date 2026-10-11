const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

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
      const res = await request('POST', '/api/v1/auth/login', {
        email: creds.email,
        password: creds.password,
      });
      if (res.data && res.data.token) {
        TOKENS[key] = res.data.token;
      }
    } catch (e) {}
  }
`;

content = content.replace("const BASE_URL = 'http://localhost:5000';", "const BASE_URL = 'http://localhost:5000';\n" + AUTH_BLOCK);
content = content.replace("let totalPassed = 0;", "let totalPassed = 0;\n" + LOGIN_LOOP);

content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}\/orders`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}/orders`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}\/invoices`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}/invoices`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}\/payments`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}/payments`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}\/tickets`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}/tickets`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}\/contacts`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}/contacts`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/accounts\/\$\{accountId\}\/documents`\);/g, "const res = await request('GET', `/api/v1/customer-account/accounts/\${accountId}/documents`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('POST', `\/api\/v1\/customer-account\/tickets`, ticketPayload\);/g, "const res = await request('POST', `/api/v1/customer-account/tickets`, ticketPayload, authHeader('liam'));");
content = content.replace(/const res = await request\('GET', `\/api\/v1\/customer-account\/tickets\/\$\{createdTicketId\}`\);/g, "const res = await request('GET', `/api/v1/customer-account/tickets/\${createdTicketId}`, null, authHeader('liam'));");
content = content.replace(/const res = await request\('PATCH', `\/api\/v1\/customer-account\/tickets\/\$\{createdTicketId\}`, patchPayload\);/g, "const res = await request('PATCH', `/api/v1/customer-account/tickets/\${createdTicketId}`, patchPayload, authHeader('liam'));");
content = content.replace(/const res = await request\('POST', `\/api\/v1\/customer-account\/invoices\/\$\{targetInvoiceId\}\/pay`, paymentPayload\);/g, "const res = await request('POST', `/api/v1/customer-account/invoices/\${targetInvoiceId}/pay`, paymentPayload, authHeader('liam'));");


fs.writeFileSync(file, content);
console.log('Fixed customer test script correctly');
