const fs = require('fs');

function replaceAll(file, find, replace) {
    let c = fs.readFileSync(file, 'utf8');
    c = c.split(find).join(replace);
    fs.writeFileSync(file, c);
}

let cs = fs.readFileSync('src/customer/customerService.ts', 'utf8');
cs = cs.replace(/await crmDataCore\.updateTicketStatus\(ticketId, status, req\.body\.assigneeId, user\);/g, 'await crmDataCore.updateTicketStatus(ticketId, status, user);');
fs.writeFileSync('src/customer/customerService.ts', cs);

let ix = fs.readFileSync('src/index.ts', 'utf8');
ix = ix.replace(/await crmDataCore\.updateLead\(leadId, 'Qualified', user\);/g, "await crmDataCore.updateLead(leadId, { status: 'Qualified' }, user);");
fs.writeFileSync('src/index.ts', ix);

let ss = fs.readFileSync('src/sales/salesService.ts', 'utf8');
ss = ss.replace(/await crmDataCore\.getLeads\(\)\.filter/g, '(await crmDataCore.getLeads()).filter');
ss = ss.replace(/await crmDataCore\.getDeals\(\)\.filter/g, '(await crmDataCore.getDeals()).filter');
fs.writeFileSync('src/sales/salesService.ts', ss);

let ts = fs.readFileSync('src/team/teamService.ts', 'utf8');
ts = ts.replace(/await crmDataCore\.getTasks\(\)\.find/g, '(await crmDataCore.getTasks()).find');
ts = ts.replace(/await crmDataCore\.getLeads\(\)\.find/g, '(await crmDataCore.getLeads()).find');
fs.writeFileSync('src/team/teamService.ts', ts);

console.log('Fixed final compilation errors');
