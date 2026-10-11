const fs = require('fs');
const file = 'src/services/crmStorage.ts';
let content = fs.readFileSync(file, 'utf8');

const newMethod = `
  createOrder(orderData: Partial<Order>): Order {
    const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    const newOrder: Order = {
      id: \`ord-\${Date.now()}\`,
      tenantId: orderData.tenantId || 'tenant-acme',
      orderNumber: \`ORD-2026-\${Math.floor(100 + Math.random() * 900)}\`,
      customerId: orderData.customerId || '',
      customerName: orderData.customerName || '',
      productName: orderData.productName || 'Unknown Product',
      quantity: orderData.quantity || 1,
      finalAmount: orderData.finalAmount || 0,
      orderStatus: 'CONFIRMED',
      paymentStatus: 'PENDING',
      createdAt: new Date().toISOString(),
      ...orderData
    };
    all.unshift(newOrder);
    this.setItem(STORAGE_KEYS.ORDERS, all);
    this.createInvoiceFromOrder(newOrder);
    
    // Call backend
    fetch('/api/v1/orders', {
      method: 'POST',
      headers: getAuthHeaders(newOrder.tenantId),
      body: JSON.stringify({
        id: newOrder.id,
        organizationId: newOrder.tenantId,
        orderNumber: newOrder.orderNumber,
        accountId: newOrder.customerId,
        customerName: newOrder.customerName,
        totalAmount: newOrder.finalAmount,
        status: newOrder.orderStatus,
        paymentStatus: newOrder.paymentStatus
      })
    }).catch(err => console.warn('[CRMStorage] Background createOrder sync error:', err));
    
    this.notifyListeners({ type: 'ORDER_CREATED', data: newOrder });
    return newOrder;
  }

  createOrderFromDeal(deal: Deal): Order {`;

if (!content.includes('createOrder(orderData: Partial<Order>): Order {')) {
  content = content.replace('  createOrderFromDeal(deal: Deal): Order {', newMethod);
  fs.writeFileSync(file, content);
  console.log('Added createOrder to crmStorage');
}
