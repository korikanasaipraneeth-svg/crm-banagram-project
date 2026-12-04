import { Router, Request, Response } from 'express';
import { pool } from '../db/client.js';
import {
  authenticateToken,
  requireTenantIsolation,
  extractSecurityContext,
  UserRole
} from '../security/authorizationPolicy.js';
import { sanitizeString } from '../security/validation.js';

export const searchRouter = Router();

// Require JWT authentication and Tenant Isolation
searchRouter.use(authenticateToken);
searchRouter.use(requireTenantIsolation);

function isCustomerRole(role?: string): boolean {
  if (!role) return false;
  return role === 'Customer' ||
         role === 'Customer / Client' ||
         role === 'Customer Account' ||
         role === UserRole.CUSTOMER;
}

export interface SearchResultItem {
  id: string;
  type: 'LEAD' | 'CUSTOMER' | 'DEAL' | 'TICKET' | 'TASK' | 'EMPLOYEE';
  typeLabel: string;
  title: string;
  subtitle: string;
  details: string;
  status?: string;
  badge?: string;
  badgeVariant?: string;
  targetUrl: string;
  entityId: string;
  createdAt?: string;
}

searchRouter.get('/', async (req: Request, res: Response) => {
  const user = (req as any).user || extractSecurityContext(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Authentication required.' });
  }

  const queryRaw = typeof req.query.q === 'string' ? req.query.q : (typeof req.query.search === 'string' ? req.query.search : '');
  const q = sanitizeString(queryRaw).trim();
  if (!q) {
    return res.json({
      success: true,
      query: '',
      totalCount: 0,
      counts: {
        ALL: 0,
        LEAD: 0,
        CUSTOMER: 0,
        DEAL: 0,
        TICKET: 0,
        TASK: 0,
        EMPLOYEE: 0,
      },
      results: [],
    });
  }

  const category = (typeof req.query.category === 'string' ? req.query.category.toUpperCase() : 'ALL');
  
  const parsedLimit = parseInt(req.query.limit as string, 10);
  const limit = (!isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 50) ? parsedLimit : 20;

  const tenantId = user.role === UserRole.PLATFORM_ADMIN
    ? ((req.headers['x-tenant-id'] as string) || (req.query.tenantId as string) || user.tenantId || 'tenant-acme')
    : (user.tenantId || 'tenant-acme');

  const effectiveRole = user.role || '';
  const isCustomer = isCustomerRole(effectiveRole);
  const customerId = user.customerId;

  // Determine dynamic target URLs per role (strictly matching existing registered routes)
  const leadRoute =
    effectiveRole === 'Sales Executive' || effectiveRole === 'Business Development Executive' || effectiveRole === 'BDE' ? '/app/executive/leads' :
    effectiveRole === 'Sales Manager' ? '/app/sales/leads' :
    effectiveRole === 'Team Lead' ? '/app/team/leads' :
    effectiveRole === 'Department Head' || effectiveRole === 'Department Manager' ? '/app/department/leads-sales' :
    effectiveRole === 'Regional Manager' ? '/app/regional/sales-customers' :
    effectiveRole === 'Organization Admin' ? '/app/org/leads-sales' : '/app/leads';

  const dealRoute =
    effectiveRole === 'Sales Executive' || effectiveRole === 'Business Development Executive' || effectiveRole === 'BDE' ? '/app/executive/deals' :
    effectiveRole === 'Sales Manager' ? '/app/sales/deals' :
    effectiveRole === 'Team Lead' ? '/app/team/leads' :
    effectiveRole === 'Department Head' || effectiveRole === 'Department Manager' ? '/app/department/leads-sales' :
    effectiveRole === 'Regional Manager' ? '/app/regional/sales-customers' :
    effectiveRole === 'Organization Admin' ? '/app/org/leads-sales' : '/app/pipeline';

  const ticketRoute =
    isCustomer ? '/app/dashboard?tab=tickets' :
    effectiveRole === 'Team Lead' ? '/app/team/tickets' :
    effectiveRole === 'Sales Executive' || effectiveRole === 'Business Development Executive' || effectiveRole === 'BDE' ? '/app/executive/tickets' :
    effectiveRole === 'Sales Manager' ? '/app/sales/escalations' :
    effectiveRole === 'Department Head' || effectiveRole === 'Department Manager' ? '/app/department/support' :
    effectiveRole === 'Regional Manager' ? '/app/regional/tickets-support' :
    effectiveRole === 'Platform Admin' ? '/app/platform/tickets' :
    effectiveRole === 'Organization Admin' ? '/app/org/support' : '/app/support';

  const taskRoute =
    isCustomer ? '/app/dashboard?tab=activities' :
    effectiveRole === 'Sales Executive' || effectiveRole === 'Business Development Executive' || effectiveRole === 'BDE' ? '/app/executive/tasks' :
    effectiveRole === 'Team Lead' ? '/app/team/tasks' :
    effectiveRole === 'Sales Manager' ? '/app/sales/followups' :
    effectiveRole === 'Department Head' || effectiveRole === 'Department Manager' ? '/app/department/tasks' :
    effectiveRole === 'Regional Manager' ? '/app/regional/operations' :
    effectiveRole === 'Organization Admin' ? '/app/org/tasks-workflows' : '/app/projects';

  const userRoute =
    effectiveRole === 'Department Manager' || effectiveRole === 'Department Head' ? '/app/department/employees' :
    effectiveRole === 'Regional Manager' ? '/app/regional/workforce' :
    effectiveRole === 'Sales Manager' ? '/app/sales/teams' :
    effectiveRole === 'Team Lead' ? '/app/team/work-assignment' :
    effectiveRole === 'Platform Admin' ? '/app/organizations' :
    '/app/org/workforce';

  const searchPattern = `%${q}%`;

  try {
    const queryTasks: Promise<SearchResultItem[]>[] = [];

    // 1. LEADS (Internal staff only)
    if (!isCustomer && (category === 'ALL' || category === 'LEAD' || category === 'LEADS')) {
      const leadSql = q
        ? `SELECT id, company, name, contact_person, email, phone, status, score, created_at 
           FROM leads 
           WHERE (organization_id = $1 OR tenant_id = $1)
             AND (id ILIKE $2 OR company ILIKE $2 OR name ILIKE $2 OR contact_person ILIKE $2 OR email ILIKE $2 OR phone ILIKE $2 OR status ILIKE $2)
           ORDER BY created_at DESC 
           LIMIT $3`
        : `SELECT id, company, name, contact_person, email, phone, status, score, created_at 
           FROM leads 
           WHERE (organization_id = $1 OR tenant_id = $1)
           ORDER BY created_at DESC 
           LIMIT $2`;

      const leadParams = q ? [tenantId, searchPattern, limit] : [tenantId, Math.min(limit, 5)];
      queryTasks.push(
        pool.query(leadSql, leadParams).then((leadRes) =>
          leadRes.rows.map((row) => {
            const contact = row.contact_person || row.name || '';
            const title = row.company || contact || 'Lead Record';
            const subtitle = contact && row.company ? `${contact} • ${row.company}` : contact || row.email || 'Lead Contact';
            const details = `Email: ${row.email || 'N/A'} • AI Score: ${row.score || 0}/100 • Status: ${row.status || 'New'}`;
            return {
              id: `lead-${row.id}`,
              type: 'LEAD' as const,
              typeLabel: 'Lead',
              title,
              subtitle,
              details,
              status: row.status || 'New',
              badge: row.status || 'New',
              badgeVariant: 'blue',
              targetUrl: `${leadRoute}?id=${row.id}`,
              entityId: row.id,
              createdAt: row.created_at,
            };
          })
        )
      );
    }

    // 2. CUSTOMERS (Scoped to customerId if Customer role)
    if (category === 'ALL' || category === 'CUSTOMER' || category === 'CUSTOMERS') {
      let custSql: string;
      let custParams: any[];

      if (isCustomer) {
        if (customerId) {
          custSql = q
            ? `SELECT id, name, company, email, phone, status, industry, arr, health_score, created_at 
               FROM customers 
               WHERE (organization_id = $1 OR tenant_id = $1) AND id = $2 
                 AND (name ILIKE $3 OR company ILIKE $3 OR email ILIKE $3)
               LIMIT 1`
            : `SELECT id, name, company, email, phone, status, industry, arr, health_score, created_at 
               FROM customers 
               WHERE (organization_id = $1 OR tenant_id = $1) AND id = $2 
               LIMIT 1`;
          custParams = q ? [tenantId, customerId, searchPattern] : [tenantId, customerId];
        } else {
          custSql = '';
          custParams = [];
        }
      } else {
        custSql = q
          ? `SELECT id, name, company, email, phone, status, industry, arr, health_score, created_at 
             FROM customers 
             WHERE (organization_id = $1 OR tenant_id = $1)
               AND (id ILIKE $2 OR name ILIKE $2 OR company ILIKE $2 OR email ILIKE $2 OR phone ILIKE $2 OR industry ILIKE $2 OR status ILIKE $2)
             ORDER BY created_at DESC 
             LIMIT $3`
          : `SELECT id, name, company, email, phone, status, industry, arr, health_score, created_at 
             FROM customers 
             WHERE (organization_id = $1 OR tenant_id = $1)
             ORDER BY created_at DESC 
             LIMIT $2`;
        custParams = q ? [tenantId, searchPattern, limit] : [tenantId, Math.min(limit, 5)];
      }

      if (custSql) {
        queryTasks.push(
          pool.query(custSql, custParams).then((custRes) =>
            custRes.rows.map((row) => {
              const title = row.name || row.company || 'Customer Account';
              const subtitle = `${row.company || row.name}${row.industry ? ` • ${row.industry}` : ''}`;
              const arrNum = Number(row.arr || 0);
              const details = `ARR: $${arrNum.toLocaleString()} • Health: ${row.health_score || 90}% • Status: ${row.status || 'Active'}`;
              return {
                id: `cust-${row.id}`,
                type: 'CUSTOMER' as const,
                typeLabel: 'Customer',
                title,
                subtitle,
                details,
                status: row.status || 'Active',
                badge: row.status || 'Active',
                badgeVariant: 'emerald',
                targetUrl: `/app/customers/${row.id}`,
                entityId: row.id,
                createdAt: row.created_at,
              };
            })
          )
        );
      }
    }

    // 3. DEALS (Internal staff only)
    if (!isCustomer && (category === 'ALL' || category === 'DEAL' || category === 'DEALS')) {
      const dealSql = q
        ? `SELECT id, deal_number, title, customer_name, value, stage, status, risk_score, win_probability, created_at 
           FROM deals 
           WHERE (organization_id = $1 OR tenant_id = $1)
             AND (id ILIKE $2 OR title ILIKE $2 OR customer_name ILIKE $2 OR deal_number ILIKE $2 OR stage ILIKE $2)
           ORDER BY created_at DESC 
           LIMIT $3`
        : `SELECT id, deal_number, title, customer_name, value, stage, status, risk_score, win_probability, created_at 
           FROM deals 
           WHERE (organization_id = $1 OR tenant_id = $1)
           ORDER BY created_at DESC 
           LIMIT $2`;

      const dealParams = q ? [tenantId, searchPattern, limit] : [tenantId, Math.min(limit, 5)];
      queryTasks.push(
        pool.query(dealSql, dealParams).then((dealRes) =>
          dealRes.rows.map((row) => {
            const dealVal = Number(row.value || 0);
            const title = row.title || 'Enterprise Deal';
            const subtitle = `Account: ${row.customer_name || 'Client'} • Stage: ${row.stage || 'Discovery'}`;
            const details = `Value: $${dealVal.toLocaleString()} • Win Probability: ${row.win_probability || 70}% • Risk: ${row.risk_score || 15}/100`;
            return {
              id: `deal-${row.id}`,
              type: 'DEAL' as const,
              typeLabel: 'Deal',
              title,
              subtitle,
              details,
              status: row.stage || row.status || 'Active',
              badge: `$${dealVal.toLocaleString()}`,
              badgeVariant: 'amber',
              targetUrl: `${dealRoute}?id=${row.id}`,
              entityId: row.id,
              createdAt: row.created_at,
            };
          })
        )
      );
    }

    // 4. TICKETS (Scoped if customer)
    if (category === 'ALL' || category === 'TICKET' || category === 'TICKETS') {
      let tktSql: string;
      let tktParams: any[];

      if (isCustomer) {
        if (customerId) {
          tktSql = q
            ? `SELECT id, subject, description, status, priority, customer_id, created_at 
               FROM tickets 
               WHERE (organization_id = $1 OR tenant_id = $1) AND customer_id = $2
                 AND (subject ILIKE $3 OR description ILIKE $3 OR id ILIKE $3)
               ORDER BY created_at DESC 
               LIMIT $4`
            : `SELECT id, subject, description, status, priority, customer_id, created_at 
               FROM tickets 
               WHERE (organization_id = $1 OR tenant_id = $1) AND customer_id = $2
               ORDER BY created_at DESC 
               LIMIT $3`;
          tktParams = q ? [tenantId, customerId, searchPattern, limit] : [tenantId, customerId, Math.min(limit, 5)];
        } else {
          tktSql = '';
          tktParams = [];
        }
      } else {
        tktSql = q
          ? `SELECT id, subject, description, status, priority, customer_id, assigned_to, created_at 
             FROM tickets 
             WHERE (organization_id = $1 OR tenant_id = $1)
               AND (subject ILIKE $2 OR description ILIKE $2 OR id ILIKE $2 OR status ILIKE $2 OR priority ILIKE $2)
             ORDER BY created_at DESC 
             LIMIT $3`
          : `SELECT id, subject, description, status, priority, customer_id, assigned_to, created_at 
             FROM tickets 
             WHERE (organization_id = $1 OR tenant_id = $1)
             ORDER BY created_at DESC 
             LIMIT $2`;
        tktParams = q ? [tenantId, searchPattern, limit] : [tenantId, Math.min(limit, 5)];
      }

      if (tktSql) {
        queryTasks.push(
          pool.query(tktSql, tktParams).then((tktRes) =>
            tktRes.rows.map((row) => {
              const title = `${row.id}: ${row.subject}`;
              const subtitle = `Priority: ${row.priority || 'Medium'} • Status: ${row.status || 'Open'}`;
              const details = `${row.description ? row.description.slice(0, 80) : 'Support ticket case'}...`;
              return {
                id: `tkt-${row.id}`,
                type: 'TICKET' as const,
                typeLabel: 'Ticket',
                title,
                subtitle,
                details,
                status: row.status || 'Open',
                badge: row.priority || 'Medium',
                badgeVariant: 'rose',
                targetUrl: `${ticketRoute}?id=${row.id}`,
                entityId: row.id,
                createdAt: row.created_at,
              };
            })
          )
        );
      }
    }

    // 5. TASKS (Internal staff only)
    if (!isCustomer && (category === 'ALL' || category === 'TASK' || category === 'TASKS')) {
      const taskSql = q
        ? `SELECT id, title, description, priority, status, assignee_name, due_date, related_entity, created_at 
           FROM tasks 
           WHERE (organization_id = $1 OR tenant_id = $1)
             AND (id ILIKE $2 OR title ILIKE $2 OR description ILIKE $2 OR assignee_name ILIKE $2 OR related_entity ILIKE $2 OR priority ILIKE $2 OR status ILIKE $2)
           ORDER BY created_at DESC 
           LIMIT $3`
        : `SELECT id, title, description, priority, status, assignee_name, due_date, related_entity, created_at 
           FROM tasks 
           WHERE (organization_id = $1 OR tenant_id = $1)
           ORDER BY created_at DESC 
           LIMIT $2`;

      const taskParams = q ? [tenantId, searchPattern, limit] : [tenantId, Math.min(limit, 5)];
      queryTasks.push(
        pool.query(taskSql, taskParams).then((taskRes) =>
          taskRes.rows.map((row) => {
            const title = row.title || 'CRM Operational Task';
            const subtitle = `Assignee: ${row.assignee_name || 'Unassigned'}${row.due_date ? ` • Due: ${new Date(row.due_date).toLocaleDateString()}` : ''}`;
            const details = `Priority: ${row.priority || 'Normal'} • Status: ${row.status || 'Pending'} • Entity: ${row.related_entity || 'General'}`;
            return {
              id: `tsk-${row.id}`,
              type: 'TASK' as const,
              typeLabel: 'Task',
              title,
              subtitle,
              details,
              status: row.status || 'Pending',
              badge: row.priority || 'Normal',
              badgeVariant: 'purple',
              targetUrl: `${taskRoute}?id=${row.id}`,
              entityId: row.id,
              createdAt: row.created_at,
            };
          })
        )
      );
    }

    // 6. USERS / WORKFORCE (Internal staff only)
    if (!isCustomer && (category === 'ALL' || category === 'EMPLOYEE' || category === 'USERS' || category === 'EMPLOYEES')) {
      const userSql = q
        ? `SELECT id, name, email, role, department, region, status, created_at 
           FROM users 
           WHERE (organization_id = $1 OR tenant_id = $1)
             AND (id ILIKE $2 OR name ILIKE $2 OR email ILIKE $2 OR role ILIKE $2 OR department ILIKE $2 OR region ILIKE $2)
           ORDER BY name ASC 
           LIMIT $3`
        : `SELECT id, name, email, role, department, region, status, created_at 
           FROM users 
           WHERE (organization_id = $1 OR tenant_id = $1)
           ORDER BY name ASC 
           LIMIT $2`;

      const userParams = q ? [tenantId, searchPattern, limit] : [tenantId, Math.min(limit, 5)];
      queryTasks.push(
        pool.query(userSql, userParams).then((userRes) =>
          userRes.rows.map((row) => ({
            id: `usr-${row.id}`,
            type: 'EMPLOYEE' as const,
            typeLabel: 'Employee',
            title: row.name,
            subtitle: `${row.role} • ${row.department || 'Enterprise CRM'}`,
            details: `Email: ${row.email} • Status: ${row.status || 'Active'}`,
            status: row.status || 'Active',
            badge: row.role,
            badgeVariant: 'cyan',
            targetUrl: `${userRoute}?id=${row.id}`,
            entityId: row.id,
            createdAt: row.created_at,
          }))
        )
      );
    }

    const groupedResults = await Promise.all(queryTasks);
    const results: SearchResultItem[] = groupedResults.flat();

    // Deduplicate records by unique stable entity id
    const uniqueMap = new Map<string, SearchResultItem>();
    for (const item of results) {
      if (!uniqueMap.has(item.id)) {
        uniqueMap.set(item.id, item);
      }
    }
    const deduplicatedResults = Array.from(uniqueMap.values());

    // Compute category counts
    const counts: Record<string, number> = {
      ALL: deduplicatedResults.length,
      LEAD: deduplicatedResults.filter(r => r.type === 'LEAD').length,
      CUSTOMER: deduplicatedResults.filter(r => r.type === 'CUSTOMER').length,
      DEAL: deduplicatedResults.filter(r => r.type === 'DEAL').length,
      TICKET: deduplicatedResults.filter(r => r.type === 'TICKET').length,
      TASK: deduplicatedResults.filter(r => r.type === 'TASK').length,
      EMPLOYEE: deduplicatedResults.filter(r => r.type === 'EMPLOYEE').length,
    };

    return res.json({
      success: true,
      query: q,
      totalCount: deduplicatedResults.length,
      counts,
      results: deduplicatedResults,
    });
  } catch (err: any) {
    console.error('[Search API Error]', err);
    return res.status(500).json({
      success: false,
      error: 'Search operation failed. Please try again.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});
