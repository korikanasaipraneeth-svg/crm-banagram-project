import React, { useEffect, useState } from 'react';
import { BarChart3, Download, Save, Trash2, RefreshCw } from 'lucide-react';
import { reportingApi } from '../../services/phase3cApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { exportToExcel } from '../../utils/exportUtils';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

const GROUP_DIMENSIONS = [
  { value: 'pipeline_stage', label: 'Pipeline Stage' },
  { value: 'salesperson', label: 'Salesperson' },
  { value: 'sales_team', label: 'Sales Team' },
  { value: 'lead_source', label: 'Lead Source' },
  { value: 'creation_month', label: 'Creation Month' },
  { value: 'closing_month', label: 'Closing Month' },
  { value: 'lost_reason', label: 'Lost Reason' },
  { value: 'deal_status', label: 'Deal / Lead Status' },
  { value: 'revenue_range', label: 'Revenue / Score Range' },
];

export const PivotReportingPanel: React.FC = () => {
  const { currentUser } = useAuth();
  const [dataset, setDataset] = useState<'deals' | 'leads'>('deals');
  const [groupBy, setGroupBy] = useState('pipeline_stage');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<any>(null);
  const [savedReports, setSavedReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveName, setSaveName] = useState('');
  const [isShared, setIsShared] = useState(false);

  const canShare = ['Platform Admin', 'Org Admin', 'Regional Manager', 'Department Head', 'Sales Manager', 'Team Lead'].includes(currentUser?.role || '');

  const runReport = async (targetPage = page) => {
    setLoading(true);
    try {
      const filters: Record<string, any> = {};
      if (dateFrom) filters.dateFrom = new Date(dateFrom).toISOString();
      if (dateTo) filters.dateTo = new Date(dateTo).toISOString();
      const [rptRes, savedRes] = await Promise.all([
        reportingApi.runPivot({ dataset, groupBy, filters, page: targetPage, limit: 15 }),
        reportingApi.listSaved(),
      ]);
      setResult(rptRes.data);
      setSavedReports(savedRes.data || []);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to run report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    runReport(1);
  }, [dataset, groupBy]);

  const handleExportCsv = async () => {
    try {
      const filters: Record<string, any> = {};
      if (dateFrom) filters.dateFrom = new Date(dateFrom).toISOString();
      if (dateTo) filters.dateTo = new Date(dateTo).toISOString();
      const blob = await reportingApi.exportCsv({ dataset, groupBy, filters });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arsp_${dataset}_${groupBy}_report.csv`;
      a.click();
      URL.revokeObjectURL(url);
      appToast.success('CSV exported.');
    } catch (err: any) {
      appToast.error(err?.message || 'CSV export failed.');
    }
  };

  const handleExportXlsx = () => {
    if (!result?.groups) return;
    const headers = dataset === 'deals'
      ? ['Group', 'Records', 'Total Revenue ($)', 'Weighted Revenue ($)', 'Avg Deal ($)']
      : ['Group', 'Leads', 'Avg Score', 'Converted'];
    const rows = result.groups.map((g: any) =>
      dataset === 'deals'
        ? [g.groupKey, g.recordCount, g.totalRevenue, g.weightedRevenue, g.avgRevenue]
        : [g.groupKey, g.recordCount, g.avgScore, g.convertedCount]
    );
    exportToExcel(`arsp_${dataset}_${groupBy}_report.xlsx`, headers, rows);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim()) return;
    try {
      await reportingApi.saveReport({ name: saveName, dataset, groupBy, isShared });
      setSaveName('');
      appToast.success('Report saved.');
      runReport(page);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to save report.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select value={dataset} onChange={(e) => setDataset(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle font-semibold">
              <option value="deals">Deals &amp; Revenue</option>
              <option value="leads">Leads &amp; Scoring</option>
            </select>
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle font-semibold">
              {GROUP_DIMENSIONS.map((d) => <option key={d.value} value={d.value}>Group by: {d.label}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
            <Button size="sm" variant="primary" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => runReport(1)}>
              Run Pivot
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportCsv}>CSV</Button>
            <Button size="sm" variant="secondary" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportXlsx}>XLSX</Button>
          </div>
        </div>

        {/* Save Report Bar */}
        <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-border-dark">
          <input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Save this report view as..." className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
          {canShare && (
            <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={isShared} onChange={(e) => setIsShared(e.target.checked)} />
              Share with Team
            </label>
          )}
          <Button type="submit" size="sm" variant="secondary" icon={<Save className="w-3.5 h-3.5" />}>Save View</Button>
        </form>
      </div>

      {/* Pivot Aggregation Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-blue" /> Pivot Summary ({result?.totals?.recordCount || 0} records)
          </h3>
          {dataset === 'deals' && result?.totals && (
            <div className="flex items-center gap-4 text-xs">
              <span>Total: <strong className="text-slate-900 dark:text-white">${Number(result.totals.totalRevenue || 0).toLocaleString()}</strong></span>
              <span>Weighted: <strong className="text-brand-blue">${Number(result.totals.weightedRevenue || 0).toLocaleString()}</strong></span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-6 text-center text-slate-500">Running PostgreSQL pivot aggregation...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] uppercase text-slate-400">
                  <th className="py-2 pr-4">Group</th>
                  <th className="py-2 pr-4">Count</th>
                  {dataset === 'deals' ? (
                    <>
                      <th className="py-2 pr-4">Total Revenue</th>
                      <th className="py-2 pr-4">Weighted Revenue</th>
                      <th className="py-2">Avg Deal</th>
                    </>
                  ) : (
                    <>
                      <th className="py-2 pr-4">Avg Score</th>
                      <th className="py-2">Converted</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark">
                {(result?.groups || []).map((g: any) => (
                  <tr key={g.groupKey} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle">
                    <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">{g.groupKey}</td>
                    <td className="py-2.5 pr-4">{g.recordCount}</td>
                    {dataset === 'deals' ? (
                      <>
                        <td className="py-2.5 pr-4 font-bold">${Number(g.totalRevenue || 0).toLocaleString()}</td>
                        <td className="py-2.5 pr-4 text-brand-blue font-semibold">${Number(g.weightedRevenue || 0).toLocaleString()}</td>
                        <td className="py-2.5">${Number(g.avgRevenue || 0).toLocaleString()}</td>
                      </>
                    ) : (
                      <>
                        <td className="py-2.5 pr-4 font-semibold">{g.avgScore}</td>
                        <td className="py-2.5 text-emerald-600 font-semibold">{g.convertedCount}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {result?.pagination && result.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500">
            <span>Page {result.pagination.page} of {result.pagination.totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => { const p = page - 1; setPage(p); runReport(p); }}>Prev</Button>
              <Button size="sm" variant="secondary" disabled={page >= result.pagination.totalPages} onClick={() => { const p = page + 1; setPage(p); runReport(p); }}>Next</Button>
            </div>
          </div>
        )}
      </div>

      {/* Saved Reports */}
      {savedReports.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-2">
          <h4 className="font-bold text-slate-900 dark:text-white">Saved &amp; Shared Reports ({savedReports.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {savedReports.map((r) => (
              <div key={r.id} className="p-3 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => { setDataset(r.dataset); setGroupBy(r.group_by); }}
                  className="text-left flex-1"
                >
                  <div className="font-bold text-brand-blue hover:underline">{r.name}</div>
                  <div className="text-[11px] text-slate-500">{r.dataset.toUpperCase()} &bull; {r.group_by} &bull; by {r.owner_name}</div>
                </button>
                <div className="flex items-center gap-2">
                  {r.is_shared && <Badge variant="info" size="sm">Shared</Badge>}
                  <button type="button" onClick={async () => { await reportingApi.deleteSaved(r.id); runReport(page); }} className="text-rose-500 hover:text-rose-700 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
