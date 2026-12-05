import React, { useState, useEffect } from 'react';
import { executiveApi, ExecPerformance } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { KPICard } from '../../components/cards/KPICard';
import { TrendingUp, Target, Award, RefreshCw, CheckCircle2, FileBarChart, Settings } from 'lucide-react';
import { SetQuotaModal } from '../../components/crm/SetQuotaModal';
import { useAuth } from '../../context/AuthContext';

export const ExecutivePerformancePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [perf, setPerf] = useState<ExecPerformance | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);
  const [isQuotaModalOpen, setIsQuotaModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadPerf = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getPerformance();
      setPerf(data);
    } catch (err) {
      console.error('Failed to load performance', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPerf();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadPerf();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!perf) return;
    const headers = ['Metric Name', 'Value / Percentage', 'Target / Total', 'Status Note'];
    const rows = [
      ['Month-To-Date Quota', `${perf.quotaPacing?.monthToDatePct || 0}%`, `$${(perf.quotaPacing?.targetArr || 0).toLocaleString()}`, `$${(perf.quotaPacing?.closedArr || 0).toLocaleString()} Closed`],
      ['Deal Win Rate', `${perf.dealWinRate?.winRatePct || 0}%`, `${perf.dealWinRate?.totalDealsHandled || 0} Deals`, `${perf.dealWinRate?.wonDeals || 0} Won`],
      ['Daily Cadence Completion', `${perf.dailyPacing?.completionPct || 0}%`, `${perf.dailyPacing?.callsTarget || 0} Calls Target`, `${perf.dailyPacing?.callsCompleted || 0} Completed`],
    ];
    exportToExcel('Executive_Performance_Metrics.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!perf) return;
    const headers = ['Metric', 'Achieved', 'Target', 'Pacing Status'];
    const rows = [
      ['Month-to-Date Quota', `$${(perf.quotaPacing?.closedArr || 0).toLocaleString()}`, `$${(perf.quotaPacing?.targetArr || 0).toLocaleString()}`, `${perf.quotaPacing?.monthToDatePct || 0}% ON TRACK`],
      ['Deal Win Rate', `${perf.dealWinRate?.wonDeals || 0} Deals Won`, `${perf.dealWinRate?.totalDealsHandled || 0} Total Deals`, `${perf.dealWinRate?.winRatePct || 0}% Win Rate`],
      ['Daily Outreach Calls', `${perf.dailyPacing?.callsCompleted || 0} Calls`, `${perf.dailyPacing?.callsTarget || 0} Target`, `${perf.dailyPacing?.completionPct || 0}% Cadence`],
    ];
    exportToPdf('Executive Quota Attainment & Performance Analytics', `${currentUser?.name || 'Executive'} Sales Pacing & Win Rate Report`, headers, rows, 'Executive_Performance.pdf');
  };

  const handleGenerateReport = () => {
    handleExportPdf();
  };
  const handleSetQuota = () => setIsQuotaModalOpen(true);

  return (
    <div className="space-y-6 text-left pb-16">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Performance Analytics</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Pacing</span>
            {liveSynced && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            My Quota Pacing & Conversion Analytics
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Real-time tracking against your $120,000 monthly ARR quota, demo completion rate, and win probability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="secondary"
            size="sm"
            onClick={handleGenerateReport}
            className="!bg-white/15 !text-white !border-white/30 hover:!bg-white/25 backdrop-blur-sm"
            icon={<FileBarChart className="w-3.5 h-3.5" />}
          >
            Report
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSetQuota}
            className="!bg-white/15 !text-white !border-white/30 hover:!bg-white/25 backdrop-blur-sm"
            icon={<Settings className="w-3.5 h-3.5" />}
          >
            Settings
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadPerf}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {loading && !perf ? (
           <div className="col-span-3 text-center p-8 text-slate-500">Loading performance data...</div>
        ) : (
          <>
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold uppercase tracking-wider">Month-to-Date Quota</span>
                <Badge variant="success" size="xs">ON TRACK</Badge>
              </div>
              <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
                {perf?.quotaPacing?.monthToDatePct || 0}%
              </div>
              <p className="text-xs text-slate-500">
                ${(perf?.quotaPacing?.closedArr || 0).toLocaleString()} Closed of ${(perf?.quotaPacing?.targetArr || 0).toLocaleString()} Target
              </p>
              <div className="w-full bg-slate-100 dark:bg-border-dark h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${perf?.quotaPacing?.monthToDatePct || 0}%` }}
                />
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold uppercase tracking-wider">Deal Win Rate</span>
                <Badge variant="gold" size="xs">Top Decile</Badge>
              </div>
              <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
                {perf?.dealWinRate?.winRatePct || 0}%
              </div>
              <p className="text-xs text-slate-500">
                {perf?.dealWinRate?.wonDeals || 0} deals won out of {perf?.dealWinRate?.totalDealsHandled || 0} closed opportunities
              </p>
              <div className="text-xs text-brand-blue font-semibold">
                ${(perf?.dealWinRate?.pipelineContribution || 0).toLocaleString()} total pipeline generated
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold uppercase tracking-wider">Cadence Completion</span>
                <Badge variant="info" size="xs">Daily Metric</Badge>
              </div>
              <div className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
                {perf?.dailyPacing?.completionPct || 0}%
              </div>
              <p className="text-xs text-slate-500">
                {perf?.dailyPacing?.callsCompleted || 0} of {perf?.dailyPacing?.callsTarget || 0} calls &bull; {perf?.dailyPacing?.demosCompleted || 0} of {perf?.dailyPacing?.demosTarget || 0} demos
              </p>
              <div className="text-xs text-emerald-600 font-semibold">
                {(perf?.dailyPacing?.demosCompleted || 0) >= (perf?.dailyPacing?.demosTarget || 1) ? 'All daily demo targets achieved' : 'Pending demo targets'}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Set Quota Modal */}
      <SetQuotaModal
        isOpen={isQuotaModalOpen}
        onClose={() => setIsQuotaModalOpen(false)}
        onQuotaSet={(newQuota) => {
          showToast(`Performance quota target updated successfully.`);
          loadPerf();
        }}
      />
    </div>
  );
};
export default ExecutivePerformancePage;
