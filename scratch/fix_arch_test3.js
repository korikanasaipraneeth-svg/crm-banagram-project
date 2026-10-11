const fs = require('fs');
let file = 'scripts/test_enterprise_architecture.cjs';
let content = fs.readFileSync(file, 'utf8');

const AUTH_CREDS = `
const authCreds = {
  liam: { email: 'sales.exec@acme.com', password: 'Password123!', role: 'Sales Executive' },
  teamLead: { email: 'team.lead@acme.com', password: 'Password123!', role: 'Team Lead' },
  salesManager: { email: 'sales.manager@acme.com', password: 'Password123!', role: 'Sales Manager' },
  deptHead: { email: 'dept.head@acme.com', password: 'Password123!', role: 'Department Head' },
  regionalMgr: { email: 'regional.mgr@acme.com', password: 'Password123!', role: 'Regional Manager' },
  orgAdmin: { email: 'org.admin@acme.com', password: 'Password123!', role: 'Organization Admin' },
};
`;

content = content.replace("const authCreds = {\n  liam: { email: 'sales.exec@acme.com', password: 'Password123!', role: 'Sales Executive' },\n};", AUTH_CREDS);

content = content.replace(/'Bearer demo-sales-token'/g, "`Bearer ${TOKENS.salesManager}`");
content = content.replace(/'Bearer demo-org-token'/g, "`Bearer ${TOKENS.orgAdmin}`");
content = content.replace(/'Bearer demo-token'/g, "`Bearer ${TOKENS.liam}`");
content = content.replace(/'Bearer demo-team-token'/g, "`Bearer ${TOKENS.teamLead}`");


fs.writeFileSync(file, content);
console.log('Fixed arch test tokens');
