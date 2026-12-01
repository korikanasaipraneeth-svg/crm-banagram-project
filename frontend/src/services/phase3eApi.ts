import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export type EntityType = 'lead' | 'contact' | 'customer' | 'deal';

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

export type FieldAccessLevel = 'EDITABLE' | 'READ_ONLY' | 'HIDDEN';

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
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
  validationRules: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
  };
  options: SelectOption[];
  accessLevel?: FieldAccessLevel;
  value?: any;
  createdAt?: string;
  updatedAt?: string;
}

export interface ViewFilterCondition {
  fieldKey: string;
  operator: 'eq' | 'neq' | 'contains' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'is_empty' | 'is_not_empty';
  value?: any;
}

export interface SavedView {
  id: string;
  tenantId: string;
  entityType: EntityType;
  name: string;
  description?: string | null;
  visibility: 'PRIVATE' | 'SHARED';
  isDefault: boolean;
  filterLogic: 'AND' | 'OR';
  filters: ViewFilterCondition[];
  sortBy?: string;
  sortOrder: 'ASC' | 'DESC';
  columns: string[];
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
}

export const customFieldsApi = {
  async listDefinitions(entityType?: EntityType, includeArchived = false): Promise<{ data: CustomFieldDefinition[] }> {
    const qs = new URLSearchParams();
    if (entityType) qs.set('entityType', entityType);
    if (includeArchived) qs.set('includeArchived', 'true');
    const res = await fetch(`/api/v1/custom-fields/definitions?${qs.toString()}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async createDefinition(payload: Partial<CustomFieldDefinition> & { permissions?: Record<string, FieldAccessLevel> }): Promise<{ data: CustomFieldDefinition }> {
    const res = await fetch('/api/v1/custom-fields/definitions', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async updateDefinition(id: string, payload: Partial<CustomFieldDefinition>): Promise<{ data: CustomFieldDefinition }> {
    const res = await fetch(`/api/v1/custom-fields/definitions/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async archiveOrDeleteDefinition(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/custom-fields/definitions/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async getPermissions(entityType?: EntityType): Promise<{ data: any[] }> {
    const qs = entityType ? `?entityType=${entityType}` : '';
    const res = await fetch(`/api/v1/custom-fields/permissions${qs}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async updateFieldPermissions(fieldId: string, permissions: { roleName: string; accessLevel: FieldAccessLevel }[]): Promise<{ data: any[] }> {
    const res = await fetch(`/api/v1/custom-fields/permissions/${fieldId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ permissions }),
    });
    return handleApiResponse(res);
  },

  async getFormLayout(entityType: EntityType): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/custom-fields/layouts/${entityType}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async saveFormLayout(entityType: EntityType, payload: { fieldOrders: { id: string; displayOrder: number; sectionName?: string }[]; layoutConfig?: any }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/custom-fields/layouts/${entityType}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async getRecordValues(entityType: EntityType, entityId: string): Promise<{ data: { values: Record<string, any>; fields: CustomFieldDefinition[] } }> {
    const res = await fetch(`/api/v1/custom-fields/values/${entityType}/${entityId}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async saveRecordValues(entityType: EntityType, entityId: string, customFields: Record<string, any>, isCreate = false): Promise<{ data: Record<string, any> }> {
    const res = await fetch(`/api/v1/custom-fields/values/${entityType}/${entityId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ customFields, isCreate }),
    });
    return handleApiResponse(res);
  },

  async getAuditLogs(params: { entityType?: EntityType; recordId?: string; limit?: number } = {}): Promise<{ data: any[] }> {
    const qs = new URLSearchParams();
    if (params.entityType) qs.set('entityType', params.entityType);
    if (params.recordId) qs.set('recordId', params.recordId);
    if (params.limit) qs.set('limit', String(params.limit));
    const res = await fetch(`/api/v1/custom-fields/audit?${qs.toString()}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },
};

export const savedViewsApi = {
  async list(entityType?: EntityType): Promise<{ data: SavedView[] }> {
    const qs = entityType ? `?entityType=${entityType}` : '';
    const res = await fetch(`/api/v1/saved-views${qs}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async create(payload: Partial<SavedView>): Promise<{ data: SavedView }> {
    const res = await fetch('/api/v1/saved-views', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async update(id: string, payload: Partial<SavedView>): Promise<{ data: SavedView }> {
    const res = await fetch(`/api/v1/saved-views/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async remove(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/saved-views/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async execute(payload: {
    viewId?: string;
    entityType?: EntityType;
    filterLogic?: 'AND' | 'OR';
    filters?: ViewFilterCondition[];
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
  }): Promise<{ rows: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const url = payload.viewId
      ? `/api/v1/saved-views/${payload.viewId}/execute`
      : '/api/v1/saved-views/execute';
    const res = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
};
