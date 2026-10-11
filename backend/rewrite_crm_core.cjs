
const fs = require('fs');
let c = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

c = c.replace(/import \{ pool, isDbOnline \} from '\.\.\/db\/client\.js';/, 'import { pool, isDbOnline } from \'../db/client.js\';\nimport { genericSelect, genericInsert, genericUpdate } from \'../db/genericCrud.js\';');

// make methods async
c = c.replace(/public (get|create|update|delete|record|action|add|mark|complete)([A-Za-z]+)\(/g, 'public async (');

// getters
c = c.replace(/let result = \[\.\.\.this\.customers\];[\s\S]*?return result;/g, 'return await genericSelect(\'customers\', filter);');
c = c.replace(/let result = \[\.\.\.this\.leads\];[\s\S]*?return result;/g, 'return await genericSelect(\'leads\', filter);');
c = c.replace(/let result = \[\.\.\.this\.deals\];[\s\S]*?return result;/g, 'return await genericSelect(\'deals\', filter);');
c = c.replace(/let result = \[\.\.\.this\.orders\];[\s\S]*?return result;/g, 'return await genericSelect(\'orders\', filter);');
c = c.replace(/let result = \[\.\.\.this\.invoices\];[\s\S]*?return result;/g, 'return await genericSelect(\'invoices\', filter);');
c = c.replace(/let result = \[\.\.\.this\.tickets\];[\s\S]*?return result;/g, 'return await genericSelect(\'tickets\', filter);');
c = c.replace(/let result = \[\.\.\.this\.tasks\];[\s\S]*?return result;/g, 'return await genericSelect(\'tasks\', filter);');
c = c.replace(/let result = \[\.\.\.this\.approvals\];[\s\S]*?return result;/g, 'return await genericSelect(\'approvals\', filter);');
c = c.replace(/let result = \[\.\.\.this\.activities\];[\s\S]*?return result;/g, 'return await genericSelect(\'activities\', filter);');

// getById
c = c.replace(/return this\.customers\.find\(c => c\.id === id\);/g, 'const res = await genericSelect(\'customers\', { id }); return res[0];');
c = c.replace(/return this\.leads\.find\(l => l\.id === id\);/g, 'const res = await genericSelect(\'leads\', { id }); return res[0];');
c = c.replace(/return this\.deals\.find\(d => d\.id === id\);/g, 'const res = await genericSelect(\'deals\', { id }); return res[0];');
c = c.replace(/return this\.tickets\.find\(t => t\.id === id\);/g, 'const res = await genericSelect(\'tickets\', { id }); return res[0];');

// unshifts
c = c.replace(/this\.customers\.unshift\(newCustomer\);/g, 'await genericInsert(\'customers\', newCustomer);');
c = c.replace(/this\.leads\.unshift\(newLead\);/g, 'await genericInsert(\'leads\', newLead);');
c = c.replace(/this\.deals\.unshift\(newDeal\);/g, 'await genericInsert(\'deals\', newDeal);');
c = c.replace(/this\.orders\.unshift\(newOrder\);/g, 'await genericInsert(\'orders\', newOrder);');
c = c.replace(/this\.invoices\.unshift\(newInvoice\);/g, 'await genericInsert(\'invoices\', newInvoice);');
c = c.replace(/this\.payments\.unshift\(newPayment\);/g, 'await genericInsert(\'payments\', newPayment);');
c = c.replace(/this\.tickets\.unshift\(newTicket\);/g, 'await genericInsert(\'tickets\', newTicket);');
c = c.replace(/this\.tasks\.unshift\(newTask\);/g, 'await genericInsert(\'tasks\', newTask);');
c = c.replace(/this\.approvals\.unshift\(newApproval\);/g, 'await genericInsert(\'approvals\', newApproval);');

fs.writeFileSync('src/core/crmDataCore.ts', c);

