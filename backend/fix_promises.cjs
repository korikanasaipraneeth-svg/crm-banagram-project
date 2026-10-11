
const fs = require('fs');
let c = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

c = c.replace(/: (CoreCustomer\[\]|CoreCustomer \| null|CoreCustomer | undefined|CoreCustomer) \{/g, ': Promise<> {');
c = c.replace(/: (CoreLead\[\]|CoreLead \| null|CoreLead \| undefined|CoreLead) \{/g, ': Promise<> {');
c = c.replace(/: (CoreDeal\[\]|CoreDeal \| null|CoreDeal \| undefined|CoreDeal) \{/g, ': Promise<> {');
c = c.replace(/: (CoreOrder\[\]|CoreOrder \| null|CoreOrder \| undefined|CoreOrder) \{/g, ': Promise<> {');
c = c.replace(/: (CoreInvoice\[\]|CoreInvoice \| null|CoreInvoice \| undefined|CoreInvoice) \{/g, ': Promise<> {');
c = c.replace(/: (CorePayment\[\]|CorePayment \| null|CorePayment \| undefined|CorePayment) \{/g, ': Promise<> {');
c = c.replace(/: (CoreTicket\[\]|CoreTicket \| null|CoreTicket \| undefined|CoreTicket) \{/g, ': Promise<> {');
c = c.replace(/: (CoreTask\[\]|CoreTask \| null|CoreTask \| undefined|CoreTask) \{/g, ': Promise<> {');
c = c.replace(/: (CoreApproval\[\]|CoreApproval \| null|CoreApproval \| undefined|CoreApproval) \{/g, ': Promise<> {');
c = c.replace(/: (CoreNotification\[\]|CoreNotification \| null|CoreNotification \| undefined|CoreNotification) \{/g, ': Promise<> {');
c = c.replace(/: (CoreActivity\[\]|CoreActivity \| null|CoreActivity \| undefined|CoreActivity) \{/g, ': Promise<> {');
c = c.replace(/: (CoreAuditLog\[\]|CoreAuditLog \| null|CoreAuditLog \| undefined|CoreAuditLog) \{/g, ': Promise<> {');
c = c.replace(/: (CoreProduct\[\]|CoreProduct \| null|CoreProduct \| undefined|CoreProduct) \{/g, ': Promise<> {');

fs.writeFileSync('src/core/crmDataCore.ts', c);

