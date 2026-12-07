import React, { useEffect, useState } from 'react';
import {
  Sliders,
  Plus,
  Edit3,
  Archive,
  Shield,
  LayoutList,
  Bookmark,
  History,
  ArrowUp,
  ArrowDown,
  Save,
  X,
  Trash2,
} from 'lucide-react';
import {
  customFieldsApi,
  CustomFieldDefinition,
  CustomFieldType,
  EntityType,
  FieldAccessLevel,
  savedViewsApi,
  SavedView,
} from '../../services/phase3eApi';
import { appToast } from '../../context/ToastContext';

const ENTITIES: { id: EntityType; label: string }[] = [
  { id: 'lead', label: 'Leads' },
  { id: 'contact', label: 'Contacts' },
  { id: 'customer', label: 'Customers' },
  { id: 'deal', label: 'Deals' },
];

const FIELD_TYPES: { id: CustomFieldType; label: string }[] = [
  { id: 'text', label: 'Text' },
  { id: 'textarea', label: 'Textarea' },
  { id: 'number', label: 'Number (Integer)' },
  { id: 'decimal', label: 'Decimal' },
  { id: 'currency', label: 'Currency' },
  { id: 'date', label: 'Date' },
  { id: 'datetime', label: 'DateTime' },
  { id: 'boolean', label: 'Boolean (Yes/No)' },
  { id: 'single_select', label: 'Single Select' },
  { id: 'multi_select', label: 'Multi Select' },
  { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' },
  { id: 'url', label: 'URL' },
];

const CRM_ROLES = [
  'Platform Admin',
  'Organization Admin',
  'Regional Manager',
  'Department Head',
  'Sales Manager',
  'Team Lead',
  'Sales Executive',
  'Business Development Executive',
  'Customer',
];

type ConfigTab = 'fields' | 'permissions' | 'layout' | 'views' | 'audit';

export const CrmConfigurationPage: React.FC = () => {
  const [entityType, setEntityType] = useState<EntityType>('lead');
  const [activeTab, setActiveTab] = useState<ConfigTab>('fields');
  const [fields, setFields] = useState<CustomFieldDefinition[]>([]);
  const [permissionsRows, setPermissionsRows] = useState<any[]>([]);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Field Create/Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingField, setEditingField] = useState<CustomFieldDefinition | null>(null);
  const [formState, setFormState] = useState({
    fieldName: '',
    fieldKey: '',
    fieldType: 'text' as CustomFieldType,
    description: '',
    placeholder: '',
    defaultValue: '',
    isRequired: false,
    isEnabled: true,
    sectionName: 'Custom Information',
    displayOrder: 0,
    min: '',
    max: '',
    minLength: '',
    maxLength: '',
    optionsText: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [defsRes, permsRes, viewsRes, auditRes] = await Promise.all([
        customFieldsApi.listDefinitions(entityType, true),
        customFieldsApi.getPermissions(entityType).catch(() => ({ data: [] })),
        savedViewsApi.list(entityType).catch(() => ({ data: [] })),
        customFieldsApi.getAuditLogs({ entityType, limit: 50 }).catch(() => ({ data: [] })),
      ]);
      setFields(defsRes.data || []);
      setPermissionsRows(permsRes.data || []);
      setSavedViews(viewsRes.data || []);
      setAuditLogs(auditRes.data || []);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to load CRM configuration');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [entityType]);

  const openCreateModal = () => {
    setEditingField(null);
    setFormState({
      fieldName: '',
      fieldKey: '',
      fieldType: 'text',
      description: '',
      placeholder: '',
      defaultValue: '',
      isRequired: false,
      isEnabled: true,
      sectionName: 'Custom Information',
      displayOrder: fields.filter((f) => !f.isArchived).length,
      min: '',
      max: '',
      minLength: '',
      maxLength: '',
      optionsText: '',
    });
    setEditorOpen(true);
  };

  const openEditModal = (f: CustomFieldDefinition) => {
    setEditingField(f);
    setFormState({
      fieldName: f.fieldName,
      fieldKey: f.fieldKey,
      fieldType: f.fieldType,
      description: f.description || '',
      placeholder: f.placeholder || '',
      defaultValue: f.defaultValue !== null && f.defaultValue !== undefined ? String(f.defaultValue) : '',
      isRequired: f.isRequired,
      isEnabled: f.isEnabled,
      sectionName: f.sectionName || 'Custom Information',
      displayOrder: f.displayOrder,
      min: f.validationRules?.min !== undefined ? String(f.validationRules.min) : '',
      max: f.validationRules?.max !== undefined ? String(f.validationRules.max) : '',
      minLength: f.validationRules?.minLength !== undefined ? String(f.validationRules.minLength) : '',
      maxLength: f.validationRules?.maxLength !== undefined ? String(f.validationRules.maxLength) : '',
      optionsText: (f.options || []).map((o) => o.label).join(', '),
    });
    setEditorOpen(true);
  };

  const handleSaveField = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const options =
        formState.fieldType === 'single_select' || formState.fieldType === 'multi_select'
          ? formState.optionsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
              .map((label) => ({ value: label.toLowerCase().replace(/[^a-z0-9]+/g, '_'), label }))
          : [];

      const validationRules: any = {};
      if (formState.min !== '') validationRules.min = Number(formState.min);
      if (formState.max !== '') validationRules.max = Number(formState.max);
      if (formState.minLength !== '') validationRules.minLength = Number(formState.minLength);
      if (formState.maxLength !== '') validationRules.maxLength = Number(formState.maxLength);

      const payload: any = {
        entityType,
        fieldName: formState.fieldName.trim(),
        fieldKey: formState.fieldKey.trim() || undefined,
        fieldType: formState.fieldType,
        description: formState.description.trim() || null,
        placeholder: formState.placeholder.trim() || null,
        defaultValue: formState.defaultValue !== '' ? formState.defaultValue : null,
        isRequired: formState.isRequired,
        isEnabled: formState.isEnabled,
        sectionName: formState.sectionName.trim() || 'Custom Information',
        displayOrder: Number(formState.displayOrder || 0),
        validationRules,
        options,
      };

      if (editingField) {
        await customFieldsApi.updateDefinition(editingField.id, payload);
        appToast.success(`Updated field "${payload.fieldName}"`);
      } else {
        await customFieldsApi.createDefinition(payload);
        appToast.success(`Created field "${payload.fieldName}"`);
      }
      setEditorOpen(false);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to save field');
    }
  };

  const handleToggleEnabled = async (f: CustomFieldDefinition) => {
    try {
      await customFieldsApi.updateDefinition(f.id, { isEnabled: !f.isEnabled });
      appToast.success(`${f.fieldName} ${f.isEnabled ? 'disabled' : 'enabled'}`);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Update failed');
    }
  };

  const handleArchiveField = async (f: CustomFieldDefinition) => {
    try {
      const res = await customFieldsApi.archiveOrDeleteDefinition(f.id);
      appToast.success(res.data?.mode === 'archived' ? `Archived "${f.fieldName}" (historical data preserved)` : `Deleted "${f.fieldName}"`);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Archive failed');
    }
  };

  const handlePermissionChange = async (fieldId: string, roleName: string, accessLevel: FieldAccessLevel) => {
    try {
      await customFieldsApi.updateFieldPermissions(fieldId, [{ roleName, accessLevel }]);
      setPermissionsRows((prev) =>
        prev.map((r) => (r.fieldId === fieldId && r.roleName === roleName ? { ...r, accessLevel } : r))
      );
      appToast.success(`Updated ${roleName} access to ${accessLevel}`);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to update permission');
    }
  };

  const activeFields = fields.filter((f) => !f.isArchived).sort((a, b) => a.displayOrder - b.displayOrder);

  const handleMoveField = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activeFields.length) return;
    const reordered = [...activeFields];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, item);
    const updated = reordered.map((f, i) => ({ ...f, displayOrder: i }));
    setFields([...updated, ...fields.filter((f) => f.isArchived)]);
  };

  const handleSaveLayout = async () => {
    if (activeFields.length === 0) {
      appToast.error('Add at least one custom field before saving the form layout.');
      return;
    }
    try {
      await customFieldsApi.saveFormLayout(entityType, {
        fieldOrders: activeFields.map((f, idx) => ({
          id: f.id,
          displayOrder: idx,
          sectionName: f.sectionName,
        })),
      });
      appToast.success('Form layout saved');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to save layout');
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-500" />
            CRM Configuration & Custom Fields
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure custom fields, role-based field permissions, form layouts, and saved views per entity.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white"
        >
          <Plus className="w-4 h-4" /> New Custom Field
        </button>
      </div>

      {/* Entity Switcher + Config Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {ENTITIES.map((ent) => (
            <button
              key={ent.id}
              type="button"
              onClick={() => setEntityType(ent.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                entityType === ent.id
                  ? 'bg-slate-900 dark:bg-cyan-600 text-white border-slate-900 dark:border-cyan-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {ent.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'fields', label: 'Fields', icon: Sliders },
            { id: 'permissions', label: 'Permissions', icon: Shield },
            { id: 'layout', label: 'Form Layout', icon: LayoutList },
            { id: 'views', label: 'Saved Views', icon: Bookmark },
            { id: 'audit', label: 'Audit History', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ConfigTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg ${
                  activeTab === tab.id
                    ? 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="text-xs text-slate-500 py-4">Loading configuration...</div>
      )}

      {/* TAB 1: CUSTOM FIELDS MANAGEMENT */}
      {!loading && activeTab === 'fields' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase">
              <tr>
                <th className="p-3">Field Name</th>
                <th className="p-3">Key</th>
                <th className="p-3">Type</th>
                <th className="p-3">Section</th>
                <th className="p-3">Required</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {fields.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-400">
                    No custom fields configured for {entityType} yet. Click "New Custom Field" to create one.
                  </td>
                </tr>
              )}
              {fields.map((f) => (
                <tr key={f.id} className={f.isArchived ? 'opacity-50' : ''}>
                  <td className="p-3 font-semibold text-slate-900 dark:text-white">{f.fieldName}</td>
                  <td className="p-3 font-mono text-slate-500">{f.fieldKey}</td>
                  <td className="p-3">{f.fieldType}</td>
                  <td className="p-3">{f.sectionName}</td>
                  <td className="p-3">{f.isRequired ? 'Yes' : 'Optional'}</td>
                  <td className="p-3">
                    {f.isArchived ? (
                      <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600">Archived</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(f)}
                        className={`px-2 py-0.5 rounded font-medium ${
                          f.isEnabled
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {f.isEnabled ? 'Enabled' : 'Disabled'}
                      </button>
                    )}
                  </td>
                  <td className="p-3 text-right space-x-2">
                    {!f.isArchived && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(f)}
                          className="p-1 text-slate-500 hover:text-cyan-600"
                          title="Edit field"
                        >
                          <Edit3 className="w-3.5 h-3.5 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveField(f)}
                          className="p-1 text-slate-500 hover:text-rose-600"
                          title="Archive / Delete field"
                        >
                          <Archive className="w-3.5 h-3.5 inline" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: FIELD PERMISSIONS MATRIX */}
      {!loading && activeTab === 'permissions' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase">
              <tr>
                <th className="p-3">Field</th>
                {CRM_ROLES.map((role) => (
                  <th key={role} className="p-2 text-center whitespace-nowrap">{role}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeFields.length === 0 && (
                <tr>
                  <td colSpan={CRM_ROLES.length + 1} className="p-6 text-center text-slate-400">
                    Create a custom field first to configure role permissions.
                  </td>
                </tr>
              )}
              {activeFields.map((f) => (
                <tr key={f.id}>
                  <td className="p-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {f.fieldName}
                    <div className="text-[10px] font-mono text-slate-400">{f.fieldKey}</div>
                  </td>
                  {CRM_ROLES.map((role) => {
                    const row = permissionsRows.find((p) => p.fieldId === f.id && p.roleName === role);
                    const val: FieldAccessLevel = row?.accessLevel || (role === 'Customer' ? 'HIDDEN' : 'EDITABLE');
                    return (
                      <td key={role} className="p-2 text-center">
                        <select
                          value={val}
                          onChange={(e) => handlePermissionChange(f.id, role, e.target.value as FieldAccessLevel)}
                          className="px-1.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="EDITABLE">Editable</option>
                          <option value="READ_ONLY">Read-Only</option>
                          <option value="HIDDEN">Hidden</option>
                        </select>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: FORM LAYOUT CONFIGURATION */}
      {!loading && activeTab === 'layout' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-500">Order fields and group them into form sections.</p>
            <button
              type="button"
              onClick={handleSaveLayout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600 text-white"
            >
              <Save className="w-3.5 h-3.5" /> Save Layout
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {activeFields.map((f, idx) => (
              <div key={f.id} className="p-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{f.fieldName}</span>
                  <span className="ml-2 text-[11px] font-mono text-slate-400">({f.fieldKey} • {f.fieldType})</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={f.sectionName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFields((prev) => prev.map((x) => (x.id === f.id ? { ...x, sectionName: val } : x)));
                    }}
                    className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveField(idx, -1)}
                    className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === activeFields.length - 1}
                    onClick={() => handleMoveField(idx, 1)}
                    className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SAVED VIEWS MANAGEMENT */}
      {!loading && activeTab === 'views' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase">
              <tr>
                <th className="p-3">View Name</th>
                <th className="p-3">Visibility</th>
                <th className="p-3">Logic</th>
                <th className="p-3">Filters</th>
                <th className="p-3">Owner</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {savedViews.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    No saved views for {entityType}. Create views directly from the CRM list toolbar.
                  </td>
                </tr>
              )}
              {savedViews.map((v) => (
                <tr key={v.id}>
                  <td className="p-3 font-semibold text-slate-900 dark:text-white">{v.name}</td>
                  <td className="p-3">{v.visibility}</td>
                  <td className="p-3">{v.filterLogic}</td>
                  <td className="p-3">{v.filters?.length || 0} condition(s)</td>
                  <td className="p-3">{v.ownerName}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await savedViewsApi.remove(v.id);
                        appToast.success('Saved view deleted');
                        loadAll();
                      }}
                      className="p-1 text-rose-500 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: AUDIT HISTORY */}
      {!loading && activeTab === 'audit' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Field / Record</th>
                <th className="p-3">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 whitespace-nowrap text-slate-500">{new Date(a.createdAt).toLocaleString()}</td>
                  <td className="p-3">{a.actorName} ({a.actorRole})</td>
                  <td className="p-3 font-mono">{a.action}</td>
                  <td className="p-3 font-mono">{a.fieldKey || a.recordId}</td>
                  <td className="p-3 max-w-xs truncate text-slate-500">{JSON.stringify(a.newValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* FIELD CREATION / EDIT MODAL */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingField ? `Edit Field: ${editingField.fieldName}` : `New Custom Field (${entityType})`}
              </h3>
              <button type="button" onClick={() => setEditorOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveField} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Field Name *</label>
                  <input
                    required
                    value={formState.fieldName}
                    onChange={(e) => setFormState({ ...formState, fieldName: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Field Key</label>
                  <input
                    disabled={Boolean(editingField)}
                    value={formState.fieldKey}
                    placeholder="e.g. customer_tier_code (lowercase_snake_case)"
                    pattern="^[a-z0-9_]*$"
                    title="Lowercase letters, numbers, and underscores only"
                    onChange={(e) => setFormState({ ...formState, fieldKey: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Optional; leave blank to auto-generate from Field Name.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Field Type *</label>
                  <select
                    value={formState.fieldType}
                    onChange={(e) => setFormState({ ...formState, fieldType: e.target.value as CustomFieldType })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft.id} value={ft.id}>{ft.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Section</label>
                  <input
                    value={formState.sectionName}
                    onChange={(e) => setFormState({ ...formState, sectionName: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              {(formState.fieldType === 'single_select' || formState.fieldType === 'multi_select') && (
                <div>
                  <label className="block font-medium mb-1">Options (comma-separated) *</label>
                  <input
                    required
                    value={formState.optionsText}
                    placeholder="Enterprise, Mid-Market, SMB"
                    onChange={(e) => setFormState({ ...formState, optionsText: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-medium mb-1">Min Val</label>
                  <input
                    type="number"
                    value={formState.min}
                    onChange={(e) => setFormState({ ...formState, min: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Max Val</label>
                  <input
                    type="number"
                    value={formState.max}
                    onChange={(e) => setFormState({ ...formState, max: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Min Len</label>
                  <input
                    type="number"
                    value={formState.minLength}
                    onChange={(e) => setFormState({ ...formState, minLength: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Max Len</label>
                  <input
                    type="number"
                    value={formState.maxLength}
                    onChange={(e) => setFormState({ ...formState, maxLength: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Placeholder</label>
                  <input
                    value={formState.placeholder}
                    onChange={(e) => setFormState({ ...formState, placeholder: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Default Value</label>
                  <input
                    value={formState.defaultValue}
                    onChange={(e) => setFormState({ ...formState, defaultValue: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isRequired}
                    onChange={(e) => setFormState({ ...formState, isRequired: e.target.checked })}
                  />
                  <span>Required field</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isEnabled}
                    onChange={(e) => setFormState({ ...formState, isEnabled: e.target.checked })}
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                >
                  {editingField ? 'Save Changes' : 'Create Field'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
