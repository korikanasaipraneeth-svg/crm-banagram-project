import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Activity,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Layers
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesActivitiesPage: React.FC = () => {
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadActivities = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getActivities();
      setActivities(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, []);

  const exportExcel = () => {
    const headers = ['Actor Rep', 'Action Event', 'Record Type', 'Record Title', 'Team', 'Branch', 'Timestamp'];
    const rows = (activities || []).map((act) => [
      act.actor,
      act.action,
      act.recordType,
      act.recordTitle,
      act.team,
      act.branch,
      act.timestamp
    ]);
    exportToExcel('Sales_Activity_Stream_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Actor', 'Action', 'Record Type', 'Record Title', 'Team', 'Timestamp'];
    const rows = (activities || []).map((act) => [
      act.actor,
      act.action,
      act.recordType,
      act.recordTitle,
      act.team,
      act.timestamp ? new Date(act.timestamp).toLocaleString() : 'N/A'
    ]);
    exportToPdf('Live Activity Monitoring & Stream Report', 'Real-time sales rep activity stream audit', headers, rows, 'Sales_Activities_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Real-time Stream</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Live Activity Monitoring & Stream
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time feed of rep actions, opportunity movements, lead conversions, and quotation changes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadActivities} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh Feed
          </Button>
        </div>
      </div>

      {/* Activity Timeline Stream */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading activities...</div>
        ) : activities.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No activity recorded yet.</div>
        ) : (
          (activities || []).map((act) => (
            <div
              key={act.id}
              className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center justify-between text-xs hover:shadow-sm transition-all shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-brand-blue flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white">{act.actor}</span>
                    <span className="text-slate-500">{act.action}</span>
                    <Badge variant="blue" size="sm">{act.recordType}</Badge>
                  </div>
                  <div className="text-brand-blue dark:text-cyan-400 font-semibold mt-0.5">{act.recordTitle}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Team: {act.team} &bull; Branch: {act.branch}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className="font-mono text-slate-400 text-[11px]">
                  {new Date(act.timestamp).toLocaleTimeString()}
                </span>
                <div className="text-[10px] text-slate-400 font-mono">
                  {new Date(act.timestamp).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
