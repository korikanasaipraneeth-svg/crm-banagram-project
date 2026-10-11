import { LeadRepository } from './src/repository/leadRepository.js';

async function testRls() {
  try {
    // 1. Create a lead for Tenant A
    const leadA = await LeadRepository.createLead('tenant-A', null, {
      name: 'Tenant A Lead', email: 'a@a.com', company: 'Corp A'
    });
    console.log("Created Lead for Tenant A:", leadA.id);

    // 2. Create a lead for Tenant B
    const leadB = await LeadRepository.createLead('tenant-B', null, {
      name: 'Tenant B Lead', email: 'b@b.com', company: 'Corp B'
    });
    console.log("Created Lead for Tenant B:", leadB.id);

    // 3. Query as Tenant A
    const leadsA = await LeadRepository.getLeads('tenant-A');
    console.log("Leads seen by Tenant A:", leadsA.map(l => l.tenant_id));

    // 4. Query as Tenant B
    const leadsB = await LeadRepository.getLeads('tenant-B');
    console.log("Leads seen by Tenant B:", leadsB.map(l => l.tenant_id));
    
    process.exit(0);
  } catch (e) {
    console.error("Test failed:", e);
    process.exit(1);
  }
}

testRls();
