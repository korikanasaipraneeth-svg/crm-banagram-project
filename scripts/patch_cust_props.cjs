const fs = require('fs');
let c = fs.readFileSync('./backend/src/customer/customerService.ts', 'utf8');

const targetObj = `          contactsCount: 1,
          openDealsCount: 1,
          openTicketsCount: 0,
          activeSubscriptionsCount: 1,
          arr: coreCust.annualRevenue || 50000,
          mrr: (coreCust.annualRevenue || 50000) / 12,`;

const replacementObj = `          taxId: 'US-991204',
          registrationNumber: 'REG-1092',
          companySize: '500-1000',
          timezone: 'America/New_York',
          currency: 'USD',
          annualRevenue: coreCust.annualRevenue || 50000,
          totalContractValue: (coreCust.annualRevenue || 50000) * 2,
          openOrdersCount: 1,
          activeSubscriptionsCount: 1,
          openTicketsCount: 0,
          customerSince: '2026-01-01',
          lastActivity: new Date().toISOString(),
          lastContact: new Date().toISOString(),`;

c = c.replace(targetObj, replacementObj);
fs.writeFileSync('./backend/src/customer/customerService.ts', c, 'utf8');
console.log('Fixed CustomerAccount object properties!');
