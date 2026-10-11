const fs = require('fs');
const file = 'backend/src/customer/customerRoutes.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /customerRouter\.get\('\/accounts', \(req: Request, res: Response\) => \{[\s\S]*?res\.status\(500\)\.json\(\{ success: false, message: error\.message \}\);\s*\}\s*\}\);/g;

const replacement = `customerRouter.get('/accounts', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const tenantId = user.tenantId;
    
    // If user is a customer, only return their assigned account
    if ((user.role === 'Customer / Client' || user.role === 'Customer Account') && user.customerId) {
      const result = await import('../db/client.js').then(m => m.pool.query('SELECT * FROM customers WHERE id = $1 AND (organization_id = $2 OR tenant_id = $2)', [user.customerId, tenantId]));
      return res.json({ success: true, count: result.rows.length, accounts: result.rows });
    }

    let query = 'SELECT * FROM customers WHERE (organization_id = $1 OR tenant_id = $1)';
    const values = [tenantId];
    let i = 2;

    if (user.role === 'Sales Executive' && req.query.myOnly === 'true') {
      query += \` AND owner_id = $\${i++}\`;
      values.push(user.id);
    }
    
    if (req.query.tier) {
      query += \` AND tier = $\${i++}\`;
      values.push(req.query.tier);
    }
    
    if (req.query.status) {
      query += \` AND status = $\${i++}\`;
      values.push(req.query.status);
    }
    
    if (req.query.search) {
      query += \` AND (name ILIKE $\${i} OR industry ILIKE $\${i} OR id ILIKE $\${i})\`;
      values.push(\`%\${req.query.search}%\`);
      i++;
    }

    query += ' ORDER BY created_at DESC';

    const { pool } = await import('../db/client.js');
    const result = await pool.query(query, values);

    res.json({ success: true, count: result.rows.length, accounts: result.rows });
  } catch (error: any) {
    console.error('Customer fetch error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Replaced');
