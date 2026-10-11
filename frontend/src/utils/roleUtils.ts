import { UserRole } from '../types/auth';

export const CANONICAL_ROLES = {
  PLATFORM_ADMIN: 'Platform Admin',
  ORG_ADMIN: 'Organization Admin',
  DEPARTMENT_HEAD: 'Department Head',
  REGIONAL_MANAGER: 'Regional Manager',
  SALES_MANAGER: 'Sales Manager',
  TEAM_LEAD: 'Team Lead',
  SALES_EXECUTIVE: 'Sales Executive',
  BDE: 'Business Development Executive',
  CUSTOMER: 'Customer',
} as const;

/**
 * Normalizes any role input string (including case, hyphens, underscores, abbreviations, and aliases)
 * to its canonical UserRole title.
 */
export function normalizeRole(role?: string | null): UserRole | string {
  if (!role || typeof role !== 'string') return '';
  const cleaned = role.trim().toLowerCase().replace(/[-_]/g, ' ');

  if (cleaned === 'platform admin' || cleaned === 'platformadmin') {
    return 'Platform Admin';
  }
  if (
    cleaned === 'organization admin' ||
    cleaned === 'org admin' ||
    cleaned === 'orgadmin' ||
    cleaned === 'organization administrator'
  ) {
    return 'Organization Admin';
  }
  if (
    cleaned === 'department head' ||
    cleaned === 'department manager' ||
    cleaned === 'dept head' ||
    cleaned === 'depthead'
  ) {
    return 'Department Head';
  }
  if (
    cleaned === 'regional manager' ||
    cleaned === 'regional admin' ||
    cleaned === 'regionalmanager'
  ) {
    return 'Regional Manager';
  }
  if (cleaned === 'sales manager' || cleaned === 'salesmanager') {
    return 'Sales Manager';
  }
  if (
    cleaned === 'team lead' ||
    cleaned === 'team manager' ||
    cleaned === 'teamlead' ||
    cleaned === 'teammanager'
  ) {
    return 'Team Lead';
  }
  if (
    cleaned === 'sales executive' ||
    cleaned === 'sales representative' ||
    cleaned === 'sales rep' ||
    cleaned === 'salesrep' ||
    cleaned === 'salesexecutive'
  ) {
    return 'Sales Executive';
  }
  if (
    cleaned === 'business development executive' ||
    cleaned === 'bde' ||
    cleaned === 'business development'
  ) {
    return 'Business Development Executive';
  }
  if (
    cleaned === 'customer' ||
    cleaned === 'customer / client' ||
    cleaned === 'customer account' ||
    cleaned === 'client'
  ) {
    return 'Customer';
  }

  return role.trim();
}

/**
 * Tests whether a user's role matches a target role, tolerating aliases and case differences.
 */
export function isRoleMatch(roleA?: string | null, roleB?: string | null): boolean {
  if (!roleA || !roleB) return false;
  return normalizeRole(roleA) === normalizeRole(roleB);
}

/**
 * Checks if the role is any variant of Customer
 */
export function isCustomerRole(role?: string | null): boolean {
  if (!role) return false;
  return normalizeRole(role) === 'Customer';
}

/**
 * Checks if the role is an internal staff member (non-customer)
 */
export function isInternalStaff(role?: string | null): boolean {
  if (!role) return false;
  const normalized = normalizeRole(role);
  return Boolean(normalized && normalized !== 'Customer');
}
