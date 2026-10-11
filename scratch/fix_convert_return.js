const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /return \{ success: true, leadId, converted: true, customerAccountId: customerId, dealId: dealId \};/g;
const replacement = `return { success: true, leadId, converted: true, customerAccountId: customerId, dealId: dealId, customer: { id: customerId, name: lead.company }, deal: { id: dealId, title: payload.dealTitle || lead.company + ' Deal' } };`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed return objects');
