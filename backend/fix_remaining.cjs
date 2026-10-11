
const fs = require('fs');

function replaceAll(file, find, replace) {
    let c = fs.readFileSync(file, 'utf8');
    c = c.split(find).join(replace);
    fs.writeFileSync(file, c);
}

replaceAll('src/index.ts', 'await { organizationId: orgId, userId: user.id });', 'await crmDataCore.getNotifications({ organizationId: orgId, userId: user.id });');
replaceAll('src/index.ts', 'await String(req.params.id), orgId);', 'await crmDataCore.markNotificationRead(String(req.params.id), orgId);');
replaceAll('src/index.ts', 'await orgId, user.id);', 'await crmDataCore.markAllNotificationsRead(orgId, user.id);');

replaceAll('src/platform/platformService.ts', 'await ticketId);', 'await crmDataCore.getTicketById(ticketId);');

replaceAll('src/quality/dataQualityService.ts', 'await targetId)!;', 'await crmDataCore.getCustomerById(targetId)!;');

replaceAll('src/sales/salesRoutes.ts', 'await dealId);', 'await crmDataCore.getDealById(dealId);');

replaceAll('src/sales/salesService.ts', 'await customerId);', 'await crmDataCore.getCustomerById(customerId);');
replaceAll('src/sales/salesService.ts', 'await customer.id);', 'await crmDataCore.getTimelineEvents(customer.id);');

console.log('Fixed remaining syntax errors');

