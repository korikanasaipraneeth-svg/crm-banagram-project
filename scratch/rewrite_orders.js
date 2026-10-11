const fs = require('fs');
const file = 'backend/src/index.ts';
let content = fs.readFileSync(file, 'utf8');

const regexOrdersGet = /app\.get\(\['\/api\/v1\/orders', '\/api\/orders'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.json\(\{ success: true, count: orders\.length, data: orders \}\);\s*\}\);/g;

const replacementOrdersGet = `app.get(['/api/v1/orders', '/api/orders'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = getAuthorizedTenantId(user, req);
  try {
    const result = await pool.query('SELECT * FROM orders WHERE organization_id = $1 OR tenant_id = $1 ORDER BY created_at DESC', [orgId]);
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

const regexOrdersPost = /app\.post\(\['\/api\/v1\/orders', '\/api\/orders'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.status\(201\)\.json\(\{ success: true, data: created \}\);\s*\}\);/g;

const replacementOrdersPost = `app.post(['/api/v1/orders', '/api/orders'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = user.role === UserRole.PLATFORM_ADMIN ? (req.body.organizationId || user.tenantId) : user.tenantId;
  try {
    const id = \`ord-\${Date.now()}\`;
    const customerId = req.body.customerId || req.body.customer_id;
    const totalAmount = req.body.totalAmount || req.body.total_amount || 0;
    const status = req.body.status || 'Pending';
    const result = await pool.query(
      \`INSERT INTO orders (id, tenant_id, organization_id, customer_id, total_amount, status, owner_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *\`,
      [id, orgId, orgId, customerId, totalAmount, status, user.id]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

const regexInvoicesGet = /app\.get\(\['\/api\/v1\/invoices', '\/api\/invoices'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.json\(\{ success: true, count: invoices\.length, data: invoices \}\);\s*\}\);/g;

const replacementInvoicesGet = `app.get(['/api/v1/invoices', '/api/invoices'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = getAuthorizedTenantId(user, req);
  try {
    const result = await pool.query('SELECT * FROM invoices WHERE organization_id = $1 OR tenant_id = $1 ORDER BY created_at DESC', [orgId]);
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

const regexInvoicesPost = /app\.post\(\['\/api\/v1\/invoices', '\/api\/invoices'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.status\(201\)\.json\(\{ success: true, data: created \}\);\s*\}\);/g;

const replacementInvoicesPost = `app.post(['/api/v1/invoices', '/api/invoices'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = user.role === UserRole.PLATFORM_ADMIN ? (req.body.organizationId || user.tenantId) : user.tenantId;
  try {
    const id = \`inv-\${Date.now()}\`;
    const orderId = req.body.orderId || req.body.order_id;
    const customerId = req.body.customerId || req.body.customer_id;
    const amount = req.body.amount || 0;
    const status = req.body.status || 'Unpaid';
    const dueDate = req.body.dueDate || new Date(Date.now() + 30*24*60*60*1000).toISOString();
    const result = await pool.query(
      \`INSERT INTO invoices (id, tenant_id, organization_id, order_id, customer_id, amount, status, due_date, owner_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *\`,
      [id, orgId, orgId, orderId, customerId, amount, status, dueDate, user.id]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

content = content.replace(regexOrdersGet, replacementOrdersGet);
content = content.replace(regexOrdersPost, replacementOrdersPost);
content = content.replace(regexInvoicesGet, replacementInvoicesGet);
content = content.replace(regexInvoicesPost, replacementInvoicesPost);

fs.writeFileSync(file, content);
console.log('Replaced orders and invoices.');
