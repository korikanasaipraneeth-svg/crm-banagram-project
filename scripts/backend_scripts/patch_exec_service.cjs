const fs = require('fs');
const file = 'src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

// Add import if missing
if (!content.includes('LeadRepository')) {
  content = content.replace(/import \{ crmDataCore \} from '\.\.\/core\/crmDataCore\.js';/, "import { crmDataCore } from '../core/crmDataCore.js';\nimport { LeadRepository } from '../repository/leadRepository.js';");
}

// Replace getLeads
content = content.replace(/static async getLeads\([\s\S]*?\}\n/, `static async getLeads(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const records = await LeadRepository.getLeads(tenantId);
    return records.map(r => ({
      id: r.id, organizationId: r.tenant_id, company: r.company, name: r.name, email: r.email, status: r.status, phone: r.phone
    }));
  }
`);

// Replace createLead
content = content.replace(/static async createLead\([\s\S]*?\}\n\s*\}/, `static async createLead(data: Partial<ExecLead>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await LeadRepository.createLead(tenantId, userId, {
      name: data.name || 'New Lead',
      email: data.email || '',
      company: data.company || 'Unknown',
      status: data.status || 'New',
      phone: data.phone || ''
    });
    const newLead = { id: res.id, organizationId: res.tenant_id, company: res.company, name: res.name, email: res.email, status: res.status, phone: res.phone };
    executiveEventEmitter.emit('update', newLead);
    return newLead;
  }`);

// Replace updateLead
content = content.replace(/static async updateLead\([\s\S]*?\}\n\s*\}/, `static async updateLead(leadId: string, data: Partial<ExecLead>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await LeadRepository.updateLead(tenantId, leadId, data);
    if (!res) throw new Error("Lead not found or unauthorized");
    const updatedLead = { id: res.id, organizationId: res.tenant_id, company: res.company, name: res.name, email: res.email, status: res.status, phone: res.phone };
    executiveEventEmitter.emit('update', updatedLead);
    return updatedLead;
  }`);

fs.writeFileSync(file, content);
console.log("Patched ExecutiveService.ts with LeadRepository!");
