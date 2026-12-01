const fs = require('fs');
let c = fs.readFileSync('./backend/src/customer/customerService.ts', 'utf8');

const targetUpdate = `  public static async updateAccount(id: string, updates: Partial<CustomerAccount>, actor: any): Promise<CustomerAccount | null> {
    const idx = memoryAccounts.findIndex(a => a.id === id);
    if (idx === -1) return null;`;

const replacementUpdate = `  public static async updateAccount(id: string, updates: Partial<CustomerAccount>, actor: any): Promise<CustomerAccount | null> {
    let idx = memoryAccounts.findIndex(a => a.id === id);
    if (idx === -1) {
      const coreCust = await crmDataCore.getCustomerById(id);
      if (coreCust) {
        memoryAccounts.push({
          id: coreCust.id,
          organizationId: coreCust.organizationId || 'tenant-acme',
          name: coreCust.name || 'Account',
          legalName: coreCust.name,
          accountType: 'Enterprise',
          tier: 'Tier 1',
          industry: coreCust.industry || 'Technology',
          region: 'North America',
          status: 'Active',
          ownerId: coreCust.ownerId || 'u-1',
          ownerName: coreCust.ownerName || 'Diana Vance',
          ownerEmail: coreCust.ownerEmail || 'diana.vance@arsp.internal',
          website: coreCust.website,
          phone: coreCust.phone,
          email: coreCust.email,
          address: { country: 'USA' },
          contactsCount: 1,
          openDealsCount: 1,
          openTicketsCount: 0,
          activeSubscriptionsCount: 1,
          arr: coreCust.annualRevenue || 50000,
          mrr: (coreCust.annualRevenue || 50000) / 12,
          healthScore: 90,
          healthStatus: 'Good',
          createdAt: coreCust.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        idx = memoryAccounts.length - 1;
      }
    }
    if (idx === -1) return null;`;

const targetDelete = `    const idx = memoryAccounts.findIndex(a => a.id === id && (actor.role === 'Platform Admin' || a.organizationId === organizationId));
    if (idx === -1) return false;

    const [removed] = memoryAccounts.splice(idx, 1);`;

const replacementDelete = `    const idx = memoryAccounts.findIndex(a => a.id === id && (actor.role === 'Platform Admin' || a.organizationId === organizationId));
    if (idx !== -1) {
      memoryAccounts.splice(idx, 1);
    }`;

c = c.replace(targetUpdate, replacementUpdate);
c = c.replace(targetDelete, replacementDelete);

fs.writeFileSync('./backend/src/customer/customerService.ts', c, 'utf8');
console.log('Patched customerService.ts updateAccount & deleteAccount!');
