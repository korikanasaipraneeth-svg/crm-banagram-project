import React, { useEffect, useState } from 'react';
import { Bookmark, Filter, Plus, Trash2, X, Play } from 'lucide-react';
import {
  customFieldsApi,
  CustomFieldDefinition,
  EntityType,
  savedViewsApi,
  SavedView,
  ViewFilterCondition,
} from '../../services/phase3eApi';
import { appToast } from '../../context/ToastContext';

interface SavedViewsToolbarProps {
  entityType: EntityType;
  standardFields: { key: string; label: string }[];
  onApplyResults: (rows: any[] | null, viewName?: string) => void;
}

export const SavedViewsToolbar: React.FC<SavedViewsToolbarProps> = ({
  entityType,
  standardFields,
  onApplyResults,
}) => {
  const [views, setViews] = useState<SavedView[]>([]);
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>([]);
  const [activeViewId, setActiveViewId] = useState<string>('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [viewName, setViewName] = useState('');
  const [visibility, setVisibility] = useState<'PRIVATE' | 'SHARED'>('PRIVATE');
  const [filterLogic, setFilterLogic] = useState<'AND' | 'OR'>('AND');
  const [filters, setFilters] = useState<ViewFilterCondition[]>([]);
  const [running, setRunning] = useState(false);

  const loadMetadata = async () => {
    try {
      const [vRes, cfRes] = await Promise.all([
        savedViewsApi.list(entityType),
        customFieldsApi.listDefinitions(entityType, false),
      ]);
      setViews(vRes.data || []);
      setCustomFields((cfRes.data || []).filter((f) => f.isEnabled && f.accessLevel !== 'HIDDEN'));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadMetadata();
  }, [entityType]);

  const allFilterFields = [
    ...standardFields,
    ...customFields.map((f) => ({ key: f.fieldKey, label: `${f.fieldName} (Custom)` })),
  ];

  const handleSelectView = async (viewId: string) => {
    setActiveViewId(viewId);
    if (!viewId) {
      onApplyResults(null);
      return;
    }
    setRunning(true);
    try {
      const res = await savedViewsApi.execute({ viewId, page: 1, limit: 50 });
      const v = views.find((x) => x.id === viewId);
      onApplyResults(res.rows || [], v?.name);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to apply saved view');
    } finally {
      setRunning(false);
    }
  };

  const handleRunAdhoc = async () => {
    setRunning(true);
    try {
      const res = await savedViewsApi.execute({
        entityType,
        filterLogic,
        filters,
        page: 1,
        limit: 50,
      });
      onApplyResults(res.rows || [], 'Custom Filter');
    } catch (err: any) {
      appToast.error(err?.message || 'Filter query failed');
    } finally {
      setRunning(false);
    }
  };

  const handleSaveView = async () => {
    if (!viewName.trim()) {
      appToast.error('Enter a name for this saved view');
      return;
    }
    try {
      const created = await savedViewsApi.create({
        entityType,
        name: viewName.trim(),
        visibility,
        filterLogic,
        filters,
      });
      appToast.success(`Saved view "${created.data.name}" created`);
      setViewName('');
      setBuilderOpen(false);
      await loadMetadata();
      handleSelectView(created.data.id);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to save view');
    }
  };

  const handleDeleteView = async (id: string) => {
    try {
      await savedViewsApi.remove(id);
      if (activeViewId === id) {
        setActiveViewId('');
        onApplyResults(null);
      }
      appToast.success('Saved view deleted');
      loadMetadata();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to delete view');
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Bookmark className="w-3.5 h-3.5 text-cyan-500" />
          <span>Saved Views:</span>
        </div>
        <select
          value={activeViewId}
          disabled={running}
          onChange={(e) => handleSelectView(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        >
          <option value="">All Records (Default)</option>
          {views.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.visibility === 'SHARED' ? 'Shared' : 'Private'})
            </option>
          ))}
        </select>

        {activeViewId && (
          <button
            type="button"
            onClick={() => handleDeleteView(activeViewId)}
            title="Delete selected view"
            className="p-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setBuilderOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Filter className="w-3.5 h-3.5" />
          {builderOpen ? 'Close Filter Builder' : 'Custom Filter / Save View'}
        </button>
      </div>

      {builderOpen && (
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Match</span>
              <select
                value={filterLogic}
                onChange={(e) => setFilterLogic(e.target.value as 'AND' | 'OR')}
                className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="AND">ALL conditions (AND)</option>
                <option value="OR">ANY condition (OR)</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                setFilters([
                  ...filters,
                  { fieldKey: allFilterFields[0]?.key || 'name', operator: 'contains', value: '' },
                ])
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800 transition-colors"
            >
              <Plus className="w-3 h-3" /> Add Condition
            </button>
          </div>

          {filters.map((f, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <select
                value={f.fieldKey}
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...f, fieldKey: e.target.value };
                  setFilters(next);
                }}
                className="sm:col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {allFilterFields.map((af) => (
                  <option key={af.key} value={af.key}>{af.label}</option>
                ))}
              </select>
              <select
                value={f.operator}
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...f, operator: e.target.value as any };
                  setFilters(next);
                }}
                className="sm:col-span-3 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="eq">Equals</option>
                <option value="neq">Not Equals</option>
                <option value="contains">Contains</option>
                <option value="gt">Greater Than</option>
                <option value="gte">Greater or Equal</option>
                <option value="lt">Less Than</option>
                <option value="lte">Less or Equal</option>
                <option value="is_empty">Is Empty</option>
                <option value="is_not_empty">Is Not Empty</option>
              </select>
              <input
                type="text"
                value={f.value ?? ''}
                disabled={f.operator === 'is_empty' || f.operator === 'is_not_empty'}
                placeholder="Value..."
                onChange={(e) => {
                  const next = [...filters];
                  next[idx] = { ...f, value: e.target.value };
                  setFilters(next);
                }}
                className="sm:col-span-4 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => setFilters(filters.filter((_, i) => i !== idx))}
                className="sm:col-span-1 p-1 text-slate-400 hover:text-rose-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={viewName}
                onChange={(e) => setViewName(e.target.value)}
                placeholder="Save view as..."
                className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'PRIVATE' | 'SHARED')}
                className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="PRIVATE">Private</option>
                <option value="SHARED">Shared Org View</option>
              </select>
              <button
                type="button"
                onClick={handleSaveView}
                className="px-2.5 py-1 text-xs font-medium rounded bg-slate-800 dark:bg-slate-700 text-white"
              >
                Save View
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFilters([]);
                  setActiveViewId('');
                  setViewName('');
                  setFilterLogic('AND');
                  setBuilderOpen(false);
                  onApplyResults(null);
                  appToast.info('Pipeline filters reset.');
                }}
                className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handleRunAdhoc}
                disabled={running}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded bg-cyan-600 hover:bg-cyan-500 text-white"
              >
                <Play className="w-3 h-3" /> Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
