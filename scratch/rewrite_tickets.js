const fs = require('fs');
const file = 'backend/src/index.ts';
let content = fs.readFileSync(file, 'utf8');

const regexTicketsGet = /app\.get\(\['\/api\/v1\/tickets', '\/api\/tickets'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.json\(\{ success: true, count: tickets\.length, data: tickets \}\);\s*\}\);/g;

const replacementTicketsGet = `app.get(['/api/v1/tickets', '/api/tickets'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = getAuthorizedTenantId(user, req);
  try {
    const result = await pool.query('SELECT * FROM tickets WHERE organization_id = $1 OR tenant_id = $1 ORDER BY created_at DESC', [orgId]);
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

const regexTicketsPost = /app\.post\(\['\/api\/v1\/tickets', '\/api\/tickets'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.status\(201\)\.json\(\{ success: true, data: created \}\);\s*\}\);/g;

const replacementTicketsPost = `app.post(['/api/v1/tickets', '/api/tickets'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = user.role === UserRole.PLATFORM_ADMIN ? (req.body.organizationId || user.tenantId) : user.tenantId;
  try {
    const id = \`tkt-\${Date.now()}\`;
    const customerId = req.body.customerId || req.body.customer_id;
    const subject = req.body.subject || 'New Ticket';
    const description = req.body.description || '';
    const priority = req.body.priority || 'Medium';
    const status = req.body.status || 'Open';
    const result = await pool.query(
      \`INSERT INTO tickets (id, tenant_id, organization_id, customer_id, subject, description, priority, status, assigned_to_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *\`,
      [id, orgId, orgId, customerId, subject, description, priority, status, user.id]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

const regexActivitiesGet = /app\.get\(\['\/api\/v1\/activities', '\/api\/activities'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.json\(\{ success: true, count: activities\.length, data: activities \}\);\s*\}\);/g;

const replacementActivitiesGet = `app.get(['/api/v1/activities', '/api/activities'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = user.tenantId || (req.headers['x-tenant-id'] as string);
  try {
    const result = await pool.query('SELECT * FROM activities WHERE organization_id = $1 ORDER BY created_at DESC', [orgId]);
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

const regexActivitiesPost = /app\.post\(\['\/api\/v1\/activities', '\/api\/activities'\], \(req: Request, res: Response\) => \{[\s\S]*?res\.status\(201\)\.json\(\{ success: true, data: created \}\);\s*\}\);/g;

const replacementActivitiesPost = `app.post(['/api/v1/activities', '/api/activities'], async (req: Request, res: Response) => {
  const user = requireAuthContext(req, res);
  if (!user) return;
  const orgId = user.tenantId || (req.headers['x-tenant-id'] as string);
  try {
    const id = \`act-\${Date.now()}\`;
    const title = req.body.title || 'Activity';
    const type = req.body.type || 'SYSTEM';
    const description = req.body.description || '';
    const entityId = req.body.relatedEntityId || req.body.entity_id;
    const entityType = req.body.relatedEntityType || req.body.entity_type;
    const result = await pool.query(
      \`INSERT INTO activities (id, organization_id, title, type, description, entity_id, entity_type, user_id, user_name) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *\`,
      [id, orgId, title, type, description, entityId, entityType, user.id, user.name]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});`;

content = content.replace(regexTicketsGet, replacementTicketsGet);
content = content.replace(regexTicketsPost, replacementTicketsPost);
content = content.replace(regexActivitiesGet, replacementActivitiesGet);
content = content.replace(regexActivitiesPost, replacementActivitiesPost);

fs.writeFileSync(file, content);
console.log('Replaced tickets and activities.');
