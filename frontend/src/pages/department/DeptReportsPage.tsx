import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  PieChart,
  BarChart3,
  TrendingUp,
  Award,
  RefreshCw,
  Users,
  Target,
  Eye,
  X,
  Sparkles,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { GenerateReportModal } from '../../components/analytics/GenerateReportModal';

interface SalesGrowthItem {
  month: string;
  revenue: number;
  leads: number;
  deals: number;
}

interface LeadSourceItem {
  source: string;
  rate: number;
  leadsCount?: number;
}

export const DeptReportsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [period, setPeriod] = useState<string>('30d');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [salesGrowth, setSalesGrowth] = useState<SalesGrowthItem[]>([
    { month: '1 Sept', revenue: 210000, leads: 8, deals: 1 },
    { month: '7 Sept', revenue: 0, leads: 0, deals: 0 },
    { month: '13 Sept', revenue: 0, leads: 1, deals: 0 },
    { month: '19 Sept', revenue: 0, leads: 1, deals: 0 },
    { month: '25 Sept', revenue: 750000, leads: 6, deals: 6 }
  ]);
  const [leadSources, setLeadSources] = useState<LeadSourceItem[]>([
    { source: 'Inbound Enterprise Webform', rate: 100, leadsCount: 14 },
    { source: 'Business Development Outreach', rate: 75, leadsCount: 9 },
    { source: 'Website Demo Request', rate: 0, leadsCount: 0 },
    { source: 'Inbound Webform Campaign', rate: 0, leadsCount: 0 },
    { source: 'Outbound Campaign', rate: 0, leadsCount: 0 },
    { source: 'Direct Executive Outreach', rate: 0, leadsCount: 0 }
  ]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingSource, setViewingSource] = useState<LeadSourceItem | null>(null);

  const loadReports = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await departmentApi.getReports(period, deptName, tenantId);
      if (res) {
        if (res.salesGrowth && res.salesGrowth.length > 0) setSalesGrowth(res.salesGrowth);
        if (res.leadConversionSources && res.leadConversionSources.length > 0) setLeadSources(res.leadConversionSources);
      }
    } catch (err: any) {
      console.error(err);
      setError('Failed to load reports data.');
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadReports);

  useEffect(() => {
    loadReports();
  }, [deptName, tenantId, period]);

  const handleExportExcel = () => {
    const headers = ['Time Horizon', 'Attributed Revenue ($)', 'Leads Count', 'Deals Won'];
    const rows = salesGrowth.map(sg => [
      sg.month,
      sg.revenue,
      sg.leads,
      sg.deals
    ]);
    exportToExcel('Department_Reports_Analytics', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Period Horizon', 'Attributed Revenue', 'Leads', 'Deals Won'];
    const rows = salesGrowth.map(sg => [
      sg.month,
      `$${sg.revenue.toLocaleString()}`,
      sg.leads,
      sg.deals
    ]);
    exportToPdf('Department Business Intelligence & Sales Analytics', 'Authoritative record of sales growth trajectories, closed commitments, and lead channel conversion ratios', headers, rows, 'Department_Reports_Analytics');
  };

  const handleGenerateReport = () => {
    setIsReportModalOpen(true);
  };

  return (
    <div className="space-y-8 text-left selection:bg-brand-blue selection:text-white pb-10">
      {/* Header Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-br from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden group">
        <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="gold" size="sm" className="shadow-lg shadow-amber-500/20">Department Business Intelligence</Badge>
            <span className="text-[12px] font-mono text-slate-300 bg-white/10 px-2 py-1 rounded-md backdrop-blur-sm">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-3xl font-black font-heading tracking-tight flex items-center gap-3">
            <PieChart className="w-8 h-8 text-cyan-400 drop-shadow-md" />
            Reports &amp; Analytics Hub
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Department-level sales trajectory, channel conversion attribution, and top rep performance metrics.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-white/10 rounded-xl p-1.5 border border-white/20 text-sm shadow-inner backdrop-blur-sm">
            {['30d', '90d', '1y'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-1.5 rounded-lg font-bold transition-all duration-300 ${
                  period === p ? 'bg-white text-slate-900 shadow-md scale-105' : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>

          <ExportButtons
            onDark
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={salesGrowth.length === 0}
          />

          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerateReport}
            className="shadow-lg shadow-brand-blue/30 hover:shadow-brand-blue/50 transition-all hover:-translate-y-0.5"
            icon={<FileText className="w-4 h-4" />}
          >
            Generate Report
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadReports}
            disabled={isLoading}
            className="text-white hover:bg-white/20 border border-white/30 backdrop-blur-sm transition-all"
            icon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/30 flex items-center gap-2">
          <X className="w-5 h-5" />
          <span className="text-sm font-semibold">{error}</span>
        </div>
      )}

      {/* Grid: Sales Growth & Channel Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sales Growth */}
        <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#0B1628]/80 p-6 shadow-xl backdrop-blur-xl transition-all duration-300 hover:shadow-2xl hover:border-brand-blue/30 group space-y-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-blue" />
            Revenue Growth &amp; Closed Commitments ({period.toUpperCase()})
          </h2>

          <div className="space-y-4">
            {salesGrowth.length === 0 && !isLoading ? (
               <div className="text-center py-10 text-slate-500">No revenue data available.</div>
            ) : salesGrowth.map((sg, idx) => {
              const maxRev = Math.max(...salesGrowth.map(s => s.revenue || 1));
              const pct = Math.round(((sg.revenue || 0) / maxRev) * 100);
              return (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 space-y-2 text-sm transition-all hover:bg-slate-100 dark:hover:bg-slate-800 hover:-translate-y-1 hover:shadow-md cursor-default">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">{sg.month}</span>
                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-lg drop-shadow-sm">
                      ${sg.revenue.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden shadow-inner">
                    <div
                      className="bg-gradient-to-r from-brand-blue to-cyan-400 h-full rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono font-medium">
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5"/> Leads: {sg.leads}</span>
                    <span className="flex items-center gap-1"><Award className="w-3.5 h-3.5"/> Deals: {sg.deals}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lead Sources */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#0B1628]/80 p-6 shadow-xl backdrop-blur-xl transition-all duration-300 hover:shadow-2xl hover:border-emerald-500/30 space-y-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-500" />
            Lead Conversion Sources
          </h2>

          <div className="space-y-4">
             {leadSources.length === 0 && !isLoading ? (
               <div className="text-center py-10 text-slate-500">No source data available.</div>
            ) : leadSources.map((ls, i) => (
              <div
                key={i}
                onClick={() => setViewingSource(ls)}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 space-y-2 text-sm cursor-pointer transition-all hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-brand-blue/50 hover:shadow-lg hover:-translate-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[180px] group-hover:text-brand-blue transition-colors">{ls.source}</span>
                  <span className="font-mono font-black text-brand-blue dark:text-cyan-400">{ls.rate}%</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden shadow-inner">
                  <div
                    className="bg-gradient-to-r from-emerald-400 to-emerald-600 h-full rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${Math.min(ls.rate, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lead Source Detail Modal */}
      {viewingSource && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-700 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400 shadow-sm">
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white font-heading">
                    Channel Intelligence
                  </h3>
                  <span className="text-xs font-mono text-slate-500 bg-slate-200/50 dark:bg-slate-800/50 px-2 py-0.5 rounded mt-1 inline-block">{viewingSource.source}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingSource(null)}
                className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-left">
              <div className="grid grid-cols-2 gap-4 p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-inner">
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider block">Conversion Rate</span>
                  <span className="text-2xl font-black text-brand-blue dark:text-cyan-400 drop-shadow-sm">{viewingSource.rate}%</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider block">Leads Processed</span>
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 drop-shadow-sm">{viewingSource.leadsCount || 14}</span>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setViewingSource(null)}
                  className="w-full justify-center shadow-lg shadow-brand-blue/20 hover:shadow-brand-blue/40 transition-all hover:-translate-y-0.5"
                >
                  Close Analysis
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generate Report Modal */}
      <GenerateReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportData={{ salesGrowth, leadSources }}
        deptName={deptName}
      />
    </div>
  );
};
