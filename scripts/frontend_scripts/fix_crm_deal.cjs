const fs = require('fs');
const file = 'src/services/crmStorage.ts';
let content = fs.readFileSync(file, 'utf8');

const newMethod = `
  createDeal(dealData: Partial<Deal>): Deal {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
    const newDeal: Deal = {
      id: \`deal-\${Date.now()}\`,
      tenantId: dealData.tenantId || 'tenant-acme',
      customerId: dealData.customerId || '',
      customerName: dealData.customerName || '',
      productId: dealData.productId,
      productName: dealData.productName || 'Unknown Product',
      value: dealData.value || 0,
      stage: dealData.stage || 'DISCOVERY',
      probability: dealData.probability || 30,
      riskScore: 50,
      riskLevel: 'MEDIUM',
      riskFactors: [],
      recommendedActions: ['Follow up with customer inquiry'],
      expectedCloseDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
      assignedSalesId: dealData.assignedSalesId || 'user-lokesh-gsi', // Assign to default sales
      assignedSalesName: dealData.assignedSalesName || 'Ashapu Lokesh',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...dealData
    };
    all.unshift(newDeal);
    this.setItem(STORAGE_KEYS.DEALS, all);
    
    fetch('/api/v1/deals', {
      method: 'POST',
      headers: getAuthHeaders(newDeal.tenantId),
      body: JSON.stringify({
        id: newDeal.id,
        organizationId: newDeal.tenantId,
        accountId: newDeal.customerId,
        customerName: newDeal.customerName,
        value: newDeal.value,
        stage: 'Discovery',
        probability: newDeal.probability,
        expectedCloseDate: newDeal.expectedCloseDate
      })
    }).catch(err => console.warn('[CRMStorage] Background createDeal sync error:', err));
    
    this.notifyListeners({ type: 'DEAL_CREATED', data: newDeal });
    return newDeal;
  }

  createDealFromOpportunity(opportunityId: string, currentUser: User): Deal | undefined {`;

if (!content.includes('createDeal(dealData: Partial<Deal>): Deal {')) {
  content = content.replace('  createDealFromOpportunity(opportunityId: string, currentUser: User): Deal | undefined {', newMethod);
  fs.writeFileSync(file, content);
  console.log('Added createDeal to crmStorage');
}
