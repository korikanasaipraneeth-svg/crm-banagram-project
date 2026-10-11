const fs = require('fs');
let c = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

c = c.replace(/Object\.assign\(customer, updates, \{ updatedAt: new Date\(\)\.toISOString\(\) \}\);/g, "customer = await genericUpdate('customers', id, { ...updates, updatedAt: new Date().toISOString() });");
c = c.replace(/Object\.assign\(lead, updates, \{ updatedAt: new Date\(\)\.toISOString\(\) \}\);/g, "lead = await genericUpdate('leads', id, { ...updates, updatedAt: new Date().toISOString() });");
c = c.replace(/Object\.assign\(deal, updates, \{ updatedAt: new Date\(\)\.toISOString\(\) \}\);/g, "deal = await genericUpdate('deals', id, { ...updates, updatedAt: new Date().toISOString() });");
c = c.replace(/Object\.assign\(ticket, updates, \{ updatedDate: new Date\(\)\.toISOString\(\) \}\);/g, "ticket = await genericUpdate('tickets', id, { ...updates, updatedDate: new Date().toISOString() });");

fs.writeFileSync('src/core/crmDataCore.ts', c);
