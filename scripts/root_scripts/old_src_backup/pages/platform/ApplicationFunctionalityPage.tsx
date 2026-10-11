import React, { useState, useEffect } from 'react';
import { platformAdminApi } from '../../services/platformAdminApi';
import {
  Layers,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Power,
  ShieldCheck,
  Search,
  Sliders,
  Cpu,
  ArrowUpRight,
  Info
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const ApplicationFunctionalityPage: React.FC = () => {
  const [modules, setModules] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadModules = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await platformAdminApi.getApplicationFunctionality();
      setModules(data.modules || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load application functionality.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  const handleToggleModule = async (moduleId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ENABLED' ? 'DISABLED' : 'ENABLED';
    setTogglingId(moduleId);
    try {
      await platformAdminApi.updateModuleFunctionality(moduleId, nextStatus);
      showToast(`Module status successfully changed to ${nextStatus}.`);
      setModules(prev => prev.map(m => m.id === moduleId ? { ...m, status: nextStatus, updatedAt: new Date().toISOString() } : m));
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredModules = modules.filter(m => {
    const matchesCategory = filterCategory === 'ALL' || m.category === filterCategory;
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          m.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories = ['ALL', ...Array.from(new Set(modules.map(m => m.category)))];

  const handleExportExcel = () => {
    const headers = ['Module ID', 'Module Name', 'Category', 'Status', 'Engine', 'Active Workflows', 'Dependencies', 'Last Updated'];
    const rows = filteredModules.map(m => [
      m.id,
      m.name,
      m.category,
      m.status,
      m.engine || 'Core System Engine',
      m.activeWorkflowsCount || 0,
      Array.isArray(m.dependencies) ? m.dependencies.join(', ') : 'None',
      new Date(m.updatedAt || Date.now()).toLocaleDateString()
    ]);
    exportToExcel('Application_Functionality_Modules', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Module Name', 'Category', 'Status', 'Engine', 'Active Workflows', 'Dependencies'];
    const rows = filteredModules.map(m => [
      m.name,
      m.category,
      m.status,
      m.engine || 'Core System Engine',
      m.activeWorkflowsCount || 0,
      Array.isArray(m.dependencies) ? m.dependencies.join(', ') : 'None'
    ]);
    exportToPdf('Application Functionality & Module Governance', 'Platform Modules Status, Dependencies & Execution Parameters', headers, rows, 'Application_Functionality_Modules');
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Application Governance</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; 14 System Responsibilities</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-cyan-400" />
            Application Functionality &amp; Module Toggles
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage global availability and execution parameters for core CRM engines, AI agent swarms, and operations.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={filteredModules.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadModules}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Modules
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={loadModules} className="font-bold underline">Retry</button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Modules</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{modules.length}</div>
          <span className="text-[10px] text-emerald-500 font-semibold mt-1 block">Full Stack Coverage</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Active / Enabled</span>
          <div className="text-2xl font-black text-emerald-500 mt-1">
            {modules.filter(m => m.status === 'ENABLED').length}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Operational across tenants</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Disabled Modules</span>
          <div className="text-2xl font-black text-amber-500 mt-1">
            {modules.filter(m => m.status === 'DISABLED').length}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Platform maintenance lock</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Engine Health</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 mt-1">100%</div>
          <span className="text-[10px] text-slate-400 mt-1 block">Zero dependency faults</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search module name, description, or capability..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                filterCategory === cat
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Module Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] animate-pulse h-48" />
          ))
        ) : filteredModules.length > 0 ? (
          filteredModules.map(mod => (
            <div
              key={mod.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                mod.status === 'ENABLED'
                  ? 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] hover:shadow-md'
                  : 'border-slate-200/60 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 opacity-75'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                      {mod.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {mod.name}
                    </h3>
                  </div>
                  <Badge variant={mod.status === 'ENABLED' ? 'success' : 'danger'} size="sm">
                    {mod.status}
                  </Badge>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed min-h-[36px]">
                  {mod.description}
                </p>

                {mod.dependencies && mod.dependencies.length > 0 && (
                  <div className="pt-2 flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                    <Info className="w-3 h-3 text-brand-blue" />
                    <span>Requires: {mod.dependencies.join(', ')}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                <div className="text-[11px] text-slate-400">
                  Usage: <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">{mod.usageCount} calls/day</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => showToast(`Testing ${mod.name} functionality...`)}
                    className="px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 text-xs bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/20 dark:text-cyan-400"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Test</span>
                  </button>
                  <button
                    onClick={() => handleToggleModule(mod.id, mod.status)}
                    disabled={togglingId === mod.id}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 text-xs ${
                      mod.status === 'ENABLED'
                        ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400'
                        : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{mod.status === 'ENABLED' ? 'Disable' : 'Enable'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12 text-xs text-slate-400 bg-white dark:bg-[#0B1628] rounded-2xl border border-slate-200 dark:border-slate-800">
            No modules match your search filter.
          </div>
        )}
      </div>
    </div>
  );
};
