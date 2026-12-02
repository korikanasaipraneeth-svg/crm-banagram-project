import crypto from 'crypto';
import { PoolClient } from 'pg';
import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';
import { CustomFieldDefinition, EntityType } from './customFieldTypes.js';
import { assertValidEntityType } from './customFieldValidator.js';
import { CustomFieldService } from './customFieldService.js';

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'contains'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'is_empty'
  | 'is_not_empty';

export interface ViewFilterCondition {
  fieldKey: string;
  operator: FilterOperator;
  value?: any;
}

const VALID_OPERATORS = new Set<FilterOperator>([
  'eq', 'neq', 'contains', 'gt', 'gte', 'lt', 'lte', 'in', 'is_empty', 'is_not_empty',
]);

const ENTITY_TABLE: Record<EntityType, { table: string; alias: string; standardCols: Record<string, { sql: string; type: 'text' | 'number' | 'date' }> }> = {
  lead: {
    table: 'leads',
    alias: 'r',
    standardCols: {
      name: { sql: 'r.name', type: 'text' },
      company: { sql: 'r.company', type: 'text' },
      email: { sql: 'r.email', type: 'text' },
      phone: { sql: 'r.phone', type: 'text' },
      source: { sql: 'r.source', type: 'text' },
      status: { sql: 'r.status', type: 'text' },
      score: { sql: 'r.score', type: 'number' },
      assigned_to: { sql: 'r.assigned_to', type: 'text' },
      created_at: { sql: 'r.created_at', type: 'date' },
      updated_at: { sql: 'r.updated_at', type: 'date' },
    },
  },
  contact: {
    table: 'contacts',
    alias: 'r',
    standardCols: {
      name: { sql: 'r.name', type: 'text' },
      first_name: { sql: 'r.first_name', type: 'text' },
      last_name: { sql: 'r.last_name', type: 'text' },
      email: { sql: 'r.email', type: 'text' },
      phone: { sql: 'r.phone', type: 'text' },
      role: { sql: 'r.role', type: 'text' },
      department: { sql: 'r.department', type: 'text' },
      status: { sql: 'r.status', type: 'text' },
      created_at: { sql: 'r.created_at', type: 'date' },
      updated_at: { sql: 'r.updated_at', type: 'date' },
    },
  },
  customer: {
    table: 'customers',
    alias: 'r',
    standardCols: {
      name: { sql: 'r.name', type: 'text' },
      company: { sql: 'r.company', type: 'text' },
      email: { sql: 'r.email', type: 'text' },
      phone: { sql: 'r.phone', type: 'text' },
      status: { sql: 'r.status', type: 'text' },
      tier: { sql: 'r.tier', type: 'text' },
      industry: { sql: 'r.industry', type: 'text' },
      health_score: { sql: 'r.health_score', type: 'number' },
      arr: { sql: 'r.arr', type: 'number' },
      created_at: { sql: 'r.created_at', type: 'date' },
      updated_at: { sql: 'r.updated_at', type: 'date' },
    },
  },
  deal: {
    table: 'deals',
    alias: 'r',
    standardCols: {
      title: { sql: 'r.title', type: 'text' },
      customer_name: { sql: 'r.customer_name', type: 'text' },
      value: { sql: 'r.value', type: 'number' },
      stage: { sql: 'r.stage', type: 'text' },
      status: { sql: 'r.status', type: 'text' },
      win_probability: { sql: 'r.win_probability', type: 'number' },
      owner_name: { sql: 'r.owner_name', type: 'text' },
      expected_close: { sql: 'r.expected_close', type: 'date' },
      created_at: { sql: 'r.created_at', type: 'date' },
      updated_at: { sql: 'r.updated_at', type: 'date' },
    },
  },
};

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal saved views.' };
  }
}

async function withTenantTx<T>(tenantId: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantId]);
    const res = await fn(client);
    await client.query('COMMIT');
    return res;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

function mapViewRow(r: any) {
  return {
    id: r.id,
    tenantId: r.tenant_id,
    entityType: r.entity_type,
    name: r.name,
    description: r.description,
    visibility: r.visibility,
    isDefault: Boolean(r.is_default),
    filterLogic: r.filter_logic || 'AND',
    filters: Array.isArray(r.filters) ? r.filters : [],
    sortBy: r.sort_by,
    sortOrder: r.sort_order || 'DESC',
    columns: Array.isArray(r.columns) ? r.columns : [],
    ownerId: r.owner_id,
    ownerName: r.owner_name,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : r.updated_at,
  };
}

function buildStandardCondition(colSql: string, colType: 'text' | 'number' | 'date', op: FilterOperator, val: any, params: any[]): string {
  switch (op) {
    case 'is_empty':
      return `(${colSql} IS NULL OR ${colSql}::text = '')`;
    case 'is_not_empty':
      return `(${colSql} IS NOT NULL AND ${colSql}::text <> '')`;
    case 'contains':
      params.push(`%${String(val ?? '')}%`);
      return `${colSql}::text ILIKE $${params.length}`;
    case 'in': {
      const arr = Array.isArray(val) ? val : [val];
      params.push(arr.map(String));
      return `${colSql}::text = ANY($${params.length})`;
    }
    case 'eq':
    case 'neq':
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const sqlOp = op === 'eq' ? '=' : op === 'neq' ? '<>' : op === 'gt' ? '>' : op === 'gte' ? '>=' : op === 'lt' ? '<' : '<=';
      if (colType === 'number') {
        const num = Number(val);
        if (!Number.isFinite(num)) throw { status: 400, code: 'INVALID_FILTER_VALUE', message: `Numeric filter value required for ${op}.` };
        params.push(num);
      } else {
        params.push(val);
      }
      return `${colSql} ${sqlOp} $${params.length}`;
    }
    default:
      throw { status: 400, code: 'INVALID_FILTER_OPERATOR', message: `Unsupported operator "${op}".` };
  }
}

function buildCustomFieldCondition(def: CustomFieldDefinition, op: FilterOperator, val: any, params: any[], tenantId: string, entityType: EntityType): string {
  params.push(tenantId);
  const tIdx = params.length;
  params.push(entityType);
  const eIdx = params.length;
  params.push(def.id);
  const fIdx = params.length;

  const baseExists = `cfv.tenant_id = $${tIdx} AND cfv.entity_type = $${eIdx} AND cfv.entity_id = r.id AND cfv.field_id = $${fIdx}`;

  if (op === 'is_empty') {
    return `NOT EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists})`;
  }
  if (op === 'is_not_empty') {
    return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists})`;
  }

  if (def.fieldType === 'number' || def.fieldType === 'decimal' || def.fieldType === 'currency') {
    if (op === 'contains') {
      params.push(`%${String(val ?? '')}%`);
      return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_text ILIKE $${params.length})`;
    }
    if (op === 'in') {
      const arr = (Array.isArray(val) ? val : [val]).map(Number).filter(Number.isFinite);
      params.push(arr);
      return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_number = ANY($${params.length}::numeric[]))`;
    }
    const num = Number(val);
    if (!Number.isFinite(num)) throw { status: 400, code: 'INVALID_FILTER_VALUE', message: `Numeric value required for "${def.fieldKey}".` };
    const sqlOp = op === 'eq' ? '=' : op === 'neq' ? '<>' : op === 'gt' ? '>' : op === 'gte' ? '>=' : op === 'lt' ? '<' : '<=';
    params.push(num);
    return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_number ${sqlOp} $${params.length})`;
  }

  if (def.fieldType === 'boolean') {
    if (op !== 'eq' && op !== 'neq') {
      throw { status: 400, code: 'INVALID_FILTER_OPERATOR', message: `Operator "${op}" not supported for boolean field "${def.fieldKey}".` };
    }
    const b = val === true || val === 'true' || val === '1' || val === 1;
    params.push(b);
    const sqlOp = op === 'eq' ? '=' : '<>';
    return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_boolean ${sqlOp} $${params.length})`;
  }

  if (def.fieldType === 'date' || def.fieldType === 'datetime') {
    const d = new Date(String(val));
    if (Number.isNaN(d.getTime())) throw { status: 400, code: 'INVALID_FILTER_VALUE', message: `Invalid date value for "${def.fieldKey}".` };
    if (op === 'contains' || op === 'in') {
      throw { status: 400, code: 'INVALID_FILTER_OPERATOR', message: `Operator "${op}" not supported for date field "${def.fieldKey}".` };
    }
    const sqlOp = op === 'eq' ? '=' : op === 'neq' ? '<>' : op === 'gt' ? '>' : op === 'gte' ? '>=' : op === 'lt' ? '<' : '<=';
    params.push(d.toISOString());
    return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_date ${sqlOp} $${params.length}::timestamptz)`;
  }

  if (def.fieldType === 'multi_select') {
    if (op === 'contains' || op === 'eq') {
      params.push(JSON.stringify([String(val)]));
      return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_json @> $${params.length}::jsonb)`;
    }
    if (op === 'in') {
      const arr = Array.isArray(val) ? val.map(String) : [String(val)];
      params.push(arr);
      return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_json ?| $${params.length}::text[])`;
    }
    throw { status: 400, code: 'INVALID_FILTER_OPERATOR', message: `Operator "${op}" not supported for multi_select "${def.fieldKey}".` };
  }

  // text, textarea, single_select, email, phone, url
  if (op === 'contains') {
    params.push(`%${String(val ?? '')}%`);
    return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_text ILIKE $${params.length})`;
  }
  if (op === 'in') {
    const arr = Array.isArray(val) ? val.map(String) : [String(val)];
    params.push(arr);
    return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_text = ANY($${params.length}::text[]))`;
  }
  const sqlOp = op === 'eq' ? '=' : op === 'neq' ? '<>' : op === 'gt' ? '>' : op === 'gte' ? '>=' : op === 'lt' ? '<' : '<=';
  params.push(String(val ?? ''));
  return `EXISTS (SELECT 1 FROM custom_field_values cfv WHERE ${baseExists} AND cfv.value_text ${sqlOp} $${params.length})`;
}

export class SavedViewsService {
  static async listViews(user: SecurityUserContext, entityType?: string) {
    requireDbOnline('savedViews.listViews');
    assertInternalUser(user);
    const validEntity = entityType ? assertValidEntityType(entityType) : null;

    return withTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId, user.id];
      let sql = `
        SELECT * FROM saved_views
        WHERE tenant_id = $1 AND (owner_id = $2 OR visibility = 'SHARED')
      `;
      if (validEntity) {
        params.push(validEntity);
        sql += ` AND entity_type = $${params.length}`;
      }
      sql += ` ORDER BY is_default DESC, created_at DESC`;
      const res = await client.query(sql, params);
      return res.rows.map(mapViewRow);
    });
  }

  static async createView(user: SecurityUserContext, payload: any) {
    requireDbOnline('savedViews.createView');
    assertInternalUser(user);
    const entityType = assertValidEntityType(payload.entityType);
    const name = String(payload.name || '').trim();
    if (!name) throw { status: 400, code: 'VALIDATION_ERROR', message: 'Saved view name is required.' };

    const visibility = payload.visibility === 'SHARED' ? 'SHARED' : 'PRIVATE';
    const filterLogic = payload.filterLogic === 'OR' ? 'OR' : 'AND';
    const sortOrder = payload.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const filters: ViewFilterCondition[] = Array.isArray(payload.filters) ? payload.filters : [];
    const columns: string[] = Array.isArray(payload.columns) ? payload.columns.map(String) : [];

    return withTenantTx(user.tenantId, async (client) => {
      await this.validateViewSpec(client, user, entityType, filters, payload.sortBy);

      const id = `sv-${crypto.randomUUID().slice(0, 12)}`;
      if (payload.isDefault) {
        await client.query(
          `UPDATE saved_views SET is_default = false WHERE tenant_id = $1 AND entity_type = $2 AND owner_id = $3`,
          [user.tenantId, entityType, user.id]
        );
      }

      const ins = await client.query(
        `INSERT INTO saved_views (
          id, tenant_id, entity_type, name, description, visibility, is_default,
          filter_logic, filters, sort_by, sort_order, columns, owner_id, owner_name
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12::jsonb,$13,$14)
        RETURNING *`,
        [
          id,
          user.tenantId,
          entityType,
          name,
          payload.description ? String(payload.description) : null,
          visibility,
          Boolean(payload.isDefault),
          filterLogic,
          JSON.stringify(filters),
          payload.sortBy ? String(payload.sortBy) : 'created_at',
          sortOrder,
          JSON.stringify(columns),
          user.id,
          user.name || user.email || 'User',
        ]
      );

      const created = mapViewRow(ins.rows[0]);
      await client.query(
        `INSERT INTO custom_field_audit_logs (id, tenant_id, actor_id, actor_name, actor_role, entity_type, record_id, action, new_value)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'SAVED_VIEW_CREATED',$8::jsonb)`,
        [`cfa-${crypto.randomUUID().slice(0, 12)}`, user.tenantId, user.id, user.name || 'User', user.role, entityType, id, JSON.stringify(created)]
      );
      return created;
    });
  }

  static async updateView(user: SecurityUserContext, viewId: string, payload: any) {
    requireDbOnline('savedViews.updateView');
    assertInternalUser(user);

    return withTenantTx(user.tenantId, async (client) => {
      const existing = await client.query(
        `SELECT * FROM saved_views WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [viewId, user.tenantId]
      );
      if (existing.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Saved view not found.' };
      const prev = mapViewRow(existing.rows[0]);

      const isAdmin = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];
      if (prev.ownerId !== user.id && !isAdmin) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Only the view owner or an Admin can edit this saved view.' };
      }

      const filters = payload.filters !== undefined ? (Array.isArray(payload.filters) ? payload.filters : []) : prev.filters;
      const sortBy = payload.sortBy !== undefined ? String(payload.sortBy) : prev.sortBy;
      await this.validateViewSpec(client, user, prev.entityType as EntityType, filters, sortBy);

      if (payload.isDefault) {
        await client.query(
          `UPDATE saved_views SET is_default = false WHERE tenant_id = $1 AND entity_type = $2 AND owner_id = $3`,
          [user.tenantId, prev.entityType, prev.ownerId]
        );
      }

      const upd = await client.query(
        `UPDATE saved_views SET
          name = COALESCE($1, name),
          description = COALESCE($2, description),
          visibility = COALESCE($3, visibility),
          is_default = COALESCE($4, is_default),
          filter_logic = COALESCE($5, filter_logic),
          filters = $6::jsonb,
          sort_by = $7,
          sort_order = COALESCE($8, sort_order),
          columns = $9::jsonb,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = $10 AND tenant_id = $11
         RETURNING *`,
        [
          payload.name ? String(payload.name).trim() : null,
          payload.description !== undefined ? String(payload.description) : null,
          payload.visibility === 'SHARED' ? 'SHARED' : payload.visibility === 'PRIVATE' ? 'PRIVATE' : null,
          payload.isDefault !== undefined ? Boolean(payload.isDefault) : null,
          payload.filterLogic === 'OR' ? 'OR' : payload.filterLogic === 'AND' ? 'AND' : null,
          JSON.stringify(filters),
          sortBy || 'created_at',
          payload.sortOrder === 'ASC' ? 'ASC' : payload.sortOrder === 'DESC' ? 'DESC' : null,
          JSON.stringify(payload.columns !== undefined ? payload.columns : prev.columns),
          viewId,
          user.tenantId,
        ]
      );
      const updated = mapViewRow(upd.rows[0]);
      await client.query(
        `INSERT INTO custom_field_audit_logs (id, tenant_id, actor_id, actor_name, actor_role, entity_type, record_id, action, previous_value, new_value)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'SAVED_VIEW_UPDATED',$8::jsonb,$9::jsonb)`,
        [`cfa-${crypto.randomUUID().slice(0, 12)}`, user.tenantId, user.id, user.name || 'User', user.role, prev.entityType, viewId, JSON.stringify(prev), JSON.stringify(updated)]
      );
      return updated;
    });
  }

  static async deleteView(user: SecurityUserContext, viewId: string) {
    requireDbOnline('savedViews.deleteView');
    assertInternalUser(user);

    return withTenantTx(user.tenantId, async (client) => {
      const existing = await client.query(
        `SELECT * FROM saved_views WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [viewId, user.tenantId]
      );
      if (existing.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Saved view not found.' };
      const prev = mapViewRow(existing.rows[0]);

      const isAdmin = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];
      if (prev.ownerId !== user.id && !isAdmin) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Only the view owner or an Admin can delete this saved view.' };
      }

      await client.query(`DELETE FROM saved_views WHERE id = $1 AND tenant_id = $2`, [viewId, user.tenantId]);
      return { deleted: true, id: viewId };
    });
  }

  private static async validateViewSpec(
    client: PoolClient,
    user: SecurityUserContext,
    entityType: EntityType,
    filters: ViewFilterCondition[],
    sortBy?: string
  ) {
    const meta = ENTITY_TABLE[entityType];
    const accessMap = await CustomFieldService.resolveRoleAccessMap(client, user.tenantId, entityType, user.role);
    const defsRes = await client.query(
      `SELECT * FROM custom_field_definitions WHERE tenant_id = $1 AND entity_type = $2 AND is_archived = false AND is_enabled = true`,
      [user.tenantId, entityType]
    );
    const customByKey = new Map<string, CustomFieldDefinition>();
    for (const r of defsRes.rows) {
      if ((accessMap.get(r.id) || 'EDITABLE') !== 'HIDDEN') {
        customByKey.set(r.field_key, {
          id: r.id,
          tenantId: r.tenant_id,
          entityType: r.entity_type,
          fieldKey: r.field_key,
          fieldName: r.field_name,
          fieldType: r.field_type,
          isRequired: r.is_required,
          isEnabled: r.is_enabled,
          isArchived: r.is_archived,
          displayOrder: r.display_order,
          sectionName: r.section_name,
          validationRules: r.validation_rules || {},
          options: r.options || [],
          createdAt: '',
          updatedAt: '',
        });
      }
    }

    for (const f of filters) {
      if (!f || !f.fieldKey || !VALID_OPERATORS.has(f.operator)) {
        throw { status: 400, code: 'INVALID_FILTER', message: `Invalid filter specification or operator "${f?.operator}".` };
      }
      if (!meta.standardCols[f.fieldKey] && !customByKey.has(f.fieldKey)) {
        throw { status: 400, code: 'INVALID_FILTER_FIELD', message: `Field "${f.fieldKey}" is not an authorized filterable field for ${entityType}.` };
      }
    }

    if (sortBy && !meta.standardCols[sortBy] && !customByKey.has(sortBy)) {
      throw { status: 400, code: 'INVALID_SORT_FIELD', message: `Field "${sortBy}" is not an authorized sortable field for ${entityType}.` };
    }

    return { meta, customByKey };
  }

  static async executeView(
    user: SecurityUserContext,
    input: {
      viewId?: string;
      entityType?: EntityType;
      filterLogic?: 'AND' | 'OR';
      filters?: ViewFilterCondition[];
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
      page?: number;
      limit?: number;
    }
  ) {
    requireDbOnline('savedViews.executeView');
    assertInternalUser(user);

    const page = Math.max(1, Number(input.page || 1));
    const limit = Math.min(100, Math.max(1, Number(input.limit || 25)));
    const offset = (page - 1) * limit;

    return withTenantTx(user.tenantId, async (client) => {
      let entityType: EntityType;
      let filterLogic: 'AND' | 'OR' = input.filterLogic === 'OR' ? 'OR' : 'AND';
      let filters: ViewFilterCondition[] = Array.isArray(input.filters) ? input.filters : [];
      let sortBy = input.sortBy || 'created_at';
      let sortOrder: 'ASC' | 'DESC' = input.sortOrder === 'ASC' ? 'ASC' : 'DESC';

      if (input.viewId) {
        const vRes = await client.query(
          `SELECT * FROM saved_views WHERE id = $1 AND tenant_id = $2 AND (owner_id = $3 OR visibility = 'SHARED')`,
          [input.viewId, user.tenantId, user.id]
        );
        if (vRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Saved view not found.' };
        const v = mapViewRow(vRes.rows[0]);
        entityType = v.entityType as EntityType;
        filterLogic = v.filterLogic === 'OR' ? 'OR' : 'AND';
        filters = v.filters;
        sortBy = v.sortBy || 'created_at';
        sortOrder = v.sortOrder === 'ASC' ? 'ASC' : 'DESC';
      } else {
        entityType = assertValidEntityType(input.entityType || 'lead');
      }

      const { meta, customByKey } = await this.validateViewSpec(client, user, entityType, filters, sortBy);

      const params: any[] = [user.tenantId];
      const baseWhere = `(r.tenant_id = $1 OR r.organization_id = $1)`;

      const filterClauses: string[] = [];
      for (const f of filters) {
        const std = meta.standardCols[f.fieldKey];
        if (std) {
          filterClauses.push(buildStandardCondition(std.sql, std.type, f.operator, f.value, params));
        } else {
          const cf = customByKey.get(f.fieldKey)!;
          filterClauses.push(buildCustomFieldCondition(cf, f.operator, f.value, params, user.tenantId, entityType));
        }
      }

      const whereSql = filterClauses.length > 0
        ? `${baseWhere} AND (${filterClauses.join(` ${filterLogic} `)})`
        : baseWhere;

      let joinSortSql = '';
      let orderBySql = `r.created_at ${sortOrder}`;
      if (meta.standardCols[sortBy]) {
        orderBySql = `${meta.standardCols[sortBy].sql} ${sortOrder} NULLS LAST`;
      } else if (customByKey.has(sortBy)) {
        const sortDef = customByKey.get(sortBy)!;
        params.push(user.tenantId, entityType, sortDef.id);
        const sT = params.length - 2;
        const sE = params.length - 1;
        const sF = params.length;
        joinSortSql = `LEFT JOIN custom_field_values cfsort ON cfsort.tenant_id = $${sT} AND cfsort.entity_type = $${sE} AND cfsort.entity_id = r.id AND cfsort.field_id = $${sF}`;
        if (sortDef.fieldType === 'number' || sortDef.fieldType === 'decimal' || sortDef.fieldType === 'currency') {
          orderBySql = `cfsort.value_number ${sortOrder} NULLS LAST`;
        } else if (sortDef.fieldType === 'date' || sortDef.fieldType === 'datetime') {
          orderBySql = `cfsort.value_date ${sortOrder} NULLS LAST`;
        } else if (sortDef.fieldType === 'boolean') {
          orderBySql = `cfsort.value_boolean ${sortOrder} NULLS LAST`;
        } else {
          orderBySql = `cfsort.value_text ${sortOrder} NULLS LAST`;
        }
      }

      const countRes = await client.query(
        `SELECT count(*)::int AS total FROM ${meta.table} ${meta.alias} WHERE ${whereSql}`,
        params.slice(0, joinSortSql ? params.length - 3 : params.length)
      );
      const total = countRes.rows[0]?.total || 0;
      const totalPages = Math.max(1, Math.ceil(total / limit));

      params.push(limit, offset);
      const rowsRes = await client.query(
        `SELECT r.* FROM ${meta.table} ${meta.alias} ${joinSortSql}
         WHERE ${whereSql}
         ORDER BY ${orderBySql}
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );

      const ids = rowsRes.rows.map((x) => x.id);
      const cfBatch = await CustomFieldService.getRecordsCustomFieldsBatch(user, entityType, ids);
      const rows = rowsRes.rows.map((r) => ({
        ...r,
        customFields: cfBatch[r.id] || {},
      }));

      return {
        entityType,
        rows,
        total,
        page,
        limit,
        totalPages,
      };
    });
  }
}
