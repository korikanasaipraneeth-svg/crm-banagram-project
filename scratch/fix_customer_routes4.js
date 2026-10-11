const fs = require('fs');
let file = 'backend/src/customer/customerRoutes.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /const handlePayInvoice = \(req: Request, res: Response\) => \{[\s\S]*?\};/m;

const replacement = `const handlePayInvoice = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const invId = getParam(req, 'invoiceId');
    const accountId = req.params.id ? getParam(req, 'id') : '';
    const allInvoices = await CustomerService.getInvoices(accountId, user.tenantId);
    let existingInv = allInvoices.find(i => i.id === invId);
    if (!existingInv) {
      const allEmpty = await CustomerService.getInvoices('', user.tenantId);
      existingInv = allEmpty.find(i => i.id === invId);
    }
    const amount = Number(req.body.amount) || (existingInv ? existingInv.balanceDue : 0);
    const paymentMethod = req.body.paymentMethod || req.body.method || 'Wire Transfer';
    const payment = CustomerService.payInvoice(invId, amount, paymentMethod, user);
    if (!payment) return res.status(404).json({ success: false, message: 'Invoice not found' });
    const updatedInvs = await CustomerService.getInvoices(accountId, user.tenantId);
    const updatedInv = updatedInvs.find(i => i.id === invId);
    res.json({ success: true, payment, invoice: updatedInv });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed handlePayInvoice');
