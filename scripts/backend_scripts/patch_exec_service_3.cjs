const fs = require('fs');
const file = 'src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('TaskRepository')) {
  content = content.replace(
    "import { OpportunityRepository } from '../repository/opportunityRepository.js';", 
    "import { OpportunityRepository } from '../repository/opportunityRepository.js';nimport { TaskRepository } from '../repository/taskRepository.js';nimport { QuotationRepository } from '../repository/quotationRepository.js';"
  );
}

// 1. getTasks
content = content.replace(/static async getTasks([sS]*?}ns*}/, `static async getTasks(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const rows = await TaskRepository.getTasks(tenantId, userId);
    return rows.map(r => ({ id: r.id, organizationId: r.tenant_id, title: r.title, dueDate: r.due_date, priority: r.priority, status: r.status }));
}`);

// 2. createTask
content = content.replace(/static async createTask([sS]*?}ns*}/, `static async createTask(data: Partial<ExecTask>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await TaskRepository.createTask(tenantId, userId, { title: data.title || 'New Task', due_date: data.dueDate, priority: data.priority, status: data.status });
    const newTask = { id: res.id, organizationId: res.tenant_id, title: res.title, dueDate: res.due_date, priority: res.priority, status: res.status };
    executiveEventEmitter.emit('update', newTask);
    return newTask;
}`);

// 3. updateTaskStatus
content = content.replace(/static async updateTaskStatus([sS]*?}ns*}/, `static async updateTaskStatus(taskId: string, status: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await TaskRepository.updateTask(tenantId, taskId, userId, { status });
    if (!res) throw new Error("Task not found or unauthorized");
    const updated = { id: res.id, organizationId: res.tenant_id, title: res.title, dueDate: res.due_date, priority: res.priority, status: res.status };
    executiveEventEmitter.emit('update', updated);
    return updated;
}`);

// 4. getQuotations
content = content.replace(/static async getQuotations([sS]*?}ns*}/, `static async getQuotations(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const rows = await QuotationRepository.getQuotations(tenantId, userId);
    return rows.map(r => ({ id: r.id, organizationId: r.tenant_id, title: r.title, customerId: r.customer_id, totalAmount: Number(r.total_amount), status: r.status, validUntil: r.valid_until }));
}`);

// 5. createQuotation
content = content.replace(/static async createQuotation([sS]*?}ns*}/, `static async createQuotation(data: Partial<ExecQuotation>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await QuotationRepository.createQuotation(tenantId, userId, { title: data.title || 'Quote', customer_id: data.customerId, total_amount: data.totalAmount || 0, discount_pct: data.discountPct });
    const newQ = { id: res.id, organizationId: res.tenant_id, title: res.title, customerId: res.customer_id, totalAmount: Number(res.total_amount), status: res.status, validUntil: res.valid_until };
    executiveEventEmitter.emit('update', newQ);
    return newQ;
}`);

fs.writeFileSync(file, content);
console.log("Patched ExecutiveService.ts with Task and Quotation Repositories!");
