import crypto from 'crypto';
import { PoolClient } from 'pg';
import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';
import {
  ALL_CRM_ROLES,
  CustomFieldDefinition,
  EntityType,
  FieldAccessLevel,
  VALID_ACCESS_LEVELS,
} from './customFieldTypes.js';
import {
  assertValidEntityType,
  assertValidFieldKey,
  assertValidFieldType,
  validateAndNormalizeFieldValue,
  validateSelectOptions,
  validateValidationRules,
} from './customFieldValidator.js';

function assertAdmin(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.ORG_ADMIN]) {
    throw {
      status: 403,
      code: 'FORBIDDEN',
      message: 'Only Organization Admin or Platform Admin can configure custom fields and permissions.',
    };
  }
}

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw {
      status: 403,
      code: 'FORBIDDEN',
      message: 'External customer accounts cannot access internal CRM configuration or audit logs.',
    };
  }
}

async function withTenantTx<T>(tenantId: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantId]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

function mapDefinitionRow(r: any): CustomFieldDefinition {
  return {
    id: r.id,
    tenantId: r.tenant_id,
    entityType: r.entity_type,
    fieldKey: r.field_key,
    fieldName: r.field_name,
    description: r.description,
    fieldType: r.field_type,
    placeholder: r.placeholder,
    defaultValue: r.default_value,
    isRequired: Boolean(r.is_required),
    isEnabled: Boolean(r.is_enabled),
    isArchived: Boolean(r.is_archived),
    displayOrder: Number(r.display_order || 0),
    sectionName: r.section_name || 'Custom Information',
    validationRules: r.validation_rules || {},
    options: Array.isArray(r.options) ? r.options : [],
    createdBy: r.created_by,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : r.updated_at,
  };
}

function extractTypedRawValue(def: CustomFieldDefinition, row: any): any {
  if (!row) return null;
  switch (def.fieldType) {
    case 'number':
    case 'decimal':
    case 'currency':
      return row.value_number !== null && row.value_number !== undefined ? Number(row.value_number) : null;
    case 'boolean':
      return row.value_boolean !== null && row.value_boolean !== undefined ? Boolean(row.value_boolean) : null;
    case 'date':
      return row.value_date ? new Date(row.value_date).toISOString().slice(0, 10) : row.value_text ?? null;
    case 'datetime':
      return row.value_date ? new Date(row.value_date).toISOString() : row.value_text ?? null;
    case 'multi_select':
      return Array.isArray(row.value_json) ? row.value_json : [];
    default:
      return row.value_text ?? null;
  }
}

async function writeAuditLog(
  client: PoolClient,
  user: SecurityUserContext,
  entry: {
    entityType: string;
    recordId: string;
    fieldId?: string | null;
    fieldKey?: string | null;
    action: string;
    previousValue?: any;
    newValue?: any;
  }
) {
  await client.query(
    `INSERT INTO custom_field_audit_logs
      (id, tenant_id, actor_id, actor_name, actor_role, entity_type, record_id, field_id, field_key, action, previous_value, new_value)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb)`,
    [
      `cfa-${crypto.randomUUID().slice(0, 12)}`,
      user.tenantId,
      user.id,
      user.name || user.email || 'User',
      user.role,
      entry.entityType,
      entry.recordId,
      entry.fieldId || null,
      entry.fieldKey || null,
      entry.action,
      entry.previousValue !== undefined ? JSON.stringify(entry.previousValue) : null,
      entry.newValue !== undefined ? JSON.stringify(entry.newValue) : null,
    ]
  );
}

export class CustomFieldService {
  static async resolveRoleAccessMap(
    client: PoolClient,
    tenantId: string,
    entityType: EntityType,
    roleName: string
  ): Promise<Map<string, FieldAccessLevel>> {
    const defsRes = await client.query(
      `SELECT id FROM custom_field_definitions WHERE tenant_id = $1 AND entity_type = $2`,
      [tenantId, entityType]
    );
    const permsRes = await client.query(
      `SELECT p.field_id, p.access_level
       FROM custom_field_permissions p
       JOIN custom_field_definitions d ON d.id = p.field_id
       WHERE p.tenant_id = $1 AND d.entity_type = $2 AND p.role_name = $3`,
      [tenantId, entityType, roleName]
    );

    const map = new Map<string, FieldAccessLevel>();
    const defaultAccess: FieldAccessLevel =
      roleName === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE';
    for (const d of defsRes.rows) {
      map.set(d.id, defaultAccess);
    }
    for (const p of permsRes.rows) {
      map.set(p.field_id, p.access_level as FieldAccessLevel);
    }
    return map;
  }

  static async listDefinitions(
    user: SecurityUserContext,
    entityType?: string,
    includeArchived = false
  ): Promise<(CustomFieldDefinition & { accessLevel: FieldAccessLevel })[]> {
    requireDbOnline('customFields.listDefinitions');
    const validEntity = entityType ? assertValidEntityType(entityType) : null;

    return withTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let sql = `SELECT * FROM custom_field_definitions WHERE tenant_id = $1`;
      if (validEntity) {
        params.push(validEntity);
        sql += ` AND entity_type = $${params.length}`;
      }
      if (!includeArchived) {
        sql += ` AND is_archived = false`;
      }
      sql += ` ORDER BY entity_type ASC, display_order ASC, created_at ASC`;

      const defsRes = await client.query(sql, params);
      const defs = defsRes.rows.map(mapDefinitionRow);

      const permsRes = await client.query(
        `SELECT field_id, access_level FROM custom_field_permissions WHERE tenant_id = $1 AND role_name = $2`,
        [user.tenantId, user.role]
      );
      const permByField = new Map<string, FieldAccessLevel>();
      for (const r of permsRes.rows) {
        permByField.set(r.field_id, r.access_level as FieldAccessLevel);
      }

      const defaultAccess: FieldAccessLevel =
        user.role === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE';
      const isAdmin = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];

      const enriched = defs.map((d) => ({
        ...d,
        accessLevel: permByField.get(d.id) || defaultAccess,
      }));

      // Non-admins never see HIDDEN fields
      return isAdmin ? enriched : enriched.filter((d) => d.accessLevel !== 'HIDDEN' && d.isEnabled);
    });
  }

  static async createDefinition(user: SecurityUserContext, payload: any): Promise<CustomFieldDefinition> {
    requireDbOnline('customFields.createDefinition');
    assertAdmin(user);

    const entityType = assertValidEntityType(payload.entityType);
    const fieldType = assertValidFieldType(payload.fieldType);
    const fieldName = String(payload.fieldName || '').trim();
    if (!fieldName) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'fieldName is required.' };
    }
    const rawKey = payload.fieldKey || fieldName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const fieldKey = assertValidFieldKey(entityType, rawKey);
    const validationRules = validateValidationRules(payload.validationRules);
    const options = validateSelectOptions(fieldType, payload.options);

    const id = `cf-${crypto.randomUUID().slice(0, 12)}`;
    const tempDef: CustomFieldDefinition = {
      id,
      tenantId: user.tenantId,
      entityType,
      fieldKey,
      fieldName,
      description: payload.description ? String(payload.description) : null,
      fieldType,
      placeholder: payload.placeholder ? String(payload.placeholder) : null,
      defaultValue: payload.defaultValue ?? null,
      isRequired: Boolean(payload.isRequired),
      isEnabled: payload.isEnabled !== undefined ? Boolean(payload.isEnabled) : true,
      isArchived: false,
      displayOrder: Number.isFinite(Number(payload.displayOrder)) ? Number(payload.displayOrder) : 0,
      sectionName: payload.sectionName ? String(payload.sectionName).trim() : 'Custom Information',
      validationRules,
      options,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (tempDef.defaultValue !== null && tempDef.defaultValue !== undefined && tempDef.defaultValue !== '') {
      validateAndNormalizeFieldValue(tempDef, tempDef.defaultValue, false);
    }

    return withTenantTx(user.tenantId, async (client) => {
      const dup = await client.query(
        `SELECT id FROM custom_field_definitions WHERE tenant_id = $1 AND entity_type = $2 AND field_key = $3`,
        [user.tenantId, entityType, fieldKey]
      );
      if (dup.rows.length > 0) {
        throw {
          status: 409,
          code: 'DUPLICATE_FIELD_KEY',
          message: `A custom field with key "${fieldKey}" already exists for ${entityType}.`,
        };
      }

      const ins = await client.query(
        `INSERT INTO custom_field_definitions (
          id, tenant_id, entity_type, field_key, field_name, description, field_type,
          placeholder, default_value, is_required, is_enabled, is_archived,
          display_order, section_name, validation_rules, options, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,false,$12,$13,$14::jsonb,$15::jsonb,$16)
        RETURNING *`,
        [
          id,
          user.tenantId,
          entityType,
          fieldKey,
          fieldName,
          tempDef.description,
          fieldType,
          tempDef.placeholder,
          tempDef.defaultValue !== null && tempDef.defaultValue !== undefined ? JSON.stringify(tempDef.defaultValue) : null,
          tempDef.isRequired,
          tempDef.isEnabled,
          tempDef.displayOrder,
          tempDef.sectionName,
          JSON.stringify(validationRules),
          JSON.stringify(options),
          user.id,
        ]
      );

      // Seed default role permissions (or apply provided permissions map)
      const permOverrides: Record<string, FieldAccessLevel> = payload.permissions || {};
      for (const roleName of ALL_CRM_ROLES) {
        const defaultLvl: FieldAccessLevel = roleName === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE';
        const level = VALID_ACCESS_LEVELS.includes(permOverrides[roleName]) ? permOverrides[roleName] : defaultLvl;
        await client.query(
          `INSERT INTO custom_field_permissions (id, tenant_id, field_id, role_name, access_level, updated_by)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [`cfp-${crypto.randomUUID().slice(0, 12)}`, user.tenantId, id, roleName, level, user.id]
        );
      }

      const created = mapDefinitionRow(ins.rows[0]);
      await writeAuditLog(client, user, {
        entityType,
        recordId: id,
        fieldId: id,
        fieldKey,
        action: 'FIELD_CREATED',
        previousValue: null,
        newValue: created,
      });

      return created;
    });
  }

  static async updateDefinition(user: SecurityUserContext, fieldId: string, payload: any): Promise<CustomFieldDefinition> {
    requireDbOnline('customFields.updateDefinition');
    assertAdmin(user);

    return withTenantTx(user.tenantId, async (client) => {
      const existingRes = await client.query(
        `SELECT * FROM custom_field_definitions WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [fieldId, user.tenantId]
      );
      if (existingRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Custom field definition not found.' };
      }
      const prev = mapDefinitionRow(existingRes.rows[0]);

      const nextType = payload.fieldType ? assertValidFieldType(payload.fieldType) : prev.fieldType;
      if (nextType !== prev.fieldType) {
        const valCount = await client.query(
          `SELECT count(*)::int AS cnt FROM custom_field_values WHERE tenant_id = $1 AND field_id = $2`,
          [user.tenantId, fieldId]
        );
        if (valCount.rows[0].cnt > 0) {
          throw {
            status: 409,
            code: 'TYPE_CHANGE_CONFLICT',
            message: 'Cannot change fieldType when existing records already have stored values for this field.',
          };
        }
      }

      const nextRules = payload.validationRules !== undefined
        ? validateValidationRules(payload.validationRules)
        : prev.validationRules;
      const nextOptions = payload.options !== undefined || nextType !== prev.fieldType
        ? validateSelectOptions(nextType, payload.options ?? prev.options)
        : prev.options;

      const nextDef: CustomFieldDefinition = {
        ...prev,
        fieldName: payload.fieldName !== undefined ? String(payload.fieldName).trim() : prev.fieldName,
        description: payload.description !== undefined ? (payload.description ? String(payload.description) : null) : prev.description,
        fieldType: nextType,
        placeholder: payload.placeholder !== undefined ? (payload.placeholder ? String(payload.placeholder) : null) : prev.placeholder,
        defaultValue: payload.defaultValue !== undefined ? payload.defaultValue : prev.defaultValue,
        isRequired: payload.isRequired !== undefined ? Boolean(payload.isRequired) : prev.isRequired,
        isEnabled: payload.isEnabled !== undefined ? Boolean(payload.isEnabled) : prev.isEnabled,
        isArchived: payload.isArchived !== undefined ? Boolean(payload.isArchived) : prev.isArchived,
        displayOrder: payload.displayOrder !== undefined ? Number(payload.displayOrder) : prev.displayOrder,
        sectionName: payload.sectionName !== undefined ? String(payload.sectionName).trim() : prev.sectionName,
        validationRules: nextRules,
        options: nextOptions,
      };

      if (!nextDef.fieldName) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: 'fieldName cannot be empty.' };
      }
      if (nextDef.defaultValue !== null && nextDef.defaultValue !== undefined && nextDef.defaultValue !== '') {
        validateAndNormalizeFieldValue(nextDef, nextDef.defaultValue, false);
      }

      const upd = await client.query(
        `UPDATE custom_field_definitions SET
          field_name = $1,
          description = $2,
          field_type = $3,
          placeholder = $4,
          default_value = $5::jsonb,
          is_required = $6,
          is_enabled = $7,
          is_archived = $8,
          display_order = $9,
          section_name = $10,
          validation_rules = $11::jsonb,
          options = $12::jsonb,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = $13 AND tenant_id = $14
         RETURNING *`,
        [
          nextDef.fieldName,
          nextDef.description,
          nextDef.fieldType,
          nextDef.placeholder,
          nextDef.defaultValue !== null && nextDef.defaultValue !== undefined ? JSON.stringify(nextDef.defaultValue) : null,
          nextDef.isRequired,
          nextDef.isEnabled,
          nextDef.isArchived,
          nextDef.displayOrder,
          nextDef.sectionName,
          JSON.stringify(nextRules),
          JSON.stringify(nextOptions),
          fieldId,
          user.tenantId,
        ]
      );

      const updated = mapDefinitionRow(upd.rows[0]);
      const action = prev.isEnabled && !updated.isEnabled
        ? 'FIELD_DEACTIVATED'
        : !prev.isArchived && updated.isArchived
        ? 'FIELD_ARCHIVED'
        : 'FIELD_UPDATED';

      await writeAuditLog(client, user, {
        entityType: updated.entityType,
        recordId: fieldId,
        fieldId,
        fieldKey: updated.fieldKey,
        action,
        previousValue: prev,
        newValue: updated,
      });

      return updated;
    });
  }

  static async archiveOrDeleteDefinition(user: SecurityUserContext, fieldId: string) {
    requireDbOnline('customFields.archiveOrDeleteDefinition');
    assertAdmin(user);

    return withTenantTx(user.tenantId, async (client) => {
      const existingRes = await client.query(
        `SELECT * FROM custom_field_definitions WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [fieldId, user.tenantId]
      );
      if (existingRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Custom field definition not found.' };
      }
      const def = mapDefinitionRow(existingRes.rows[0]);

      const valCount = await client.query(
        `SELECT count(*)::int AS cnt FROM custom_field_values WHERE tenant_id = $1 AND field_id = $2`,
        [user.tenantId, fieldId]
      );

      if (valCount.rows[0].cnt > 0) {
        // Soft-archive to preserve historical data
        const upd = await client.query(
          `UPDATE custom_field_definitions SET is_archived = true, is_enabled = false, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1 AND tenant_id = $2 RETURNING *`,
          [fieldId, user.tenantId]
        );
        const archived = mapDefinitionRow(upd.rows[0]);
        await writeAuditLog(client, user, {
          entityType: def.entityType,
          recordId: fieldId,
          fieldId,
          fieldKey: def.fieldKey,
          action: 'FIELD_ARCHIVED',
          previousValue: def,
          newValue: archived,
        });
        return { mode: 'archived', historicalValuesPreserved: valCount.rows[0].cnt, field: archived };
      }

      await client.query(`DELETE FROM custom_field_definitions WHERE id = $1 AND tenant_id = $2`, [fieldId, user.tenantId]);
      await writeAuditLog(client, user, {
        entityType: def.entityType,
        recordId: fieldId,
        fieldId,
        fieldKey: def.fieldKey,
        action: 'FIELD_DELETED',
        previousValue: def,
        newValue: null,
      });
      return { mode: 'deleted', historicalValuesPreserved: 0, id: fieldId };
    });
  }

  static async getPermissions(user: SecurityUserContext, entityType?: string) {
    requireDbOnline('customFields.getPermissions');
    assertAdmin(user);
    const validEntity = entityType ? assertValidEntityType(entityType) : null;

    return withTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let sql = `
        SELECT p.id, p.field_id AS "fieldId", p.role_name AS "roleName", p.access_level AS "accessLevel",
               d.entity_type AS "entityType", d.field_key AS "fieldKey", d.field_name AS "fieldName"
        FROM custom_field_permissions p
        JOIN custom_field_definitions d ON d.id = p.field_id
        WHERE p.tenant_id = $1 AND d.is_archived = false
      `;
      if (validEntity) {
        params.push(validEntity);
        sql += ` AND d.entity_type = $${params.length}`;
      }
      sql += ` ORDER BY d.display_order ASC, p.role_name ASC`;
      const res = await client.query(sql, params);
      return res.rows;
    });
  }

  static async updateFieldPermissions(
    user: SecurityUserContext,
    fieldId: string,
    permissions: { roleName: string; accessLevel: FieldAccessLevel }[]
  ) {
    requireDbOnline('customFields.updateFieldPermissions');
    assertAdmin(user);
    if (!Array.isArray(permissions) || permissions.length === 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'permissions array is required.' };
    }

    return withTenantTx(user.tenantId, async (client) => {
      const defRes = await client.query(
        `SELECT * FROM custom_field_definitions WHERE id = $1 AND tenant_id = $2`,
        [fieldId, user.tenantId]
      );
      if (defRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Custom field definition not found.' };
      }
      const def = mapDefinitionRow(defRes.rows[0]);

      const prevRes = await client.query(
        `SELECT role_name, access_level FROM custom_field_permissions WHERE tenant_id = $1 AND field_id = $2`,
        [user.tenantId, fieldId]
      );

      for (const item of permissions) {
        if (!ALL_CRM_ROLES.includes(item.roleName)) {
          throw { status: 400, code: 'INVALID_ROLE', message: `Unknown role "${item.roleName}".` };
        }
        if (!VALID_ACCESS_LEVELS.includes(item.accessLevel)) {
          throw { status: 400, code: 'INVALID_ACCESS_LEVEL', message: `Invalid accessLevel "${item.accessLevel}".` };
        }
        await client.query(
          `INSERT INTO custom_field_permissions (id, tenant_id, field_id, role_name, access_level, updated_by, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
           ON CONFLICT (tenant_id, field_id, role_name)
           DO UPDATE SET access_level = EXCLUDED.access_level, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP`,
          [`cfp-${crypto.randomUUID().slice(0, 12)}`, user.tenantId, fieldId, item.roleName, item.accessLevel, user.id]
        );
      }

      const nextRes = await client.query(
        `SELECT role_name AS "roleName", access_level AS "accessLevel"
         FROM custom_field_permissions WHERE tenant_id = $1 AND field_id = $2 ORDER BY role_name ASC`,
        [user.tenantId, fieldId]
      );

      await writeAuditLog(client, user, {
        entityType: def.entityType,
        recordId: fieldId,
        fieldId,
        fieldKey: def.fieldKey,
        action: 'FIELD_PERMISSIONS_UPDATED',
        previousValue: prevRes.rows,
        newValue: nextRes.rows,
      });

      return nextRes.rows;
    });
  }

  static async getRecordCustomFields(
    user: SecurityUserContext,
    entityType: EntityType,
    entityId: string
  ): Promise<{ values: Record<string, any>; fields: (CustomFieldDefinition & { accessLevel: FieldAccessLevel; value: any })[] }> {
    requireDbOnline('customFields.getRecordCustomFields');
    assertValidEntityType(entityType);

    return withTenantTx(user.tenantId, async (client) => {
      const accessMap = await this.resolveRoleAccessMap(client, user.tenantId, entityType, user.role);
      const defsRes = await client.query(
        `SELECT * FROM custom_field_definitions
         WHERE tenant_id = $1 AND entity_type = $2 AND is_archived = false AND is_enabled = true
         ORDER BY display_order ASC, created_at ASC`,
        [user.tenantId, entityType]
      );
      const valsRes = await client.query(
        `SELECT * FROM custom_field_values WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3`,
        [user.tenantId, entityType, entityId]
      );
      const valByField = new Map<string, any>();
      for (const v of valsRes.rows) {
        valByField.set(v.field_id, v);
      }

      const values: Record<string, any> = {};
      const fields: (CustomFieldDefinition & { accessLevel: FieldAccessLevel; value: any })[] = [];

      for (const row of defsRes.rows) {
        const def = mapDefinitionRow(row);
        const access = accessMap.get(def.id) || (user.role === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE');
        if (access === 'HIDDEN') continue;
        const valRow = valByField.get(def.id);
        const val = valRow ? extractTypedRawValue(def, valRow) : (def.defaultValue ?? null);
        values[def.fieldKey] = val;
        fields.push({ ...def, accessLevel: access, value: val });
      }

      return { values, fields };
    });
  }

  static async getRecordsCustomFieldsBatch(
    user: SecurityUserContext,
    entityType: EntityType,
    entityIds: string[]
  ): Promise<Record<string, Record<string, any>>> {
    if (entityIds.length === 0) return {};
    requireDbOnline('customFields.getRecordsCustomFieldsBatch');
    assertValidEntityType(entityType);

    return withTenantTx(user.tenantId, async (client) => {
      const accessMap = await this.resolveRoleAccessMap(client, user.tenantId, entityType, user.role);
      const defsRes = await client.query(
        `SELECT * FROM custom_field_definitions
         WHERE tenant_id = $1 AND entity_type = $2 AND is_archived = false AND is_enabled = true`,
        [user.tenantId, entityType]
      );
      const visibleDefs = new Map<string, CustomFieldDefinition>();
      for (const row of defsRes.rows) {
        const def = mapDefinitionRow(row);
        const access = accessMap.get(def.id) || (user.role === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE');
        if (access !== 'HIDDEN') visibleDefs.set(def.id, def);
      }

      const valsRes = await client.query(
        `SELECT * FROM custom_field_values
         WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = ANY($3)`,
        [user.tenantId, entityType, entityIds]
      );

      const out: Record<string, Record<string, any>> = {};
      for (const id of entityIds) out[id] = {};
      for (const v of valsRes.rows) {
        const def = visibleDefs.get(v.field_id);
        if (!def) continue;
        if (!out[v.entity_id]) out[v.entity_id] = {};
        out[v.entity_id][def.fieldKey] = extractTypedRawValue(def, v);
      }
      return out;
    });
  }

  static async upsertRecordCustomFields(
    user: SecurityUserContext,
    entityType: EntityType,
    entityId: string,
    valuesByKey: Record<string, any>,
    options: { isCreate?: boolean; client?: PoolClient } = {}
  ): Promise<Record<string, any>> {
    requireDbOnline('customFields.upsertRecordCustomFields');
    assertValidEntityType(entityType);
    if (!valuesByKey || typeof valuesByKey !== 'object' || Array.isArray(valuesByKey)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'customFields must be a key-value object.' };
    }

    const executeInTx = async (client: PoolClient): Promise<Record<string, any>> => {
      const accessMap = await this.resolveRoleAccessMap(client, user.tenantId, entityType, user.role);
      const defsRes = await client.query(
        `SELECT * FROM custom_field_definitions
         WHERE tenant_id = $1 AND entity_type = $2 AND is_archived = false AND is_enabled = true
         ORDER BY display_order ASC`,
        [user.tenantId, entityType]
      );
      const defs = defsRes.rows.map(mapDefinitionRow);
      const defByKey = new Map<string, CustomFieldDefinition>(defs.map((d) => [d.fieldKey, d]));

      // Reject unknown keys (mass-assignment protection) or unauthorized field writes
      for (const key of Object.keys(valuesByKey)) {
        const def = defByKey.get(key);
        if (!def) {
          throw {
            status: 400,
            code: 'UNKNOWN_CUSTOM_FIELD',
            message: `Custom field "${key}" is not defined or is disabled/archived for ${entityType}.`,
          };
        }
        const access = accessMap.get(def.id) || (user.role === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE');
        if (access === 'HIDDEN' || access === 'READ_ONLY') {
          throw {
            status: 403,
            code: 'FIELD_PERMISSION_DENIED',
            message: `Role "${user.role}" cannot modify ${access.toLowerCase()} field "${def.fieldKey}".`,
          };
        }
      }

      const existingRes = await client.query(
        `SELECT * FROM custom_field_values WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3`,
        [user.tenantId, entityType, entityId]
      );
      const existingByField = new Map<string, any>(existingRes.rows.map((r) => [r.field_id, r]));

      // Validate required fields on create (for EDITABLE fields) + all submitted fields
      for (const def of defs) {
        const access = accessMap.get(def.id) || (user.role === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE');
        if (access !== 'EDITABLE') continue;

        const hasKey = Object.prototype.hasOwnProperty.call(valuesByKey, def.fieldKey);
        if (!hasKey && !options.isCreate) continue;

        const rawInput = hasKey ? valuesByKey[def.fieldKey] : (def.defaultValue ?? null);
        const normalized = validateAndNormalizeFieldValue(def, rawInput, true);
        const prevRow = existingByField.get(def.id);
        const prevVal = prevRow ? extractTypedRawValue(def, prevRow) : null;

        if (normalized.isEmpty) {
          if (prevRow) {
            await client.query(
              `DELETE FROM custom_field_values WHERE id = $1 AND tenant_id = $2`,
              [prevRow.id, user.tenantId]
            );
          }
        } else {
          await client.query(
            `INSERT INTO custom_field_values (
              id, tenant_id, entity_type, entity_id, field_id,
              value_text, value_number, value_boolean, value_date, value_json, updated_by
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11)
            ON CONFLICT (tenant_id, entity_type, entity_id, field_id)
            DO UPDATE SET
              value_text = EXCLUDED.value_text,
              value_number = EXCLUDED.value_number,
              value_boolean = EXCLUDED.value_boolean,
              value_date = EXCLUDED.value_date,
              value_json = EXCLUDED.value_json,
              updated_by = EXCLUDED.updated_by,
              updated_at = CURRENT_TIMESTAMP`,
            [
              `cfv-${crypto.randomUUID().slice(0, 12)}`,
              user.tenantId,
              entityType,
              entityId,
              def.id,
              normalized.valueText,
              normalized.valueNumber,
              normalized.valueBoolean,
              normalized.valueDate,
              normalized.valueJson !== null ? JSON.stringify(normalized.valueJson) : null,
              user.id,
            ]
          );
        }

        if (JSON.stringify(prevVal) !== JSON.stringify(normalized.rawValue)) {
          await writeAuditLog(client, user, {
            entityType,
            recordId: entityId,
            fieldId: def.id,
            fieldKey: def.fieldKey,
            action: 'VALUE_UPDATED',
            previousValue: prevVal,
            newValue: normalized.rawValue,
          });
        }
      }

      const finalRes = await client.query(
        `SELECT * FROM custom_field_values WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3`,
        [user.tenantId, entityType, entityId]
      );
      const out: Record<string, any> = {};
      for (const def of defs) {
        const access = accessMap.get(def.id) || (user.role === UserRole.CUSTOMER ? 'HIDDEN' : 'EDITABLE');
        if (access === 'HIDDEN') continue;
        const r = finalRes.rows.find((x) => x.field_id === def.id);
        out[def.fieldKey] = r ? extractTypedRawValue(def, r) : (def.defaultValue ?? null);
      }
      return out;
    };

    if (options.client) {
      return executeInTx(options.client);
    }
    return withTenantTx(user.tenantId, executeInTx);
  }

  static async getFormLayout(user: SecurityUserContext, entityType: string) {
    requireDbOnline('customFields.getFormLayout');
    const validEntity = assertValidEntityType(entityType);

    return withTenantTx(user.tenantId, async (client) => {
      const res = await client.query(
        `SELECT layout_config AS "layoutConfig", updated_by AS "updatedBy", updated_at AS "updatedAt"
         FROM custom_field_form_layouts WHERE tenant_id = $1 AND entity_type = $2`,
        [user.tenantId, validEntity]
      );
      return res.rows[0] || { layoutConfig: { sections: [] }, updatedBy: null, updatedAt: null };
    });
  }

  static async saveFormLayout(user: SecurityUserContext, entityType: string, payload: any) {
    requireDbOnline('customFields.saveFormLayout');
    assertAdmin(user);
    const validEntity = assertValidEntityType(entityType);

    const fieldOrders: { id: string; displayOrder: number; sectionName?: string }[] = Array.isArray(payload.fieldOrders)
      ? payload.fieldOrders
      : [];
    const layoutConfig = payload.layoutConfig && typeof payload.layoutConfig === 'object' ? payload.layoutConfig : { sections: [] };

    return withTenantTx(user.tenantId, async (client) => {
      for (const fo of fieldOrders) {
        await client.query(
          `UPDATE custom_field_definitions
           SET display_order = $1, section_name = COALESCE($2, section_name), updated_at = CURRENT_TIMESTAMP
           WHERE id = $3 AND tenant_id = $4 AND entity_type = $5`,
          [Number(fo.displayOrder || 0), fo.sectionName || null, fo.id, user.tenantId, validEntity]
        );
      }

      const up = await client.query(
        `INSERT INTO custom_field_form_layouts (id, tenant_id, entity_type, layout_config, updated_by, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5, CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id, entity_type)
         DO UPDATE SET layout_config = EXCLUDED.layout_config, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP
         RETURNING layout_config AS "layoutConfig", updated_by AS "updatedBy", updated_at AS "updatedAt"`,
        [`cfl-${crypto.randomUUID().slice(0, 12)}`, user.tenantId, validEntity, JSON.stringify(layoutConfig), user.id]
      );

      await writeAuditLog(client, user, {
        entityType: validEntity,
        recordId: validEntity,
        action: 'FORM_LAYOUT_UPDATED',
        newValue: { fieldOrders, layoutConfig },
      });

      return up.rows[0];
    });
  }

  static async getAuditLogs(
    user: SecurityUserContext,
    filter: { entityType?: string; recordId?: string; limit?: number } = {}
  ) {
    requireDbOnline('customFields.getAuditLogs');
    assertInternalUser(user);

    const limit = Math.min(200, Math.max(1, Number(filter.limit || 50)));
    return withTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let sql = `SELECT * FROM custom_field_audit_logs WHERE tenant_id = $1`;
      if (filter.entityType) {
        params.push(assertValidEntityType(filter.entityType));
        sql += ` AND entity_type = $${params.length}`;
      }
      if (filter.recordId) {
        params.push(filter.recordId);
        sql += ` AND record_id = $${params.length}`;
      }
      params.push(limit);
      sql += ` ORDER BY created_at DESC LIMIT $${params.length}`;

      const res = await client.query(sql, params);

      // Redact values for fields that are HIDDEN from the caller's role
      const hiddenRes = await client.query(
        `SELECT field_id FROM custom_field_permissions
         WHERE tenant_id = $1 AND role_name = $2 AND access_level = 'HIDDEN'`,
        [user.tenantId, user.role]
      );
      const hiddenIds = new Set(hiddenRes.rows.map((r) => r.field_id));

      return res.rows.map((r) => {
        const isHidden = r.field_id && hiddenIds.has(r.field_id);
        return {
          id: r.id,
          tenantId: r.tenant_id,
          actorId: r.actor_id,
          actorName: r.actor_name,
          actorRole: r.actor_role,
          entityType: r.entity_type,
          recordId: r.record_id,
          fieldId: r.field_id,
          fieldKey: isHidden ? '[RESTRICTED]' : r.field_key,
          action: r.action,
          previousValue: isHidden ? '[REDACTED]' : r.previous_value,
          newValue: isHidden ? '[REDACTED]' : r.new_value,
          createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
        };
      });
    });
  }
}
