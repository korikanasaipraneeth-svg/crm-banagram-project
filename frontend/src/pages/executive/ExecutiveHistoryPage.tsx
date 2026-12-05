import React, { useState, useEffect } from 'react';
import { executiveApi, ExecActivity } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { History, RefreshCw, Clock, Activity, CheckCircle2, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveHistoryPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [history, setHistory] = useState<ExecActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getActivityHistory();
      setHistory(data || []);
    } catch (err) {
      console.error('Failed to load history', err);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadHistory();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const data = history || [];
    const headers = ['Subject', 'Entity / Account', 'Outcome', 'Type', 'Timestamp'];
    const rows = data.map(h => [h.subject || 'N/A', h.customerOrLead || 'N/A', h.outcome || 'N/A', h.type || 'N/A', h.timestamp || 'N/A']);
    exportToExcel('Executive_History_Log.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const data = history || [];
    const headers = ['Subject', 'Account/Entity', 'Outcome', 'Type', 'Timestamp'];
    const rows = data.map(h => [h.subject || 'N/A', h.customerOrLead || 'N/A', h.outcome || 'N/A', h.type || 'N/A', h.timestamp || 'N/A']);
    exportToPdf('Executive Activity & Engagement History', 'Chronological Audit Log of Touches and Stage Changes', headers, rows, 'Executive_History.pdf');
  };

  const handleGenerateReport = () => {
    handleExportPdf();
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Audit & Timeline</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Records</span>
            {liveSynced && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Historical Activity & Account Engagement Log
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Chronological audit of touches, stage advancements, and customer interactions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="secondary"
            size="sm"
            onClick={handleGenerateReport}
            className="!bg-white/15 !text-white !border-white/30 hover:!bg-white/25 backdrop-blur-sm"
            icon={<FileText className="w-3.5 h-3.5" />}
          >
            Report
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadHistory}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Timeline */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
          Complete Execution History ({(history || []).length} Entries)
        </h3>

        <div className="space-y-3">
          {(history || []).length === 0 && !loading && (
            <div className="p-8 text-center text-slate-500">No history records found.</div>
          )}
          {(history || []).map(item => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-slate-100 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/40 flex items-start gap-3.5 text-xs hover:border-brand-blue/30 transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center shrink-0 mt-0.5">
                <Activity className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white text-sm">{item.subject || 'Unknown'}</span>
                  <span className="text-[10px] text-slate-400">{item.timestamp || ''}</span>
                </div>
                <div className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">
                  Entity: <strong>{item.customerOrLead || 'Unknown'}</strong> &bull; Result: {item.outcome || 'N/A'}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Actor: {item.userName || currentUser?.name || 'Authenticated User'} &bull; Type: {item.type || 'N/A'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default ExecutiveHistoryPage;
