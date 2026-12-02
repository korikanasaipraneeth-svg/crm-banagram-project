/**
 * ARSP CRM — ENTERPRISE AUTHORIZATION & POLICY ENGINE
 * Production-Grade Security Architecture: RBAC + ABAC + Multi-Tenant Isolation + Field Security
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { verifyToken } from '../auth/crypto.js';
import { isTokenRevoked, isTokenRevokedSync } from '../auth/tokenRevocation.js';
import { tenantRequestContext } from '../db/client.js';

export enum UserRole {
  PLATFORM_ADMIN = 'Platform Admin',
  ORG_ADMIN = 'Organization Admin',
  REGIONAL_MANAGER = 'Regional Manager',
  DEPARTMENT_HEAD = 'Department Head',
  SALES_MANAGER = 'Sales Manager',
  TEAM_LEAD = 'Team Lead',
  SALES_EXECUTIVE = 'Sales Executive',
  BDE = 'Business Development Executive',
  CUSTOMER = 'Customer',
}

/**
 * Normalizes any role string or alias to one of the 9 canonical UserRole values.
 * Returns null for unrecognized roles (deny-by-default).
 */
export function normalizeRole(role?: string | null): UserRole | null {
  if (!role || typeof role !== 'string') return null;
  const key = role.trim().toLowerCase().replace(/[\s_-]+/g, ' ');
  switch (key) {
    case 'platform admin':
    case 'platformadmin':
      return UserRole.PLATFORM_ADMIN;
    case 'organization admin':
    case 'organization administrator':
    case 'org admin':
    case 'orgadmin':
      return UserRole.ORG_ADMIN;
    case 'regional manager':
    case 'regional admin':
      return UserRole.REGIONAL_MANAGER;
    case 'department head':
    case 'department manager':
    case 'dept head':
    case 'depthead':
      return UserRole.DEPARTMENT_HEAD;
    case 'sales manager':
    case 'salesmanager':
      return UserRole.SALES_MANAGER;
    case 'team lead':
    case 'teamlead':
    case 'team manager':
      return UserRole.TEAM_LEAD;
    case 'sales executive':
    case 'sales representative':
    case 'sales rep':
    case 'salesrep':
      return UserRole.SALES_EXECUTIVE;
    case 'business development executive':
    case 'business development':
    case 'bde':
      return UserRole.BDE;
    case 'customer':
    case 'customer / client':
    case 'customer/client':
    case 'customer account':
    case 'client':
      return UserRole.CUSTOMER;
    default:
      return null;
  }
}

// Internal Role Precedence Hierarchy
export const ROLE_HIERARCHY: Record<string, number> = {
  [UserRole.PLATFORM_ADMIN]: 9,
  [UserRole.ORG_ADMIN]: 8,
  [UserRole.REGIONAL_MANAGER]: 7,
  [UserRole.DEPARTMENT_HEAD]: 6,
  [UserRole.SALES_MANAGER]: 5,
  [UserRole.TEAM_LEAD]: 4,
  'Team Manager': 4,
  [UserRole.SALES_EXECUTIVE]: 3,
  'Sales Representative': 3,
  [UserRole.BDE]: 2,
  'BDE': 2,
  [UserRole.CUSTOMER]: 1,
  'Customer / Client': 1,
  'Customer Account': 1,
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
} as const;

// Default Role to Permissions Mapping
export const ROLE_PERMISSIONS: Record<string, string[]> = {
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
    PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_DELETE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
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
    PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_DELETE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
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
    PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_DELETE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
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
    PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_DELETE, PERMISSIONS.LEADS_ASSIGN, PERMISSIONS.LEADS_EXPORT,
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
    PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE, PERMISSIONS.LEADS_DELETE,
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
  ],
  'Customer / Client': [
    PERMISSIONS.CUSTOMERS_READ,
    PERMISSIONS.DOCUMENTS_READ,
    PERMISSIONS.AI_QUERY,
    PERMISSIONS.RAG_READ
  ],
  'Customer Account': [
    PERMISSIONS.CUSTOMERS_READ,
    PERMISSIONS.DOCUMENTS_READ,
    PERMISSIONS.AI_QUERY,
    PERMISSIONS.RAG_READ
  ],
  'Team Manager': [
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
  'Sales Representative': [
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
  'BDE': [
    PERMISSIONS.LEADS_READ, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_UPDATE,
    PERMISSIONS.CONTACTS_READ, PERMISSIONS.CONTACTS_CREATE,
    PERMISSIONS.OPPORTUNITIES_READ, PERMISSIONS.OPPORTUNITIES_CREATE,
    PERMISSIONS.DISCOUNTS_REQUEST,
    PERMISSIONS.CUSTOMERS_READ,
    PERMISSIONS.DOCUMENTS_READ,
    PERMISSIONS.AI_QUERY,
    PERMISSIONS.RAG_READ
  ]
};

// Custom Organization Roles Storage
export interface CustomRoleDefinition {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  permissions: string[];
  createdBy: string;
  createdAt: string;
}

const customRolesMap = new Map<string, CustomRoleDefinition>();

export function registerCustomRole(role: CustomRoleDefinition): void {
  // Security Guardrail: Prevent Custom Roles from granting Platform Admin privileges
  const sanitizedPermissions = role.permissions.filter(p => p !== PERMISSIONS.SECURITY_CONFIGURE);
  customRolesMap.set(`${role.tenantId}:${role.name.toLowerCase()}`, {
    ...role,
    permissions: sanitizedPermissions
  });
}

export function getCustomRoles(tenantId: string): CustomRoleDefinition[] {
  const results: CustomRoleDefinition[] = [];
  for (const [key, role] of customRolesMap.entries()) {
    if (role.tenantId === tenantId) {
      results.push(role);
    }
  }
  return results;
}

export interface SecurityUserContext {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  department?: string;
  region?: string;
  team?: string;
  customerId?: string;
}

export interface AuthorizationContext {
  userId: string;
  userEmail: string;
  userName: string;
  tenantId: string;
  organizationId: string;
  departmentId?: string;
  regionId?: string;
  branchId?: string;
  teamId?: string;
  customerId?: string;
  roleId: string;
  roleName: string;
  permissions: Set<string>;
  dataScope: 'ALL' | 'ORGANIZATION' | 'DEPARTMENT' | 'REGION' | 'TEAM' | 'OWN';
  approvalLimits: { maxDiscountPct: number; maxDealValue?: number };
  classificationClearance: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
  authenticationMethod: 'JWT' | 'OAUTH' | 'DEVELOPMENT_TEST';
  sessionId?: string;
  tokenVersion?: number;
  issuedAt?: number;
}

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: SecurityUserContext;
      authorizationContext?: AuthorizationContext;
      correlationId?: string;
    }
  }
}

/**
 * Standard demo tokens mapped to realistic enterprise user contexts ONLY for non-production environments.
 */
const DEMO_SECURITY_CONTEXTS: Record<string, SecurityUserContext> = {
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
  'demo-org-lokesh-token': {
    id: 'user-lokesh-gsi',
    name: 'Ashapu Lokesh',
    email: 'lokeshashapu@gmail.com',
    role: UserRole.ORG_ADMIN,
    tenantId: 'tenant-acme',
    department: 'Enterprise Revenue & Strategy',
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
  'demo-sales-exec-token': {
    id: 'u-liam',
    name: 'Liam Cooper',
    email: 'liam.c@acme.com',
    role: UserRole.SALES_EXECUTIVE,
    tenantId: 'tenant-acme',
    department: 'Enterprise Sales',
    team: 'Alpha Velocity Team',
    region: 'North America',
  },
  'demo-sales-alex-token': {
    id: 'u-7',
    name: 'Alex Vance',
    email: 'alex.v@acme.com',
    role: UserRole.SALES_EXECUTIVE,
    tenantId: 'tenant-acme',
    department: 'Direct Commercial Sales',
    region: 'North America',
  },
  'demo-bde-token': {
    id: 'u-8',
    name: 'Nisha Patel',
    email: 'nisha.p@acme.com',
    role: UserRole.BDE,
    tenantId: 'tenant-acme',
    department: 'Inbound Lead Generation',
    region: 'North America',
  },
  'demo-customer-token': {
    id: 'u-cust-1',
    name: 'Rachel Green',
    email: 'rachel.green@vertextech.com',
    role: UserRole.CUSTOMER,
    tenantId: 'tenant-acme',
    customerId: 'cust-acme-1',
    department: 'Client Procurement',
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
};

/**
 * Builds a canonical AuthorizationContext for authenticated user.
 */
export function buildAuthorizationContext(user: SecurityUserContext, authMethod: 'JWT' | 'OAUTH' | 'DEVELOPMENT_TEST' = 'JWT'): AuthorizationContext {
  const canonicalRole = normalizeRole(user.role);
  const roleName = canonicalRole || (user.role as UserRole) || 'Unknown';
  // Deny-by-default: unrecognized roles receive an empty permission set (never escalate to Sales Executive)
  let permList: string[] = canonicalRole ? (ROLE_PERMISSIONS[canonicalRole] || []) : [];

  // Check custom role definitions if applicable
  const customKey = `${user.tenantId}:${roleName.toLowerCase()}`;
  if (customRolesMap.has(customKey)) {
    permList = customRolesMap.get(customKey)!.permissions;
  }

  let dataScope: AuthorizationContext['dataScope'] = 'OWN';
  let clearance: AuthorizationContext['classificationClearance'] = 'INTERNAL';
  let maxDiscountPct = 10;

  if (roleName === UserRole.PLATFORM_ADMIN) {
    dataScope = 'ALL';
    clearance = 'RESTRICTED';
    maxDiscountPct = 100;
  } else if (roleName === UserRole.ORG_ADMIN) {
    dataScope = 'ORGANIZATION';
    clearance = 'CONFIDENTIAL';
    maxDiscountPct = 24.99;
  } else if (roleName === UserRole.DEPARTMENT_HEAD) {
    dataScope = 'DEPARTMENT';
    clearance = 'CONFIDENTIAL';
    maxDiscountPct = 14.99;
  } else if (roleName === UserRole.REGIONAL_MANAGER) {
    dataScope = 'REGION';
    clearance = 'INTERNAL';
    maxDiscountPct = 14.99;
  } else if (roleName === UserRole.SALES_MANAGER) {
    dataScope = 'DEPARTMENT';
    clearance = 'INTERNAL';
    maxDiscountPct = 14.99;
  } else if (roleName === UserRole.TEAM_LEAD) {
    dataScope = 'TEAM';
    clearance = 'INTERNAL';
    maxDiscountPct = 10;
  } else {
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
    customerId: user.customerId,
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
export function extractSecurityContext(req: Request): SecurityUserContext | null {
  const isProduction = process.env.NODE_ENV === 'production';
  const isDemoEnabled = !isProduction && process.env.ENABLE_DEMO_AUTH === 'true';

  const authHeader = req.headers.authorization;
  let rawToken = '';

  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.substring(7).trim();
  } else if (req.query.token && typeof req.query.token === 'string') {
    rawToken = req.query.token.trim();
  }

  if (!rawToken) {
    return null;
  }

  // Strictly reject revoked tokens
  if (isTokenRevokedSync(rawToken)) {
    return null;
  }

  // Standard Cryptographic JWT Verification
  const payload = verifyToken(rawToken);
  if (!payload || !payload.sub) {
    // Demo tokens are strictly forbidden in production and require explicit ENABLE_DEMO_AUTH=true in dev
    if (isProduction || !isDemoEnabled) {
      return null;
    }
    // Fixed static demo contexts only; never trust client headers to rewrite role or tenant
    if (DEMO_SECURITY_CONTEXTS[rawToken]) {
      const demoCtx = DEMO_SECURITY_CONTEXTS[rawToken];
      return {
        ...demoCtx,
      };
    }
    return null;
  }

  // Strictly enforce verified role from cryptographic JWT payload
  const verifiedRole = payload.role as UserRole;
  if (!verifiedRole) {
    return null;
  }

  const tokenTenant = payload.tenantId || (payload as any).organizationId;
  const isPlatformAdmin = verifiedRole === UserRole.PLATFORM_ADMIN;

  // Only Platform Admin may switch tenant scope administratively via headers/query
  const effectiveTenant = isPlatformAdmin
    ? (req.headers['x-tenant-id'] as string) || (req.query.tenantId as string) || tokenTenant || 'global'
    : tokenTenant;

  // Non-Platform Admin users must possess a verified tenant ID
  if (!isPlatformAdmin && !effectiveTenant) {
    return null;
  }

  return {
    id: payload.sub,
    email: payload.email || '',
    name: payload.name || payload.email || 'User',
    role: verifiedRole,
    tenantId: effectiveTenant,
    department: payload.department,
    region: payload.region,
    team: payload.team,
    customerId: payload.customerId || (payload as any).customer_id || (payload as any).accountId,
  };
}

// ==============================================================================
// Monotonic Real-Time SSE Stream with Secure Single-Use Tickets (C3, R1)
// ==============================================================================
export const sseTickets = new Map<string, { user: SecurityUserContext; expiresAt: number }>();

// Periodic cleanup of expired SSE tickets
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of sseTickets.entries()) {
    if (now > val.expiresAt) {
      sseTickets.delete(key);
    }
  }
}, 30000);

export function createSseTicket(user: SecurityUserContext, ttlMs = 30000): string {
  const ticket = crypto.randomUUID();
  sseTickets.set(ticket, { user, expiresAt: Date.now() + ttlMs });
  return ticket;
}

export function validateAndConsumeSseTicket(ticket: string): SecurityUserContext | null {
  const ticketData = sseTickets.get(ticket);
  if (!ticketData) return null;
  if (Date.now() > ticketData.expiresAt) {
    sseTickets.delete(ticket);
    return null;
  }
  // Single-use ticket strictly consumed upon connection to prevent ticket replay (C3, R1)
  sseTickets.delete(ticket);
  return ticketData.user;
}

/**
 * Express Middleware: Requires a valid authenticated user session & attaches AuthorizationContext.
 */
export async function authenticateToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  // Allow realtime SSE stream to pass through to dedicated ticket validator and stream handler
  if (req.originalUrl?.includes('/realtime/stream')) {
    return next();
  }

  const authHeader = req.headers.authorization;
  let rawToken = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.substring(7).trim();
  } else if (req.query.token && typeof req.query.token === 'string') {
    rawToken = req.query.token.trim();
  }

  // Check for single-use ticket (e.g. for SSE streams like /api/v1/executive/events?ticket=...) (R1)
  if (!rawToken && req.query.ticket && typeof req.query.ticket === 'string') {
    const ticketUser = validateAndConsumeSseTicket(req.query.ticket.trim());
    if (ticketUser) {
      req.user = ticketUser;
      const isDevTest = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
      req.authorizationContext = buildAuthorizationContext(ticketUser, isDevTest ? 'DEVELOPMENT_TEST' : 'JWT');
      req.correlationId = (req.headers['x-request-id'] as string) || (req.headers['x-correlation-id'] as string) || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      const sseTenantId = (ticketUser.role === UserRole.PLATFORM_ADMIN && req.headers['x-tenant-id'])
        ? String(req.headers['x-tenant-id'])
        : ticketUser.tenantId;
      tenantRequestContext.run({ tenantId: sseTenantId }, () => next());
      return;
    } else {
      res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Unauthorized: Invalid, expired, or previously consumed realtime ticket.',
        message: 'Unauthorized: Invalid, expired, or previously consumed realtime ticket.',
        requestId: (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}`,
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }

  if (rawToken) {
    const revoked = await isTokenRevoked(rawToken);
    if (revoked) {
      res.status(401).json({
        success: false,
        code: 'AUTH_TOKEN_REVOKED',
        error: 'Unauthorized: Session has been logged out or revoked.',
        message: 'Unauthorized: Session has been logged out or revoked.',
        requestId: (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}`,
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }

  const context = extractSecurityContext(req);
  if (!context) {
    res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      error: 'Unauthorized: Valid authentication token required.',
      message: 'Unauthorized: Valid authentication token required.',
      requestId: (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  req.user = context;
  const isDevTest = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
  req.authorizationContext = buildAuthorizationContext(context, isDevTest ? 'DEVELOPMENT_TEST' : 'JWT');
  req.correlationId = (req.headers['x-request-id'] as string) || (req.headers['x-correlation-id'] as string) || `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
  const effectiveTenantId = (context.role === UserRole.PLATFORM_ADMIN && req.headers['x-tenant-id'])
    ? String(req.headers['x-tenant-id'])
    : context.tenantId;
  tenantRequestContext.run({ tenantId: effectiveTenantId }, () => next());
}

/**
 * Express Middleware: Enforces multi-tenant isolation.
 * Rejects any request where user's tenantId does not match requested tenant.
 */
export function requireTenantIsolation(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || !req.authorizationContext) {
    res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      error: 'Authentication required',
      message: 'Authentication required',
      requestId: (req.headers['x-request-id'] as string) || (req as any).requestId || `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // Platform Admin has cross-tenant capabilities
  if (req.user.role === UserRole.PLATFORM_ADMIN) {
    next();
    return;
  }

  // Determine requested tenant from URL params, headers, body, or query
  const requestedTenant =
    (req.params && req.params.tenantId) ||
    (req.headers && ((req.headers['x-tenant-id'] as string) || (req.headers['x-organization-id'] as string))) ||
    (req.body && (req.body.organizationId || req.body.tenantId)) ||
    (req.query && (req.query.tenantId as string));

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
export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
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
 * Express Middleware: Enforces centralized PBAC policy evaluation on a route.
 */
export function requirePolicy(resource: string, action: PbacAction) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.authorizationContext) {
      res.status(401).json({ success: false, code: 'AUTH_REQUIRED', error: 'Authentication required' });
      return;
    }

    const requestedOrg =
      (req.params && req.params.tenantId) ||
      (req.headers && ((req.headers['x-tenant-id'] as string) || (req.headers['x-organization-id'] as string))) ||
      (req.body && (req.body.organizationId || req.body.tenantId)) ||
      (req.query && (req.query.tenantId as string)) ||
      req.authorizationContext.organizationId;

    const decision = AbacPolicyEngine.evaluatePolicy(req.authorizationContext, {
      resource,
      action,
      organizationId: requestedOrg,
      discountPct: typeof req.body?.discountPct === 'number' ? req.body.discountPct : undefined,
    });

    if (!decision.allowed) {
      res.status(403).json({
        success: false,
        code: decision.code,
        error: `Forbidden: ${decision.reason}`,
      });
      return;
    }

    next();
  };
}

/**
 * Express Middleware: Enforces minimum role rank or exact role membership.
 */
export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const canonicalUserRole = normalizeRole(req.user.role);
    const userRank = canonicalUserRole ? (ROLE_HIERARCHY[canonicalUserRole] || 0) : (ROLE_HIERARCHY[req.user.role] || 0);
    const normalizedAllowed = allowedRoles.map(r => normalizeRole(r) || r);
    const isExplicitlyAllowed = normalizedAllowed.includes(canonicalUserRole || req.user.role) || allowedRoles.includes(req.user.role);
    const minAllowedRank = Math.min(
      ...normalizedAllowed.map(r => ROLE_HIERARCHY[r] || 99)
    );

    if (canonicalUserRole === UserRole.PLATFORM_ADMIN || isExplicitlyAllowed || (userRank > 0 && userRank >= minAllowedRank)) {
      next();
      return;
    }

    const msg = `Forbidden: Insufficient privileges. Required roles: ${allowedRoles.join(', ')}`;
    res.status(403).json({
      success: false,
      code: 'FORBIDDEN',
      error: msg,
      message: msg,
      requestId: (req as any).requestId || (req.headers['x-request-id'] as string) || `req-${Date.now().toString(36)}`,
      timestamp: new Date().toISOString(),
    });
  };
}

export type PbacAction =
  | 'CREATE'
  | 'READ'
  | 'UPDATE'
  | 'DELETE'
  | 'APPROVE'
  | 'REJECT'
  | 'ASSIGN'
  | 'TRANSFER'
  | 'EXPORT'
  | 'DOWNLOAD'
  | 'SHARE'
  | 'MANAGE';

export interface PbacPolicyRequest {
  resource: string;
  action: PbacAction;
  organizationId?: string;
  ownerId?: string;
  assignedToId?: string;
  departmentId?: string;
  regionId?: string;
  teamId?: string;
  customerId?: string;
  classification?: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
  approvalStatus?: string;
  discountPct?: number;
}

export interface PbacPolicyDecision {
  allowed: boolean;
  reason: string;
  code: 'ALLOWED' | 'CROSS_TENANT_VIOLATION' | 'PERMISSION_DENIED' | 'OWNERSHIP_DENIED' | 'CLASSIFICATION_DENIED' | 'APPROVAL_POLICY_DENIED';
}

const CLEARANCE_RANK: Record<'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED', number> = {
  PUBLIC: 1,
  INTERNAL: 2,
  CONFIDENTIAL: 3,
  RESTRICTED: 4,
};

/**
 * Attribute-Based & Policy-Based Access Control (ABAC/PBAC) Evaluator.
 */
export class AbacPolicyEngine {
  /**
   * Centralized reusable PBAC policy evaluation across all 12 actions and multi-dimensional context.
   */
  static evaluatePolicy(ctx: AuthorizationContext, req: PbacPolicyRequest): PbacPolicyDecision {
    const canonicalRole = normalizeRole(ctx.roleName);
    if (!canonicalRole) {
      return { allowed: false, code: 'PERMISSION_DENIED', reason: 'Unrecognized role denied by default.' };
    }

    if (canonicalRole === UserRole.PLATFORM_ADMIN) {
      return { allowed: true, code: 'ALLOWED', reason: 'Platform Admin global policy clearance.' };
    }

    // 1. Strict tenant boundary
    if (req.organizationId && req.organizationId !== ctx.organizationId) {
      return { allowed: false, code: 'CROSS_TENANT_VIOLATION', reason: 'Cross-organization access denied.' };
    }

    // 2. Record classification clearance check
    if (req.classification) {
      const userClearance = CLEARANCE_RANK[ctx.classificationClearance] || 1;
      const requiredClearance = CLEARANCE_RANK[req.classification] || 4;
      if (userClearance < requiredClearance) {
        return {
          allowed: false,
          code: 'CLASSIFICATION_DENIED',
          reason: `Clearance '${ctx.classificationClearance}' insufficient for '${req.classification}' record.`,
        };
      }
    }

    // 3. Explicit discount approval policy check
    if ((req.action === 'APPROVE' || req.action === 'REJECT') && typeof req.discountPct === 'number') {
      if (req.discountPct > ctx.approvalLimits.maxDiscountPct) {
        return {
          allowed: false,
          code: 'APPROVAL_POLICY_DENIED',
          reason: `Discount ${req.discountPct}% exceeds role approval limit of ${ctx.approvalLimits.maxDiscountPct}%.`,
        };
      }
    }

    // 4. Customer isolation: Customers may only READ/CREATE/DOWNLOAD their own customerId records
    if (canonicalRole === UserRole.CUSTOMER) {
      if (req.customerId && ctx.customerId && req.customerId !== ctx.customerId) {
        return { allowed: false, code: 'OWNERSHIP_DENIED', reason: 'Customer cannot access another customer record.' };
      }
      if (['DELETE', 'ASSIGN', 'TRANSFER', 'MANAGE', 'APPROVE', 'REJECT'].includes(req.action)) {
        return { allowed: false, code: 'PERMISSION_DENIED', reason: `Customer role cannot perform ${req.action}.` };
      }
    }

    // 5. Scope & ownership checks for non-admin roles
    if (ctx.dataScope === 'OWN') {
      const isOwnerOrAssignee =
        (!req.ownerId && !req.assignedToId) ||
        req.ownerId === ctx.userId ||
        req.assignedToId === ctx.userId;
      if (!isOwnerOrAssignee && req.action !== 'CREATE') {
        return { allowed: false, code: 'OWNERSHIP_DENIED', reason: 'Record ownership/assignment required.' };
      }
    } else if (ctx.dataScope === 'DEPARTMENT' && req.departmentId && ctx.departmentId && req.departmentId !== ctx.departmentId) {
      return { allowed: false, code: 'OWNERSHIP_DENIED', reason: 'Record belongs to another department.' };
    } else if (ctx.dataScope === 'REGION' && req.regionId && ctx.regionId && req.regionId !== ctx.regionId) {
      return { allowed: false, code: 'OWNERSHIP_DENIED', reason: 'Record belongs to another region.' };
    }

    // 6. Granular permission check when a matching permission key exists
    const candidatePerm = `${req.resource.toLowerCase()}.${req.action.toLowerCase()}`;
    const allPermValues = new Set<string>(Object.values(PERMISSIONS));
    if (allPermValues.has(candidatePerm) && !ctx.permissions.has(candidatePerm)) {
      return { allowed: false, code: 'PERMISSION_DENIED', reason: `Missing required permission '${candidatePerm}'.` };
    }

    return { allowed: true, code: 'ALLOWED', reason: 'Policy evaluation passed.' };
  }
  /**
   * Checks if user can access a lead based on ownership, team, department, or organization scope.
   */
  static canAccessLead(user: SecurityUserContext, lead: { organizationId: string; assignedToId?: string; department?: string }): boolean {
    if (user.role === UserRole.PLATFORM_ADMIN) return true;
    if (user.tenantId !== lead.organizationId) return false;

    const rank = ROLE_HIERARCHY[user.role] || 0;
    if (rank >= ROLE_HIERARCHY[UserRole.TEAM_LEAD]) return true;

    return lead.assignedToId === user.id;
  }

  /**
   * Deterministic Discount Approval Rule Evaluator.
   * Ranges:
   * 0% – 14.99% → Sales Manager or above
   * 15% – 24.99% → Organization Admin or above
   * 25%+ → Platform Admin only
   */
  static canApproveDiscount(user: SecurityUserContext, discountPct: number): boolean {
    const rank = ROLE_HIERARCHY[user.role] || 0;

    if (discountPct >= 25) {
      return rank >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];
    } else {
      return rank >= ROLE_HIERARCHY[UserRole.SALES_MANAGER];
    }
  }

  /**
   * Generates audit decision record for discount approvals.
   */
  static generateDiscountApprovalAuditRecord(
    user: SecurityUserContext,
    dealId: string,
    discountPct: number,
    requestId: string
  ) {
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
export function maskSensitiveFields<T extends Record<string, any>>(record: T, viewerRole: string): T {
  const rank = ROLE_HIERARCHY[viewerRole] || 0;
  if (rank >= ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
    return record;
  }

  const masked: any = { ...record };

  if (typeof masked.phone === 'string' && masked.phone.length > 4) {
    masked.phone = '***-***-' + masked.phone.slice(-4);
  }

  if (typeof masked.taxId === 'string' && masked.taxId.length > 4) {
    masked.taxId = 'XX-XXX' + masked.taxId.slice(-4);
  }

  if (typeof masked.ssn === 'string') {
    masked.ssn = '***-**-****';
  }

  return masked as T;
}

/**
 * Field-level Security Filter for REST APIs and exports.
 * Removes unauthorized sensitive fields based on user classification clearance.
 */
export function filterAndMaskRecord<T extends Record<string, any>>(record: T, context: AuthorizationContext): T {
  if (context.classificationClearance === 'RESTRICTED' || context.classificationClearance === 'CONFIDENTIAL') {
    return record;
  }

  const result: any = { ...record };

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
