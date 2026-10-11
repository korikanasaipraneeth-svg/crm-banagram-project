import { CustomerRepository } from './src/repository/customerRepository.js';
import { OpportunityRepository } from './src/repository/opportunityRepository.js';

async function test() {
  try {
    const cust = await CustomerRepository.createCustomer('tenant-acme', null, { name: 'Acme Corp', status: 'active' });
    console.log("Created Customer:", cust.id);

    const opp = await OpportunityRepository.createOpportunity('tenant-acme', { title: 'Q4 Deal', customer_id: cust.id, value: 50000 });
    console.log("Created Opp:", opp.id);

    const customers = await CustomerRepository.getCustomers('tenant-acme');
    console.log("Total Acme Customers:", customers.length);

    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

test();
