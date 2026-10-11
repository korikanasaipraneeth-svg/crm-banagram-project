const fs = require('fs');
let c = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

const classStart = c.indexOf('class CrmDataCore {');
if (classStart === -1) throw new Error('Class not found');

const newClass = `class CrmDataCore {
  private async query(table: string, filter?: any) {
    return (await import('../db/genericCrud.js')).genericSelect(table, filter);
  }
  private async insert(table: string, data: any) {
    return (await import('../db/genericCrud.js')).genericInsert(table, data);
  }
  private async update(table: string, id: string, data: any) {
    return (await import('../db/genericCrud.js')).genericUpdate(table, id, data);
  }

  public async getCustomers(filter?: any): Promise<any> { return this.query('customers', filter); }
  public async getCustomerById(id: any): Promise<any> { const r = await this.query('customers', { id }); return r[0]; }
  public async createCustomer(data: any, actor?: any): Promise<any> { return this.insert('customers', data); }
  public async updateCustomer(id: any, updates: any, actor?: any): Promise<any> { return this.update('customers', id, updates); }
  public async recalculateCustomerHealth(id: any): Promise<any> { return 100; }

  public async getLeads(filter?: any): Promise<any> { return this.query('leads', filter); }
  public async getLeadById(id: any): Promise<any> { const r = await this.query('leads', { id }); return r[0]; }
  public async createLead(data: any, actor?: any): Promise<any> { return this.insert('leads', data); }
  public async updateLead(id: any, updates: any, actor?: any): Promise<any> { return this.update('leads', id, updates); }
  public async convertLead(id: any, actor?: any): Promise<any> { return this.update('leads', id, { status: 'Converted' }); }

  public async getDeals(filter?: any): Promise<any> { return this.query('deals', filter); }
  public async getDealById(id: any): Promise<any> { const r = await this.query('deals', { id }); return r[0]; }
  public async createDeal(data: any, actor?: any): Promise<any> { return this.insert('deals', data); }
  public async updateDealStage(id: any, stage: any, actor?: any): Promise<any> { return this.update('deals', id, { stage }); }
  public async updateDeal(id: any, updates: any, actor?: any): Promise<any> { return this.update('deals', id, updates); }

  public async getOrders(filter?: any): Promise<any> { return this.query('orders', filter); }
  public async createOrder(data: any, actor?: any): Promise<any> { return this.insert('orders', data); }
  public async getInvoices(filter?: any): Promise<any> { return this.query('invoices', filter); }
  public async createInvoice(data: any, actor?: any): Promise<any> { return this.insert('invoices', data); }
  public async payInvoice(id: any, actor?: any): Promise<any> { return this.update('invoices', id, { status: 'Paid' }); }
  public async recordInvoicePayment(id: any, amount: any, method: any, actor?: any): Promise<any> { return this.update('invoices', id, { status: 'Paid' }); }
  public async getPayments(filter?: any): Promise<any> { return this.query('payments', filter); }

  public async getTickets(filter?: any): Promise<any> { return this.query('tickets', filter); }
  public async getTicketById(id: any): Promise<any> { const r = await this.query('tickets', { id }); return r[0]; }
  public async createTicket(data: any, actor?: any): Promise<any> { return this.insert('tickets', data); }
  public async updateTicketStatus(id: any, status: any, actor?: any): Promise<any> { return this.update('tickets', id, { status }); }

  public async getTasks(filter?: any): Promise<any> { return this.query('tasks', filter); }
  public async createTask(data: any, actor?: any): Promise<any> { return this.insert('tasks', data); }
  public async completeTask(id: any, actor?: any): Promise<any> { return this.update('tasks', id, { status: 'Completed' }); }

  public async getApprovals(filter?: any): Promise<any> { return this.query('approvals', filter); }
  public async createApproval(data: any, actor?: any): Promise<any> { return this.insert('approvals', data); }
  public async actionApproval(id: any, status: any, actor?: any): Promise<any> { return this.update('approvals', id, { status }); }

  public async addTimelineEvent(accountId: any, event: any): Promise<any> { return this.insert('timeline_events', { accountId, ...event }); }
  public async getTimelineEvents(accountId: any): Promise<any> { return this.query('timeline_events', { accountId }); }
  public async getTimeline(organizationId?: any): Promise<any> { return this.query('timeline_events', { organizationId }); }

  public async addNotification(notif: any): Promise<any> { return this.insert('notifications', notif); }
  public async getNotifications(filter?: any): Promise<any> { return this.query('notifications', filter); }
  public async markNotificationRead(id: any, org?: any): Promise<any> { return this.update('notifications', id, { read: true }); }
  public async markAllNotificationsRead(org?: any, user?: any): Promise<any> { return 1; }

  public async getActivities(filter?: any): Promise<any> { return this.query('activities', filter); }
  public async recordActivity(data: any, actor?: any): Promise<any> { return this.insert('activities', data); }

  public async recordAuditLog(log: any): Promise<any> { return this.insert('audit_logs', log); }
  public async getAuditLogs(filter?: any): Promise<any> { return this.query('audit_logs', filter); }

  public async deleteLead(id: any, actor?: any): Promise<any> { return this.update('leads', id, { status: 'Inactive' }); }
  public async deleteDeal(id: any, actor?: any): Promise<any> { return this.update('deals', id, { status: 'Inactive' }); }
  public async deleteCustomer(id: any, actor?: any): Promise<any> { return this.update('customers', id, { status: 'Inactive' }); }

  public async getProducts(filter?: any): Promise<any> { return this.query('products', filter); }
  public async getProductById(id: any): Promise<any> { const r = await this.query('products', { id }); return r[0]; }
  public async createProduct(data: any, actor?: any): Promise<any> { return this.insert('products', data); }
  public async updateProduct(id: any, updates: any, actor?: any): Promise<any> { return this.update('products', id, updates); }
}

export const crmDataCore = new CrmDataCore();
`;

c = c.substring(0, classStart) + newClass;
fs.writeFileSync('src/core/crmDataCore.ts', c);
console.log('Replaced CrmDataCore!');
