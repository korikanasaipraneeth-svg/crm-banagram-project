const fs = require('fs');

const names = [
  'getCustomers',
  'getCustomerById',
  'createCustomer',
  'updateCustomer',
  'recalculateCustomerHealth',
  'getLeads',
  'getLeadById',
  'createLead',
  'updateLead',
  'convertLead',
  'getDeals',
  'getDealById',
  'createDeal',
  'updateDealStage',
  'updateDeal',
  'getOrders',
  'createOrder',
  'getInvoices',
  'createInvoice',
  'payInvoice',
  'recordInvoicePayment',
  'getPayments',
  'getTickets',
  'getTicketById',
  'createTicket',
  'updateTicketStatus',
  'getTasks',
  'createTask',
  'completeTask',
  'getApprovals',
  'createApproval',
  'actionApproval',
  'addTimelineEvent',
  'getTimelineEvents',
  'getTimeline',
  'addNotification',
  'getNotifications',
  'markNotificationRead',
  'markAllNotificationsRead',
  'getActivities',
  'recordAuditLog',
  'getAuditLogs',
  'deleteLead',
  'deleteDeal',
  'deleteCustomer',
  'getProducts',
  'getProductById',
  'createProduct',
  'updateProduct',
  'recordActivity'
];

let c = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

let i = 0;
c = c.replace(/public async \(/g, () => {
  if (i < names.length) {
    return 'public async ' + names[i++] + '(';
  }
  return 'public async (';
});

fs.writeFileSync('src/core/crmDataCore.ts', c);
console.log('Restored method names.');
