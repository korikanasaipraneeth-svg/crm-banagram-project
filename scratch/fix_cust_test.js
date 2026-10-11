const fs = require('fs');
let syncFile = 'scripts/test_cross_dashboard_sync.cjs';
let custFile = 'scripts/test_customer_account_system.cjs';

let syncContent = fs.readFileSync(syncFile, 'utf8');
let custContent = fs.readFileSync(custFile, 'utf8');

const loginRegex = /const TOKENS = \{\};[\s\S]*?function authHeader\(userKey\) \{[\s\S]*?return \{ 'Authorization': `Bearer \$\{TOKENS\[userKey\]\}` \};[\s\S]*?\}/m;
const authBlock = syncContent.match(loginRegex)[0];

const loginLoopRegex = /const authCreds = \{[\s\S]*?for \(const \[key, creds\] of Object\.entries\(authCreds\)\) \{[\s\S]*?\}/m;
const loginLoop = syncContent.match(loginLoopRegex)[0];

// Insert authBlock at the top
custContent = custContent.replace("const API_URL = 'http://localhost:5000/api/v1';", "const API_URL = 'http://localhost:5000/api/v1';\n\n" + authBlock);

// Insert loginLoop inside runTests
custContent = custContent.replace("let totalPassed = 0;", "let totalPassed = 0;\n\n" + loginLoop);

// Replace headers: {} with authHeader('liam')
// Find all request calls and add headers.
// Since test_customer_account_system.cjs has a slightly different request wrapper:
// function request(method, path, body = null, headers = {})
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts`\);/g, "const res = await request('GET', `/customer-account/accounts`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}\/orders`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}/orders`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}\/invoices`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}/invoices`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}\/payments`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}/payments`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}\/tickets`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}/tickets`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}\/contacts`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}/contacts`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/accounts\/\$\{accountId\}\/documents`\);/g, "const res = await request('GET', `/customer-account/accounts/\${accountId}/documents`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('POST', `\/customer-account\/tickets`, ticketPayload\);/g, "const res = await request('POST', `/customer-account/tickets`, ticketPayload, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('GET', `\/customer-account\/tickets\/\$\{createdTicketId\}`\);/g, "const res = await request('GET', `/customer-account/tickets/\${createdTicketId}`, null, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('PATCH', `\/customer-account\/tickets\/\$\{createdTicketId\}`, patchPayload\);/g, "const res = await request('PATCH', `/customer-account/tickets/\${createdTicketId}`, patchPayload, authHeader('liam'));");
custContent = custContent.replace(/const res = await request\('POST', `\/customer-account\/invoices\/\$\{targetInvoiceId\}\/pay`, paymentPayload\);/g, "const res = await request('POST', `/customer-account/invoices/\${targetInvoiceId}/pay`, paymentPayload, authHeader('liam'));");

fs.writeFileSync(custFile, custContent);
console.log('Fixed customer test script');
