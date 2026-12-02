import { UserRole } from '../security/authorizationPolicy.js';

export type EntityType = 'lead' | 'contact' | 'customer' | 'deal';

export const VALID_ENTITY_TYPES: EntityType[] = ['lead', 'contact', 'customer', 'deal'];

export type CustomFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'decimal'
  | 'currency'
  | 'date'
  | 'datetime'
  | 'boolean'
  | 'single_select'
  | 'multi_select'
  | 'email'
  | 'phone'
  | 'url';

export const VALID_FIELD_TYPES: CustomFieldType[] = [
  'text',
  'textarea',
  'number',
  'decimal',
  'currency',
  'date',
  'datetime',
  'boolean',
  'single_select',
  'multi_select',
  'email',
  'phone',
  'url',
];

export type FieldAccessLevel = 'EDITABLE' | 'READ_ONLY' | 'HIDDEN';

export const VALID_ACCESS_LEVELS: FieldAccessLevel[] = ['EDITABLE', 'READ_ONLY', 'HIDDEN'];

export const ALL_CRM_ROLES: string[] = [
  UserRole.PLATFORM_ADMIN,
  UserRole.ORG_ADMIN,
  UserRole.REGIONAL_MANAGER,
  UserRole.DEPARTMENT_HEAD,
  UserRole.SALES_MANAGER,
  UserRole.TEAM_LEAD,
  UserRole.SALES_EXECUTIVE,
  UserRole.BDE,
  UserRole.CUSTOMER,
];

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
}

export interface ValidationRules {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export interface CustomFieldDefinition {
  id: string;
  tenantId: string;
  entityType: EntityType;
  fieldKey: string;
  fieldName: string;
  description?: string | null;
  fieldType: CustomFieldType;
  placeholder?: string | null;
  defaultValue?: any;
  isRequired: boolean;
  isEnabled: boolean;
  isArchived: boolean;
  displayOrder: number;
  sectionName: string;
  validationRules: ValidationRules;
  options: SelectOption[];
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const FIELD_KEY_REGEX = /^[a-z][a-z0-9_]{1,48}$/;

export const RESERVED_SYSTEM_KEYS: Record<EntityType, Set<string>> = {
  lead: new Set([
    'id', 'organization_id', 'tenant_id', 'name', 'contact_person', 'email', 'phone',
    'company', 'source', 'status', 'score', 'budget_factor', 'need_factor',
    'timeline_factor', 'engagement_factor', 'authority_factor', 'assigned_to',
    'owner_id', 'notes', 'created_at', 'updated_at', 'custom_fields', 'customfields',
  ]),
  contact: new Set([
    'id', 'organization_id', 'tenant_id', 'customer_id', 'name', 'first_name',
    'last_name', 'email', 'phone', 'role', 'department', 'status', 'created_at',
    'updated_at', 'custom_fields', 'customfields',
  ]),
  customer: new Set([
    'id', 'organization_id', 'tenant_id', 'name', 'company', 'email', 'phone',
    'status', 'tier', 'industry', 'health_score', 'arr', 'owner_id', 'owner_name',
    'website', 'address', 'created_at', 'updated_at', 'custom_fields', 'customfields',
  ]),
  deal: new Set([
    'id', 'organization_id', 'tenant_id', 'deal_number', 'title', 'customer_name',
    'customer_id', 'value', 'stage', 'status', 'risk_score', 'risk_factors',
    'win_probability', 'owner_id', 'owner_name', 'expected_close', 'products',
    'discount_pct', 'created_at', 'updated_at', 'custom_fields', 'customfields',
  ]),
};
