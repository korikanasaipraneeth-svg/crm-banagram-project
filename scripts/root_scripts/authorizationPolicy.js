/**
 * ARSP CRM — ENTERPRISE AUTHORIZATION & POLICY ENGINE
 * Production-Grade Security Architecture: RBAC + ABAC + Multi-Tenant Isolation + Field Security
 */
import { verifyToken } from '../auth/crypto.js';
export var UserRole;
(function (UserRole) {
    UserRole["PLATFORM_ADMIN"] = "Platform Admin";
    UserRole["ORG_ADMIN"] = "Organization Admin";
    UserRole["REGIONAL_MANAGER"] = "Regional Manager";
    UserRole["DEPARTMENT_HEAD"] = "Department Head";
    UserRole["SALES_MANAGER"] = "Sales Manager";
    UserRole["TEAM_LEAD"] = "Team Lead";
    UserRole["SALES_EXECUTIVE"] = "Sales Executive";
    UserRole["BDE"] = "Business Development Executive";
    UserRole["CUSTOMER"] = "Customer";
})(UserRole || (UserRole = {}));
// Internal Role Precedence Hierarchy
export const ROLE_HIERARCHY = {
    [UserRole.PLATFORM_ADMIN]: 9,
    [UserRole.ORG_ADMIN]: 8,
    [UserRole.REGIONAL_MANAGER]: 7,
    [UserRole.DEPARTMENT_HEAD]: 6,
    [UserRole.SALES_MANAGER]: 5,
    [UserRole.TEAM_LEAD]: 4,
    [UserRole.SALES_EXECUTIVE]: 3,
    [UserRole.BDE]: 2,
    'BDE': 2, // Alias support
    [UserRole.CUSTOMER]: 1,
};
// Granular Security Permissions Matrix
export const PERMISSIONS = {
    LEADS_READ: 'leads.read',
    LEADS_CREATE: 'leads.create',
    LEADS_UPDATE: 'leads.update',
    LEADS_DELETE: 'leads.delete',
    LEADS_ASSIGN: 'leads.assign',
    LEADS_EXPORT: 'leads.export',
    CONTACTS_READ: 'contacts.read',
    CONTACTS_CREATE: 'contacts.create',
    CONTACTS_UPDATE: 'contacts.update',
    CONTACTS_DELETE: 'contacts.delete',
    ACCOUNTS_READ: 'accounts.read',
    ACCOUNTS_CREATE: 'accounts.create',
    ACCOUNTS_UPDATE: 'accounts.update',
    ACCOUNTS_DELETE: 'accounts.delete',
    OPPORTUNITIES_READ: 'opportunities.read',
    OPPORTUNITIES_CREATE: 'opportunities.create',
    OPPORTUNITIES_UPDATE: 'opportunities.update',
    OPPORTUNITIES_DELETE: 'opportunities.delete',
    DEALS_READ: 'deals.read',
    DEALS_CREATE: 'deals.create',
    DEALS_UPDATE: 'deals.update',
    DEALS_DELETE: 'deals.delete',
    DISCOUNTS_REQUEST: 'discounts.request',
    DISCOUNTS_APPROVE: 'discounts.approve',
    CUSTOMERS_READ: 'customers.read',
    CUSTOMERS_UPDATE: 'customers.update',
    DOCUMENTS_READ: 'documents.read',
    DOCUMENTS_UPLOAD: 'documents.upload',
    DOCUMENTS_DELETE: 'documents.delete',
    DOCUMENTS_EXPORT: 'documents.export',
    REPORTS_READ: 'reports.read',
    REPORTS_CREATE: 'reports.create',
    REPORTS_EXPORT: 'reports.export',
    USERS_READ: 'users.read',
    USERS_CREATE: 'users.create',
    USERS_UPDATE: 'users.update',
    USERS_DISABLE: 'users.disable',
    ROLES_READ: 'roles.read',
    ROLES_CREATE: 'roles.create',
    ROLES_UPDATE: 'roles.update',
    ROLES_DELETE: 'roles.delete',
    PERMISSIONS_READ: 'permissions.read',
    PERMISSIONS_ASSIGN: 'permissions.assign',
    SECURITY_READ: 'security.read',
    SECURITY_CONFIGURE: 'security.configure',
    AUDIT_READ: 'audit.read',
    AI_QUERY: 'ai.query',
    AI_AGENT_EXECUTE: 'ai.agent.execute',
    AI_AGENT_APPROVE: 'ai.agent.approve',
    RAG_READ: 'rag.read',
    RAG_UPLOAD: 'rag.upload',
    RAG_DELETE: 'rag.delete',
    RAG_MANAGE: 'rag.manage',
    EXPORTS_CREATE: 'exports.create',
    EXPORTS_DOWNLOAD: 'exports.download',
    PII_SSN_READ: 'pii.ssn.read',
    PII_TAXID_READ: 'pii.taxid.read',
};
// Default Role to Permissions Mapping
export const ROLE_PERMISSIONS = {
    [UserRole.PLATFORM_ADMIN]: Object.values(PERMISSIONS),
    [UserRole.ORG_ADMIN]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_DELETE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE, PERMISSIONS.CONTACTS_UPDATE, PERMISSIONS.CONTACTS_DELETE,
        PERMISSIONS.ACCOUNTS_READ, PERMISSIONS.ACCOUNTS_CREATE, PERMISSIONS.ACCOUNTS_UPDATE, PERMISSIONS.ACCOUNTS_DELETE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.OPPORTUNITIES_UPDATE, PERMISSIONS.OPPORTUNITIES_DELETE,
        PERMISSIONS.DEALS_READ, PERMISSIONS.DEALS_CREATE, PERMISSIONS.DEALS_UPDATE, PERMISSIONS.DEALS_DELETE,
        PERMISSIONS.DISCOUNTS_REQUEST, PERMISSIONS.DISCOUNTS_APPROVE,
        PERMISSIONS.CUSTOMERS_READ, PERMISSIONS.CUSTOMERS_UPDATE,
        PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_UPLOAD, PERMISSIONS.DOCUMENTS_DELETE, PERMISSIONS.DOCUMENTS_EXPORT,
        PERMISSIONS.REPORTS_READ, PERMISSIONS.REPORTS_CREATE, PERMISSIONS.REPORTS_EXPORT,
        PERMISSIONS.USERS_READ, PERMISSIONS.USERS_CREATE, PERMISSIONS.USERS_UPDATE, PERMISSIONS.USERS_DISABLE,
        PERMISSIONS.ROLES_READ, PERMISSIONS.ROLES_CREATE, PERMISSIONS.ROLES_UPDATE,
        PERMISSIONS.PERMISSIONS_READ, PERMISSIONS.PERMISSIONS_ASSIGN,
        PERMISSIONS.SECURITY_READ, PERMISSIONS.AUDIT_READ,
        PERMISSIONS.AI_QUERY, PERMISSIONS.AI_AGENT_EXECUTE, PERMISSIONS.AI_AGENT_APPROVE,
        PERMISSIONS.RAG_READ, PERMISSIONS.RAG_UPLOAD, PERMISSIONS.RAG_DELETE, PERMISSIONS.RAG_MANAGE,
        PERMISSIONS.EXPORTS_CREATE, PERMISSIONS.EXPORTS_DOWNLOAD,
        PERMISSIONS.PII_SSN_READ, PERMISSIONS.PII_TAXID_READ
    ],
    [UserRole.DEPARTMENT_HEAD]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE, PERMISSIONS.CONTACTS_UPDATE,
        PERMISSIONS.ACCOUNTS_READ, PERMISSIONS.ACCOUNTS_CREATE, PERMISSIONS.ACCOUNTS_UPDATE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.OPPORTUNITIES_UPDATE,
        PERMISSIONS.DEALS_READ, PERMISSIONS.DEALS_CREATE, PERMISSIONS.DEALS_UPDATE,
        PERMISSIONS.DISCOUNTS_REQUEST, PERMISSIONS.DISCOUNTS_APPROVE,
        PERMISSIONS.CUSTOMERS_READ, PERMISSIONS.CUSTOMERS_UPDATE,
        PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_UPLOAD, PERMISSIONS.DOCUMENTS_EXPORT,
        PERMISSIONS.REPORTS_READ, PERMISSIONS.REPORTS_CREATE, PERMISSIONS.REPORTS_EXPORT,
        PERMISSIONS.USERS_READ, PERMISSIONS.AUDIT_READ,
        PERMISSIONS.AI_QUERY, PERMISSIONS.AI_AGENT_EXECUTE, PERMISSIONS.AI_AGENT_APPROVE,
        PERMISSIONS.RAG_READ, PERMISSIONS.RAG_UPLOAD,
        PERMISSIONS.EXPORTS_CREATE, PERMISSIONS.EXPORTS_DOWNLOAD,
        PERMISSIONS.PII_TAXID_READ
    ],
    [UserRole.REGIONAL_MANAGER]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE, PERMISSIONS.CONTACTS_UPDATE,
        PERMISSIONS.ACCOUNTS_READ, PERMISSIONS.ACCOUNTS_CREATE, PERMISSIONS.ACCOUNTS_UPDATE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.OPPORTUNITIES_UPDATE,
        PERMISSIONS.DEALS_READ, PERMISSIONS.DEALS_CREATE, PERMISSIONS.DEALS_UPDATE,
        PERMISSIONS.DISCOUNTS_REQUEST, PERMISSIONS.DISCOUNTS_APPROVE,
        PERMISSIONS.CUSTOMERS_READ, PERMISSIONS.CUSTOMERS_UPDATE,
        PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_UPLOAD, PERMISSIONS.DOCUMENTS_EXPORT,
        PERMISSIONS.REPORTS_READ, PERMISSIONS.REPORTS_CREATE, PERMISSIONS.REPORTS_EXPORT,
        PERMISSIONS.USERS_READ,
        PERMISSIONS.AI_QUERY, PERMISSIONS.AI_AGENT_EXECUTE,
        PERMISSIONS.RAG_READ, PERMISSIONS.RAG_UPLOAD,
        PERMISSIONS.EXPORTS_CREATE, PERMISSIONS.EXPORTS_DOWNLOAD
    ],
    [UserRole.SALES_MANAGER]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE, PERMISSIONS.CONTACTS_UPDATE,
        PERMISSIONS.ACCOUNTS_READ, PERMISSIONS.ACCOUNTS_CREATE, PERMISSIONS.ACCOUNTS_UPDATE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.OPPORTUNITIES_UPDATE,
        PERMISSIONS.DEALS_READ, PERMISSIONS.DEALS_CREATE, PERMISSIONS.DEALS_UPDATE,
        PERMISSIONS.DISCOUNTS_REQUEST, PERMISSIONS.DISCOUNTS_APPROVE,
        PERMISSIONS.CUSTOMERS_READ, PERMISSIONS.CUSTOMERS_UPDATE,
        PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_UPLOAD, PERMISSIONS.DOCUMENTS_EXPORT,
        PERMISSIONS.REPORTS_READ, PERMISSIONS.REPORTS_EXPORT,
        PERMISSIONS.USERS_READ,
        PERMISSIONS.AI_QUERY, PERMISSIONS.AI_AGENT_EXECUTE,
        PERMISSIONS.RAG_READ, PERMISSIONS.RAG_UPLOAD,
        PERMISSIONS.EXPORTS_CREATE, PERMISSIONS.EXPORTS_DOWNLOAD
    ],
    [UserRole.TEAM_LEAD]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE, PERMISSIONS.CONTACTS_UPDATE,
        PERMISSIONS.ACCOUNTS_READ, PERMISSIONS.ACCOUNTS_CREATE, PERMISSIONS.ACCOUNTS_UPDATE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.OPPORTUNITIES_UPDATE,
        PERMISSIONS.DEALS_READ, PERMISSIONS.DEALS_CREATE, PERMISSIONS.DEALS_UPDATE,
        PERMISSIONS.DISCOUNTS_REQUEST,
        PERMISSIONS.CUSTOMERS_READ, PERMISSIONS.CUSTOMERS_UPDATE,
        PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_UPLOAD, PERMISSIONS.DOCUMENTS_EXPORT,
        PERMISSIONS.REPORTS_READ, PERMISSIONS.REPORTS_EXPORT,
        PERMISSIONS.AI_QUERY, PERMISSIONS.AI_AGENT_EXECUTE,
        PERMISSIONS.RAG_READ, PERMISSIONS.RAG_UPLOAD,
        PERMISSIONS.EXPORTS_CREATE, PERMISSIONS.EXPORTS_DOWNLOAD
    ],
    [UserRole.SALES_EXECUTIVE]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE, PERMISSIONS.CONTACTS_UPDATE,
        PERMISSIONS.ACCOUNTS_READ, PERMISSIONS.ACCOUNTS_CREATE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.OPPORTUNITIES_UPDATE,
        PERMISSIONS.DEALS_READ, PERMISSIONS.DEALS_CREATE, PERMISSIONS.DEALS_UPDATE,
        PERMISSIONS.DISCOUNTS_REQUEST,
        PERMISSIONS.CUSTOMERS_READ,
        PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.DOCUMENTS_UPLOAD,
        PERMISSIONS.REPORTS_READ,
        PERMISSIONS.AI_QUERY,
        PERMISSIONS.RAG_READ,
        PERMISSIONS.EXPORTS_CREATE
    ],
    [UserRole.BDE]: [
        PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE,
        PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE,
        PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE,
        PERMISSIONS.DISCOUNTS_REQUEST,
        PERMISSIONS.CUSTOMERS_READ,
        PERMISSIONS.DOCUMENTS_READ,
        PERMISSIONS.AI_QUERY,
        PERMISSIONS.RAG_READ
    ],
    [UserRole.CUSTOMER]: [
        PERMISSIONS.CUSTOMERS_READ,
        PERMISSIONS.DOCUMENTS_READ,
        PERMISSIONS.AI_QUERY,
        PERMISSIONS.RAG_READ
    ]
};
const customRolesMap = new Map();
export function registerCustomRole(role) {
    // Security Guardrail: Prevent Custom Roles from granting Platform Admin privileges
    const sanitizedPermissions = role.permissions.filter(p => p !== PERMISSIONS.SECURITY_CONFIGURE);
    customRolesMap.set(`${role.tenantId}:${role.name.toLowerCase()}`, {
        ...role,
        permissions: sanitizedPermissions
    });
}
export function getCustomRoles(tenantId) {
    const results = [];
    for (const [key, role] of customRolesMap.entries()) {
        if (role.tenantId === tenantId) {
            results.push(role);
        }
    }
    return results;
}
/**
 * Standard demo tokens mapped to realistic enterprise user contexts ONLY for non-production environments.
 */
const DEMO_SECURITY_CONTEXTS = {
    'demo-platform-token': {
        id: 'u-1',
        name: 'Diana Vance',
        email: 'diana.vance@arsp.internal',
        role: UserRole.PLATFORM_ADMIN,
        tenantId: 'tenant-acme',
        department: 'Executive Infrastructure',
        region: 'Global',
    },
    'demo-org-token': {
        id: 'u-2',
        name: 'Arthur Pendelton',
        email: 'arthur.p@acme.com',
        role: UserRole.ORG_ADMIN,
        tenantId: 'tenant-acme',
        department: 'Executive Governance',
        region: 'North America',
    },
    'demo-regional-token': {
        id: 'user-regional-mgr',
        name: 'Sophia Chen',
        email: 'regional.mgr@acme.com',
        role: UserRole.REGIONAL_MANAGER,
        tenantId: 'tenant-acme',
        department: 'Commercial Regional Operations',
        region: 'North America',
    },
    'demo-dept-token': {
        id: 'user-dept-head',
        name: 'Marcus Sterling',
        email: 'dept.head@acme.com',
        role: UserRole.DEPARTMENT_HEAD,
        tenantId: 'tenant-acme',
        department: 'Enterprise Sales & Revenue',
        region: 'North America',
    },
    'demo-sales-token': {
        id: 'user-sales-mgr',
        name: 'David Kim',
        email: 'sales.mgr@acme.com',
        role: UserRole.SALES_MANAGER,
        tenantId: 'tenant-acme',
        department: 'Enterprise Sales',
        region: 'North America',
    },
    'demo-team-token': {
        id: 'u-sarah',
        name: 'Sarah Jenkins',
        email: 'sarah.j@acme.com',
        role: UserRole.TEAM_LEAD,
        tenantId: 'tenant-acme',
        department: 'Enterprise Sales',
        team: 'Alpha Velocity Team',
        region: 'North America',
    },
    'demo-switched-token': {
        id: 'u-sarah',
        name: 'Sarah Jenkins',
        email: 'sarah.j@acme.com',
        role: UserRole.TEAM_LEAD,
        tenantId: 'tenant-acme',
        department: 'Enterprise Sales',
        team: 'Alpha Velocity Team',
        region: 'North America',
    },
    'demo-token': {
        id: 'u-liam',
        name: 'Liam Cooper',
        email: 'liam.c@acme.com',
        role: UserRole.SALES_EXECUTIVE,
        tenantId: 'tenant-acme',
        department: 'Enterprise Sales',
        team: 'Alpha Velocity Team',
        region: 'North America',
    },
    'offline-demo-token': {
        id: 'u-liam',
        name: 'Liam Cooper',
        email: 'liam.c@acme.com',
        role: UserRole.SALES_EXECUTIVE,
        tenantId: 'tenant-acme',
        department: 'Enterprise Sales',
        team: 'Alpha Velocity Team',
        region: 'North America',
    },
    'demo-customer-token': {
        id: 'cust-contact-1',
        name: 'Elena Rostova',
        email: 'elena@novasystems.io',
        role: UserRole.CUSTOMER,
        tenantId: 'tenant-acme',
    },
};
/**
 * Builds a canonical AuthorizationContext for authenticated user.
 */
export function buildAuthorizationContext(user, authMethod = 'JWT') {
    const roleName = user.role || UserRole.SALES_EXECUTIVE;
    let permList = ROLE_PERMISSIONS[roleName] || ROLE_PERMISSIONS[UserRole.SALES_EXECUTIVE];
    // Check custom role definitions if applicable
    const customKey = `${user.tenantId}:${roleName.toLowerCase()}`;
    if (customRolesMap.has(customKey)) {
        permList = customRolesMap.get(customKey).permissions;
    }
    let dataScope = 'OWN';
    let clearance = 'INTERNAL';
    let maxDiscountPct = 10;
    if (roleName === UserRole.PLATFORM_ADMIN) {
        dataScope = 'ALL';
        clearance = 'RESTRICTED';
        maxDiscountPct = 100;
    }
    else if (roleName === UserRole.ORG_ADMIN) {
        dataScope = 'ORGANIZATION';
        clearance = 'CONFIDENTIAL';
        maxDiscountPct = 24.99;
    }
    else if (roleName === UserRole.DEPARTMENT_HEAD) {
        dataScope = 'DEPARTMENT';
        clearance = 'CONFIDENTIAL';
        maxDiscountPct = 14.99;
    }
    else if (roleName === UserRole.REGIONAL_MANAGER) {
        dataScope = 'REGION';
        clearance = 'INTERNAL';
        maxDiscountPct = 14.99;
    }
    else if (roleName === UserRole.SALES_MANAGER) {
        dataScope = 'DEPARTMENT';
        clearance = 'INTERNAL';
        maxDiscountPct = 14.99;
    }
    else if (roleName === UserRole.TEAM_LEAD) {
        dataScope = 'TEAM';
        clearance = 'INTERNAL';
        maxDiscountPct = 10;
    }
    else {
        dataScope = 'OWN';
        clearance = 'PUBLIC';
        maxDiscountPct = 10;
    }
    return {
        userId: user.id,
        userEmail: user.email,
        userName: user.name,
        tenantId: user.tenantId,
        organizationId: user.tenantId,
        departmentId: user.department,
        regionId: user.region,
        teamId: user.team,
        roleId: roleName,
        roleName,
        permissions: new Set(permList),
        dataScope,
        approvalLimits: { maxDiscountPct },
        classificationClearance: clearance,
        authenticationMethod: authMethod,
        issuedAt: Math.floor(Date.now() / 1000),
    };
}
/**
 * Extracts and verifies security context strictly from verified token.
 * NEVER trusts unverified client identity headers in production.
 */
export function extractSecurityContext(req) {
    const isDemoEnabled = process.env.ENABLE_DEMO_AUTH === 'true';
    const authHeader = req.headers.authorization;
    let rawToken = '';
    if (authHeader && authHeader.startsWith('Bearer ')) {
        rawToken = authHeader.substring(7).trim();
    }
    else if (req.query.token && typeof req.query.token === 'string') {
        rawToken = req.query.token.trim();
    }
    if (!rawToken) {
        // In production, unauthenticated requests fail closed immediately
        if (!isDemoEnabled)
            return null;
        // Development-only fallback test header handling (strictly blocked in production)
        const devUserId = req.headers['x-user-id'];
        const devUserRole = req.headers['x-user-role'];
        const devTenant = req.headers['x-tenant-id'] || 'tenant-acme';
        if (devUserId && devUserRole) {
            return {
                id: devUserId,
                email: `${devUserId}@acme.com`,
                name: devUserId,
                role: devUserRole,
                tenantId: devTenant,
            };
        }
        return null;
    }
    // Handle Demo Tokens in non-production environments
    if (isDemoEnabled && DEMO_SECURITY_CONTEXTS[rawToken]) {
        const ctx = { ...DEMO_SECURITY_CONTEXTS[rawToken] };
        const reqTenant = req.headers['x-tenant-id'];
        if (reqTenant && (ctx.role === UserRole.PLATFORM_ADMIN || ctx.role === UserRole.ORG_ADMIN)) {
            ctx.tenantId = reqTenant;
        }
        return ctx;
    }
    if (isDemoEnabled && (rawToken.startsWith('demo-') || rawToken.startsWith('offline-'))) {
        const reqTenant = req.headers['x-tenant-id'] || 'tenant-acme';
        let matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-token'] };
        if (rawToken.includes('platform'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-platform-token'] };
        else if (rawToken.includes('org') || rawToken.includes('admin'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-org-token'] };
        else if (rawToken.includes('regional'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-regional-token'] };
        else if (rawToken.includes('dept') || rawToken.includes('department'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-dept-token'] };
        else if (rawToken.includes('sales'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-sales-token'] };
        else if (rawToken.includes('team') || rawToken.includes('lead'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-team-token'] };
        else if (rawToken.includes('customer'))
            matchedCtx = { ...DEMO_SECURITY_CONTEXTS['demo-customer-token'] };
        matchedCtx.tenantId = reqTenant;
        return matchedCtx;
    }
    // Standard Cryptographic JWT Verification
    const payload = verifyToken(rawToken);
    if (!payload || !payload.sub) {
        return null;
    }
    return {
        id: payload.sub,
        email: payload.email || '',
        name: payload.name || payload.email || 'User',
        role: payload.role || UserRole.SALES_EXECUTIVE,
        tenantId: payload.tenantId || 'tenant-acme',
        department: payload.department,
        region: payload.region,
        team: payload.team,
    };
}
/**
 * Express Middleware: Requires a valid authenticated user session & attaches AuthorizationContext.
 */
export function authenticateToken(req, res, next) {
    const context = extractSecurityContext(req);
    if (!context) {
        res.status(401).json({
            success: false,
            error: 'Unauthorized: Valid authentication token required.',
            code: 'AUTH_REQUIRED',
        });
        return;
    }
    req.user = context;
    const isDevTest = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
    req.authorizationContext = buildAuthorizationContext(context, isDevTest ? 'DEVELOPMENT_TEST' : 'JWT');
    req.correlationId = req.headers['x-request-id'] || req.headers['x-correlation-id'] || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    next();
}
/**
 * Express Middleware: Enforces multi-tenant isolation.
 * Rejects any request where user's tenantId does not match requested tenant.
 */
export function requireTenantIsolation(req, res, next) {
    if (!req.user || !req.authorizationContext) {
        res.status(401).json({ success: false, error: 'Authentication required' });
        return;
    }
    // Platform Admin has cross-tenant capabilities
    if (req.user.role === UserRole.PLATFORM_ADMIN) {
        next();
        return;
    }
    // Determine requested tenant from URL params, body, or query
    const requestedTenant = (req.params && req.params.tenantId) ||
        (req.body && (req.body.organizationId || req.body.tenantId)) ||
        (req.query && req.query.tenantId);
    if (requestedTenant && requestedTenant !== req.authorizationContext.tenantId) {
        res.status(403).json({
            success: false,
            error: 'Forbidden: Cross-tenant resource access is strictly prohibited.',
            code: 'CROSS_TENANT_VIOLATION',
        });
        return;
    }
    next();
}
/**
 * Express Middleware: Requires a specific granular permission.
 */
export function requirePermission(permission) {
    return (req, res, next) => {
        if (!req.authorizationContext) {
            res.status(401).json({ success: false, error: 'Authentication required' });
            return;
        }
        if (req.authorizationContext.roleName === UserRole.PLATFORM_ADMIN) {
            next();
            return;
        }
        if (req.authorizationContext.permissions.has(permission)) {
            next();
            return;
        }
        res.status(403).json({
            success: false,
            error: `Forbidden: Missing required permission '${permission}'.`,
            code: 'PERMISSION_DENIED',
        });
    };
}
/**
 * Express Middleware: Enforces minimum role rank or exact role membership.
 */
export function requireRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ success: false, error: 'Authentication required' });
            return;
        }
        const userRank = ROLE_HIERARCHY[req.user.role] || 0;
        const isExplicitlyAllowed = allowedRoles.includes(req.user.role);
        const minAllowedRank = Math.min(...allowedRoles.map(r => ROLE_HIERARCHY[r] || 99));
        if (req.user.role === UserRole.PLATFORM_ADMIN || isExplicitlyAllowed || userRank >= minAllowedRank) {
            next();
            return;
        }
        res.status(403).json({
            success: false,
            error: `Forbidden: Insufficient privileges. Required roles: ${allowedRoles.join(', ')}`,
            code: 'INSUFFICIENT_PRIVILEGES',
        });
    };
}
/**
 * Attribute-Based Access Control (ABAC) Evaluator.
 */
export class AbacPolicyEngine {
    /**
     * Checks if user can access a lead based on ownership, team, department, or organization scope.
     */
    static canAccessLead(user, lead) {
        if (user.role === UserRole.PLATFORM_ADMIN)
            return true;
        if (user.tenantId !== lead.organizationId)
            return false;
        const rank = ROLE_HIERARCHY[user.role] || 0;
        if (rank >= ROLE_HIERARCHY[UserRole.TEAM_LEAD])
            return true;
        return lead.assignedToId === user.id;
    }
    /**
     * Deterministic Discount Approval Rule Evaluator.
     * Ranges:
     * 0% – 14.99% → Sales Manager or above
     * 15% – 24.99% → Organization Admin or above
     * 25%+ → Platform Admin only
     */
    static canApproveDiscount(user, discountPct) {
        const rank = ROLE_HIERARCHY[user.role] || 0;
        if (discountPct >= 25) {
            return rank >= ROLE_HIERARCHY[UserRole.PLATFORM_ADMIN];
        }
        else if (discountPct >= 15) {
            return rank >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];
        }
        else {
            return rank >= ROLE_HIERARCHY[UserRole.SALES_MANAGER];
        }
    }
    /**
     * Generates audit decision record for discount approvals.
     */
    static generateDiscountApprovalAuditRecord(user, dealId, discountPct, requestId) {
        const allowed = this.canApproveDiscount(user, discountPct);
        const requiredAuthority = discountPct >= 25 ? 'Platform Admin' : discountPct >= 15 ? 'Organization Admin' : 'Sales Manager';
        return {
            requestId,
            userId: user.id,
            tenantId: user.tenantId,
            dealId,
            discountPct,
            requiredAuthority,
            decision: allowed ? 'APPROVED' : 'DENIED',
            decisionTime: new Date().toISOString(),
            policyVersion: 'v2.0-deterministic',
            reason: allowed ? `User role '${user.role}' satisfies required authority '${requiredAuthority}'` : `User role '${user.role}' lacks required authority '${requiredAuthority}' for ${discountPct}% discount.`
        };
    }
}
/**
 * Field-level Data Masking for PII and sensitive enterprise metrics.
 */
export function maskSensitiveFields(record, viewerRole) {
    const rank = ROLE_HIERARCHY[viewerRole] || 0;
    if (rank >= ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
        return record;
    }
    const masked = { ...record };
    if (typeof masked.phone === 'string' && masked.phone.length > 4) {
        masked.phone = '***-***-' + masked.phone.slice(-4);
    }
    if (typeof masked.taxId === 'string' && masked.taxId.length > 4) {
        masked.taxId = 'XX-XXX' + masked.taxId.slice(-4);
    }
    if (typeof masked.ssn === 'string') {
        masked.ssn = '***-**-****';
    }
    return masked;
}
/**
 * Field-level Security Filter for REST APIs and exports.
 * Removes unauthorized sensitive fields based on user classification clearance.
 */
export function filterAndMaskRecord(record, context) {
    if (context.classificationClearance === 'RESTRICTED' || context.classificationClearance === 'CONFIDENTIAL') {
        return record;
    }
    const result = { ...record };
    // Remove highly sensitive fields if user lacks clearance
    if (!context.permissions.has(PERMISSIONS.PII_SSN_READ)) {
        delete result.ssn;
        delete result.socialSecurityNumber;
    }
    if (!context.permissions.has(PERMISSIONS.PII_TAXID_READ)) {
        delete result.taxId;
        delete result.gstTaxId;
    }
    // Mask remaining PII if rank is lower than Team Lead
    return maskSensitiveFields(result, context.roleName);
}
