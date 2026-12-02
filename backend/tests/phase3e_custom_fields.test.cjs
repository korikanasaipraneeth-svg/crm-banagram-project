const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../../backend/.env') });

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) {
    console.log(`[PASS] ${msg}`);
    passed++;
  } else {
    console.error(`[FAIL] ${msg}`);
    failed++;
  }
}

async function api(method, urlPath, token, body) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

async function login(email) {
  const res = await api('POST', '/api/v1/auth/login', null, { email, password: 'Password123!' });
  if (res.status !== 200 || !res.data?.token) {
    throw new Error(`Login failed for ${email}: ${res.status}`);
  }
  return res.data.token;
}

async function run() {
  console.log('=== PHASE 3E CUSTOM FIELDS, PERMISSIONS & SAVED VIEWS ACCEPTANCE ===');
  const createdFieldIds = [];
  const createdViewIds = [];
  let createdLeadId = null;

  try {
    // 1. RLS & FORCE RLS verification on all 6 Phase 3E tables
    const rlsRes = await pool.query(`
      SELECT c.relname, c.relrowsecurity AS rls, c.relforcerowsecurity AS force_rls
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname IN (
        'custom_field_definitions','custom_field_permissions','custom_field_values',
        'custom_field_form_layouts','saved_views','custom_field_audit_logs'
      )
    `);
    assert(
      rlsRes.rows.length === 6 && rlsRes.rows.every((r) => r.rls && r.force_rls),
      'RLS & FORCE RLS enforced on all 6 Phase 3E tables'
    );

    // Missing/cross-tenant arsp_user DB isolation
    const emptyRes = await pool.query(`SELECT count(*)::int AS c FROM custom_field_definitions`);
    assert(emptyRes.rows[0].c === 0, 'Missing tenant context SELECT on custom_field_definitions returns 0 rows');

    let insertBlocked = false;
    try {
      await pool.query(
        `INSERT INTO custom_field_definitions (id, tenant_id, entity_type, field_key, field_name, field_type)
         VALUES ('cf-bad-1', 'tenant-acme', 'lead', 'bad_k', 'Bad', 'text')`
      );
    } catch (e) {
      insertBlocked = e.code === '42501';
    }
    assert(insertBlocked, 'Missing tenant context INSERT on custom_field_definitions blocked with 42501');

    // 2. Authenticate Personas
    const orgAdminTok = await login('arthur.p@acme.com');
    const mgrTok = await login('sales.mgr@acme.com');
    const execTok = await login('sales.exec@acme.com');
    const custTok = await login('rachel.green@vertextech.com');
    const otherTenantTok = await login('test.user.123@example.com');

    // 3. RBAC: Non-admin blocked from creating definitions
    const execCreate = await api('POST', '/api/v1/custom-fields/definitions', execTok, {
      entityType: 'lead', fieldName: 'Blocked Field', fieldKey: 'blocked_field', fieldType: 'text',
    });
    assert(execCreate.status === 403, 'Sales Executive blocked from creating custom field definitions (403)');

    const custCreate = await api('POST', '/api/v1/custom-fields/definitions', custTok, {
      entityType: 'lead', fieldName: 'Blocked Cust', fieldKey: 'blocked_cust', fieldType: 'text',
    });
    assert(custCreate.status === 403, 'Customer blocked from creating custom field definitions (403)');

    // 4. Reserved key, invalid type, duplicate key checks
    const reservedRes = await api('POST', '/api/v1/custom-fields/definitions', orgAdminTok, {
      entityType: 'lead', fieldName: 'Email', fieldKey: 'email', fieldType: 'text',
    });
    assert(reservedRes.status === 400 && reservedRes.data?.code === 'RESERVED_FIELD_KEY', 'Reserved system field key rejected (400)');

    const invalidTypeRes = await api('POST', '/api/v1/custom-fields/definitions', orgAdminTok, {
      entityType: 'lead', fieldName: 'Weird', fieldKey: 'weird_type', fieldType: 'binary_blob',
    });
    assert(invalidTypeRes.status === 400 && invalidTypeRes.data?.code === 'INVALID_FIELD_TYPE', 'Invalid fieldType rejected (400)');

    // 5. Create all 13 field types across Lead, Contact, Customer, Deal
    const suffix = Date.now().toString(36);
    const defsToCreate = [
      { entityType: 'lead', fieldName: 'Text Note', fieldKey: `txt_${suffix}`, fieldType: 'text', validationRules: { minLength: 2, maxLength: 50 }, isRequired: true },
      { entityType: 'lead', fieldName: 'Bio Area', fieldKey: `area_${suffix}`, fieldType: 'textarea' },
      { entityType: 'lead', fieldName: 'Seats', fieldKey: `num_${suffix}`, fieldType: 'number', validationRules: { min: 1, max: 1000 } },
      { entityType: 'lead', fieldName: 'Discount Rate', fieldKey: `dec_${suffix}`, fieldType: 'decimal' },
      { entityType: 'lead', fieldName: 'Est Budget', fieldKey: `cur_${suffix}`, fieldType: 'currency', defaultValue: 5000 },
      { entityType: 'lead', fieldName: 'Target Date', fieldKey: `dt_${suffix}`, fieldType: 'date' },
      { entityType: 'lead', fieldName: 'Demo At', fieldKey: `dtm_${suffix}`, fieldType: 'datetime' },
      { entityType: 'lead', fieldName: 'NDA Signed', fieldKey: `bool_${suffix}`, fieldType: 'boolean' },
      { entityType: 'lead', fieldName: 'Region Tier', fieldKey: `ssel_${suffix}`, fieldType: 'single_select', options: [{ value: 'na', label: 'NA' }, { value: 'emea', label: 'EMEA' }] },
      { entityType: 'lead', fieldName: 'Interests', fieldKey: `msel_${suffix}`, fieldType: 'multi_select', options: [{ value: 'ai', label: 'AI' }, { value: 'crm', label: 'CRM' }] },
      { entityType: 'lead', fieldName: 'Alt Email', fieldKey: `eml_${suffix}`, fieldType: 'email' },
      { entityType: 'lead', fieldName: 'Direct Phone', fieldKey: `phn_${suffix}`, fieldType: 'phone' },
      { entityType: 'lead', fieldName: 'LinkedIn', fieldKey: `url_${suffix}`, fieldType: 'url' },
      { entityType: 'contact', fieldName: 'Badge ID', fieldKey: `badge_${suffix}`, fieldType: 'text' },
      { entityType: 'customer', fieldName: 'ERP Code', fieldKey: `erp_${suffix}`, fieldType: 'text' },
      { entityType: 'deal', fieldName: 'Partner Margin', fieldKey: `margin_${suffix}`, fieldType: 'currency' },
    ];

    const keyToId = {};
    for (const d of defsToCreate) {
      const r = await api('POST', '/api/v1/custom-fields/definitions', orgAdminTok, d);
      if (r.status !== 201) throw new Error(`Failed creating ${d.fieldKey}: ${JSON.stringify(r.data)}`);
      createdFieldIds.push(r.data.data.id);
      keyToId[d.fieldKey] = r.data.data.id;
    }
    assert(createdFieldIds.length === 16, 'Created all 13 field types + 4 CRM entities cleanly (16 definitions)');

    // Duplicate key check
    const dupRes = await api('POST', '/api/v1/custom-fields/definitions', orgAdminTok, defsToCreate[0]);
    assert(dupRes.status === 409 && dupRes.data?.code === 'DUPLICATE_FIELD_KEY', 'Duplicate fieldKey rejected (409)');

    // 6. Role-based permissions: HIDDEN & READ_ONLY for Sales Executive
    const hiddenKey = `cur_${suffix}`;
    const roKey = `num_${suffix}`;
    await api('PUT', `/api/v1/custom-fields/permissions/${keyToId[hiddenKey]}`, orgAdminTok, {
      permissions: [{ roleName: 'Sales Executive', accessLevel: 'HIDDEN' }],
    });
    await api('PUT', `/api/v1/custom-fields/permissions/${keyToId[roKey]}`, orgAdminTok, {
      permissions: [{ roleName: 'Sales Executive', accessLevel: 'READ_ONLY' }],
    });

    // 7. Create Lead with customFields (required + validation checks)
    const missingReqLead = await api('POST', '/api/v1/leads', orgAdminTok, {
      name: 'Req Fail Lead', email: `reqfail_${suffix}@acme.com`, company: 'ReqCo',
      customFields: {},
    });
    assert(missingReqLead.status === 400 && missingReqLead.data?.code === 'REQUIRED_CUSTOM_FIELD', 'Missing required custom field rejected on backend (400)');

    const badEmailLead = await api('POST', '/api/v1/leads', orgAdminTok, {
      name: 'Bad CF Lead', email: `badcf_${suffix}@acme.com`, company: 'BadCo',
      customFields: { [`txt_${suffix}`]: 'Valid', [`eml_${suffix}`]: 'not-an-email' },
    });
    assert(badEmailLead.status === 400, 'Invalid email custom field rejected on backend (400)');

    const goodLead = await api('POST', '/api/v1/leads', orgAdminTok, {
      name: 'Phase3E Lead',
      email: `p3e_${suffix}@acme.com`,
      company: 'Phase3E Corp',
      customFields: {
        [`txt_${suffix}`]: 'Enterprise Buyer',
        [`area_${suffix}`]: 'Multi-line\nnotes',
        [`num_${suffix}`]: 42,
        [`dec_${suffix}`]: 12.5,
        [`cur_${suffix}`]: 95000,
        [`dt_${suffix}`]: '2026-12-15',
        [`dtm_${suffix}`]: '2026-12-15T10:30:00.000Z',
        [`bool_${suffix}`]: true,
        [`ssel_${suffix}`]: 'emea',
        [`msel_${suffix}`]: ['ai', 'crm'],
        [`eml_${suffix}`]: 'buyer@phase3e.com',
        [`phn_${suffix}`]: '+1-555-0199',
        [`url_${suffix}`]: 'https://phase3e.example.com',
      },
    });
    assert(goodLead.status === 201 && goodLead.data?.data?.id, 'Lead created with all 13 custom field types');
    createdLeadId = goodLead.data.data.id;

    // 8. Backend permission enforcement on reads & writes
    const execRead = await api('GET', `/api/v1/custom-fields/values/lead/${createdLeadId}`, execTok);
    assert(
      execRead.status === 200 && execRead.data?.data?.values?.[hiddenKey] === undefined && execRead.data?.data?.values?.[roKey] === 42,
      'HIDDEN field stripped and READ_ONLY field readable for Sales Executive'
    );

    const execWriteRo = await api('PUT', `/api/v1/custom-fields/values/lead/${createdLeadId}`, execTok, {
      customFields: { [roKey]: 999 },
    });
    assert(execWriteRo.status === 403 && execWriteRo.data?.code === 'FIELD_PERMISSION_DENIED', 'Direct API write to READ_ONLY field blocked (403)');

    const execWriteHidden = await api('PUT', `/api/v1/custom-fields/values/lead/${createdLeadId}`, execTok, {
      customFields: { [hiddenKey]: 1 },
    });
    assert(execWriteHidden.status === 403 && execWriteHidden.data?.code === 'FIELD_PERMISSION_DENIED', 'Direct API write to HIDDEN field blocked (403)');

    // Type-change conflict & Archive preservation
    const typeChangeRes = await api('PATCH', `/api/v1/custom-fields/definitions/${keyToId[`txt_${suffix}`]}`, orgAdminTok, {
      fieldType: 'number',
    });
    assert(typeChangeRes.status === 409 && typeChangeRes.data?.code === 'TYPE_CHANGE_CONFLICT', 'Changing fieldType with existing values blocked (409)');

    const archRes = await api('DELETE', `/api/v1/custom-fields/definitions/${keyToId[`area_${suffix}`]}`, orgAdminTok);
    assert(archRes.status === 200 && archRes.data?.data?.mode === 'archived' && archRes.data?.data?.historicalValuesPreserved >= 1,
      'Deleting field with values soft-archives and preserves historical data');

    // 9. Saved Views (AND/OR, custom field filter, sorting, private/shared, invalid operator, cross-tenant)
    const viewCreate = await api('POST', '/api/v1/saved-views', orgAdminTok, {
      entityType: 'lead',
      name: `EMEA AI Leads ${suffix}`,
      visibility: 'SHARED',
      filterLogic: 'AND',
      filters: [
        { fieldKey: `ssel_${suffix}`, operator: 'eq', value: 'emea' },
        { fieldKey: `msel_${suffix}`, operator: 'contains', value: 'ai' },
      ],
      sortBy: `num_${suffix}`,
      sortOrder: 'DESC',
    });
    assert(viewCreate.status === 201 && viewCreate.data?.data?.id, 'Created shared saved view with custom field filters');
    createdViewIds.push(viewCreate.data.data.id);

    const viewExec = await api('POST', `/api/v1/saved-views/${viewCreate.data.data.id}/execute`, mgrTok, { page: 1, limit: 10 });
    assert(
      viewExec.status === 200 && viewExec.data?.rows?.some((r) => r.id === createdLeadId),
      'Shared saved view executed and matched Lead by custom fields'
    );

    const badOpExec = await api('POST', '/api/v1/saved-views/execute', orgAdminTok, {
      entityType: 'lead',
      filters: [{ fieldKey: 'name', operator: 'DROP_TABLE', value: 'x' }],
    });
    assert(badOpExec.status === 400, 'Invalid saved view operator rejected (400)');

    const crossViewExec = await api('POST', `/api/v1/saved-views/${viewCreate.data.data.id}/execute`, otherTenantTok, {});
    assert(crossViewExec.status === 404, 'Cross-tenant saved view access blocked by RLS (404)');

    // 10. Audit History & Redaction
    const custAudit = await api('GET', '/api/v1/custom-fields/audit', custTok);
    assert(custAudit.status === 403, 'Customer blocked from custom field audit logs (403)');

    const execAudit = await api('GET', `/api/v1/custom-fields/audit?entityType=lead&recordId=${createdLeadId}`, execTok);
    const hiddenAuditEntry = (execAudit.data?.data || []).find((a) => a.fieldId === keyToId[hiddenKey]);
    assert(
      execAudit.status === 200 && hiddenAuditEntry && hiddenAuditEntry.newValue === '[REDACTED]',
      'Audit log redacts values of HIDDEN fields for unauthorized roles'
    );

    console.log(`\nPHASE 3E ACCEPTANCE SUMMARY: ${passed} passed, ${failed} failed`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    // Cleanup test lead, views, and field definitions as tenant-acme
    const c = await pool.connect();
    try {
      await c.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      if (createdLeadId) {
        await c.query(`DELETE FROM custom_field_values WHERE entity_type = 'lead' AND entity_id = $1`, [createdLeadId]);
        await c.query(`DELETE FROM leads WHERE id = $1`, [createdLeadId]);
      }
      if (createdViewIds.length > 0) {
        await c.query(`DELETE FROM saved_views WHERE id = ANY($1)`, [createdViewIds]);
      }
      if (createdFieldIds.length > 0) {
        await c.query(`DELETE FROM custom_field_values WHERE field_id = ANY($1)`, [createdFieldIds]);
        await c.query(`DELETE FROM custom_field_definitions WHERE id = ANY($1)`, [createdFieldIds]);
      }
    } catch (e) {
      console.warn('Cleanup warning:', e.message);
    } finally {
      c.release();
    }
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
