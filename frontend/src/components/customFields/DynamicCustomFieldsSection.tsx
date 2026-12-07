import React, { useEffect, useState } from 'react';
import { Lock, Save, Loader2 } from 'lucide-react';
import {
  customFieldsApi,
  CustomFieldDefinition,
  EntityType,
} from '../../services/phase3eApi';
import { appToast } from '../../context/ToastContext';

interface DynamicCustomFieldsSectionProps {
  entityType: EntityType;
  entityId?: string;
  values: Record<string, any>;
  onChange: (nextValues: Record<string, any>) => void;
  showSaveButton?: boolean;
  onSaved?: (savedValues: Record<string, any>) => void;
  compact?: boolean;
}

export const DynamicCustomFieldsSection: React.FC<DynamicCustomFieldsSectionProps> = ({
  entityType,
  entityId,
  values,
  onChange,
  showSaveButton = false,
  onSaved,
  compact = false,
}) => {
  const [fields, setFields] = useState<CustomFieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const load = async () => {
      try {
        if (entityId) {
          const res = await customFieldsApi.getRecordValues(entityType, entityId);
          if (!mounted) return;
          const rawFields = Array.isArray(res.data?.fields) ? res.data.fields : [];
          setFields(rawFields.map((f: any) => ({
            ...f,
            options: Array.isArray(f.options) ? f.options : (typeof f.options === 'string' ? (() => { try { return JSON.parse(f.options); } catch { return []; } })() : []),
          })));
          onChange(res.data?.values && typeof res.data.values === 'object' ? res.data.values : {});
        } else {
          const res = await customFieldsApi.listDefinitions(entityType, false);
          if (!mounted) return;
          const rawList = Array.isArray(res.data) ? res.data : [];
          const active = rawList
            .filter((f) => f.isEnabled && f.accessLevel !== 'HIDDEN')
            .map((f: any) => ({
              ...f,
              options: Array.isArray(f.options) ? f.options : (typeof f.options === 'string' ? (() => { try { return JSON.parse(f.options); } catch { return []; } })() : []),
            }));
          setFields(active);
          const defaults: Record<string, any> = {};
          for (const f of active) {
            if (values[f.fieldKey] !== undefined) {
              defaults[f.fieldKey] = values[f.fieldKey];
            } else if (f.defaultValue !== undefined && f.defaultValue !== null) {
              defaults[f.fieldKey] = f.defaultValue;
            }
          }
          if (Object.keys(defaults).length > 0) {
            onChange({ ...defaults, ...values });
          }
        }
      } catch {
        if (mounted) setFields([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [entityType, entityId]);

  if (loading) {
    return (
      <div className="py-3 text-xs text-slate-400 flex items-center gap-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading custom fields...
      </div>
    );
  }

  if (fields.length === 0) {
    return null;
  }

  const handleFieldChange = (fieldKey: string, val: any) => {
    onChange({ ...values, [fieldKey]: val });
  };

  const handleSave = async () => {
    if (!entityId) return;
    setSaving(true);
    try {
      const editablePayload: Record<string, any> = {};
      for (const f of fields) {
        if (f.accessLevel !== 'READ_ONLY' && f.accessLevel !== 'HIDDEN') {
          editablePayload[f.fieldKey] = values[f.fieldKey] ?? null;
        }
      }
      const res = await customFieldsApi.saveRecordValues(entityType, entityId, editablePayload, false);
      appToast.success('Custom fields saved');
      onSaved?.(res.data);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to save custom fields');
    } finally {
      setSaving(false);
    }
  };

  // Group by sectionName
  const sections = Array.from(new Set(fields.map((f) => f.sectionName || 'Custom Information')));

  const inputClass =
    'w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 disabled:opacity-60 disabled:bg-slate-50 dark:disabled:bg-slate-800/60';

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4 pt-3 border-t border-slate-200 dark:border-slate-700'}>
      {sections.map((section) => {
        const sectionFields = fields
          .filter((f) => (f.sectionName || 'Custom Information') === section)
          .sort((a, b) => a.displayOrder - b.displayOrder);
        return (
          <div key={section} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {section}
              </h4>
              {showSaveButton && entityId && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                  Save Fields
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sectionFields.map((f) => {
                const isReadOnly = f.accessLevel === 'READ_ONLY';
                const val = values[f.fieldKey] ?? '';

                return (
                  <div key={f.id} className={f.fieldType === 'textarea' ? 'md:col-span-2' : ''}>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      <span>{f.fieldName}</span>
                      {f.isRequired && <span className="text-rose-500">*</span>}
                      {isReadOnly && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                          <Lock className="w-2.5 h-2.5" /> Read-only
                        </span>
                      )}
                    </label>

                    {f.fieldType === 'textarea' ? (
                      <textarea
                        rows={2}
                        value={val}
                        disabled={isReadOnly}
                        required={f.isRequired && !isReadOnly}
                        placeholder={f.placeholder || ''}
                        onChange={(e) => handleFieldChange(f.fieldKey, e.target.value)}
                        className={inputClass}
                      />
                    ) : f.fieldType === 'boolean' ? (
                      <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={Boolean(values[f.fieldKey])}
                          disabled={isReadOnly}
                          onChange={(e) => handleFieldChange(f.fieldKey, e.target.checked)}
                          className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                        />
                        <span>{values[f.fieldKey] ? 'Yes' : 'No'}</span>
                      </label>
                    ) : f.fieldType === 'single_select' ? (
                      <select
                        value={val}
                        disabled={isReadOnly}
                        required={f.isRequired && !isReadOnly}
                        onChange={(e) => handleFieldChange(f.fieldKey, e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Select...</option>
                        {(f.options || []).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : f.fieldType === 'multi_select' ? (
                      <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                        {(f.options || []).map((opt) => {
                          const selected = Array.isArray(values[f.fieldKey]) ? values[f.fieldKey] : [];
                          const checked = selected.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={isReadOnly}
                              onClick={() => {
                                const next = checked
                                  ? selected.filter((x: string) => x !== opt.value)
                                  : [...selected, opt.value];
                                handleFieldChange(f.fieldKey, next);
                              }}
                              className={`px-2 py-0.5 text-xs rounded-md border transition-colors ${
                                checked
                                  ? 'bg-cyan-600 text-white border-cyan-600'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              } disabled:opacity-60`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        type={
                          f.fieldType === 'number' || f.fieldType === 'decimal' || f.fieldType === 'currency'
                            ? 'number'
                            : f.fieldType === 'date'
                            ? 'date'
                            : f.fieldType === 'datetime'
                            ? 'datetime-local'
                            : f.fieldType === 'email'
                            ? 'email'
                            : f.fieldType === 'url'
                            ? 'url'
                            : 'text'
                        }
                        step={f.fieldType === 'decimal' || f.fieldType === 'currency' ? '0.01' : undefined}
                        value={
                          f.fieldType === 'datetime' && typeof val === 'string' && val.length >= 16
                            ? val.slice(0, 16)
                            : val
                        }
                        disabled={isReadOnly}
                        required={f.isRequired && !isReadOnly}
                        placeholder={f.placeholder || ''}
                        onChange={(e) => handleFieldChange(f.fieldKey, e.target.value)}
                        className={inputClass}
                      />
                    )}
                    {f.description && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{f.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
