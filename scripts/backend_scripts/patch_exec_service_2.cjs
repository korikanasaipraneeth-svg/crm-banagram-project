const fs = require('fs');
const file = 'src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

// Imports
if (!content.includes('CustomerRepository')) {
  content = content.replace(/import \{ LeadRepository \} from '\.\.\/repository\/leadRepository\.js';/, "import { LeadRepository } from '../repository/leadRepository.js';\nimport { CustomerRepository } from '../repository/customerRepository.js';\nimport { OpportunityRepository } from '../repository/opportunityRepository.js';");
}

// 1. getCustomers
content = content.replace(/static async getCustomers\([\s\S]*?\}\n\s*\}/, `static async getCustomers(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const rows = await CustomerRepository.getCustomers(tenantId);
    return rows.map(r => ({
      id: r.id, organizationId: r.tenant_id, name: r.name, email: r.email, phone: r.phone, company: r.company, status: r.status
    }));
  }`);

// 2. getDeals & getOpportunities
const getOppsReplacement = `static async getOpportunities(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const rows = await OpportunityRepository.getOpportunities(tenantId);
    return rows.map(r => ({
      id: r.id, organizationId: r.tenant_id, title: r.title, value: Number(r.value), stage: r.stage, customerId: r.customer_id
    }));
  }`;
content = content.replace(/static async getOpportunities\([\s\S]*?\}\n\s*\}/, getOppsReplacement);
content = content.replace(/static async getDeals\([\s\S]*?\}\n\s*\}/, getOppsReplacement.replace('getOpportunities', 'getDeals'));

// 3. updateDealStage
content = content.replace(/static async updateDealStage\([\s\S]*?\}\n\s*\}/, `static async updateDealStage(dealId: string, stage: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await OpportunityRepository.updateOpportunityStage(tenantId, dealId, stage);
    if (!res) throw new Error("Deal not found or unauthorized");
    const updated = { id: res.id, organizationId: res.tenant_id, title: res.title, value: Number(res.value), stage: res.stage, customerId: res.customer_id };
    executiveEventEmitter.emit('update', updated);
    return updated;
  }`);

fs.writeFileSync(file, content);
console.log("Patched ExecutiveService.ts with Customer and Opportunity Repositories!");
