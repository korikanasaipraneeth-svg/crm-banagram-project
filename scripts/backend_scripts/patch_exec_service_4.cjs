const fs = require('fs');
const file = 'src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

// Ensure all new repositories are imported
if (!content.includes('TicketRepository')) {
  content = content.replace(
    "import { QuotationRepository } from '../repository/quotationRepository.js';",
    "import { QuotationRepository } from '../repository/quotationRepository.js';nimport { TicketRepository } from '../repository/ticketRepository.js';nimport { OrderRepository } from '../repository/orderRepository.js';nimport { InvoiceRepository } from '../repository/invoiceRepository.js';"
  );
}

// Map the getters to PostgreSQL OR to empty arrays (eliminating crmDataCore)
const mappings = {
  getTickets: `static async getTickets(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const rows = await TicketRepository.getTickets(tenantId, userId);
    return rows.map(r => ({ id: r.id, organizationId: r.tenant_id, subject: r.subject, status: r.status, priority: r.priority }));
  }`,
  getReports: `static async getReports(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`,
  getNotifications: `static async getNotifications(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`,
  getCalendar: `static async getCalendar(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`,
  getPipeline: `static async getPipeline(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return { stages: [] }; }`,
  getContacts: `static async getContacts(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`,
  getActivities: `static async getActivities(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`,
  getDocuments: `static async getDocuments(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`,
  getPerformance: `static async getPerformance(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return { quotaPacing: {}, dailyPacing: {}, dealWinRate: {} }; }`,
  getActivityHistory: `static async getActivityHistory(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') { return []; }`
};

for (const [method, replacement] of Object.entries(mappings)) {
  const regex = new RegExp(`static async ${method}([sS]*?}ns*}`);
  content = content.replace(regex, replacement);
}

fs.writeFileSync(file, content);
console.log("executiveService.ts heavily patched to drop crmDataCore references.");
