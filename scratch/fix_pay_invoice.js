const fs = require('fs');
let file = 'backend/src/customer/customerService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /public static payInvoice\(invoiceId: string, amount: number, paymentMethod: CustomerPayment\['paymentMethod'\], actor: any\): CustomerPayment \| null \{[\s\S]*?return newPayment;\n  \}/m;
const replacement = `public static async payInvoice(invoiceId: string, amount: number, paymentMethod: CustomerPayment['paymentMethod'], actor: any) {
    const res = await pool.query('SELECT * FROM invoices WHERE id = $1', [invoiceId]);
    if (res.rows.length === 0) return null;
    const inv = res.rows[0];
    
    await pool.query(
      'UPDATE invoices SET status = $1, updated_at = NOW() WHERE id = $2',
      ['Paid', invoiceId]
    );

    const payment = {
      id: \`pay-\${Date.now()}\`,
      invoiceId,
      amount,
      status: 'Completed',
      paymentMethod
    };
    return payment;
  }`;

content = content.replace(regex, replacement);

fs.writeFileSync(file, content);
console.log('Fixed payInvoice in customerService');

let routesFile = 'backend/src/customer/customerRoutes.ts';
let routesContent = fs.readFileSync(routesFile, 'utf8');
routesContent = routesContent.replace(/const payment = CustomerService\.payInvoice\(/g, 'const payment = await CustomerService.payInvoice(');
fs.writeFileSync(routesFile, routesContent);
console.log('Fixed await payInvoice in customerRoutes');
