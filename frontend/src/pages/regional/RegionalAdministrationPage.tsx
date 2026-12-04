import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  ShieldCheck,
  Users,
  Settings,
  Lock,
  RefreshCw,
  Search,
  CheckCircle2,
  Building2,
  Sliders,
  Save
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalAdministrationPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'permissions' | 'config'>('users');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [configForm, setConfigForm] = useState<any>({
    defaultCurrency: 'USD ($)',
    fiscalQuarter: 'Q3',
    autoLeadRebalanceThreshold: 4,
    maxAutonomousDiscountPct: 15,
    slaEscalationWindowHours: 2,
    realtimeEventStreaming: 'ENABLED',
  });
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const loadAdmin = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getAdministration(regionName, tenantId);
      setData(res.data);
      if (res.data?.config) {
        setConfigForm(res.data.config);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, [regionName, tenantId]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await regionalApi.updateRegionalConfig(configForm, regionName, tenantId);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update regional configuration');
    }
  };

  const users = (data?.users || []).filter((u: any) =>
    (u?.name || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (u?.email || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (u?.role || '').toLowerCase().includes((searchTerm || '').toLowerCase())
  );

  const permissions = data?.permissionsMatrix || [];

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="purple" size="sm">Region-Scoped Security & Controls</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            Regional Administration & Governance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Supervise region-scoped users, inspect role permission matrices, and adjust operational thresholds.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadAdmin}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>Regional configuration parameters saved and applied successfully!</span>
        </div>
      )}

      {/* Tabs */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('users')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'users'
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Regional Users ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('permissions')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'permissions'
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Permission Matrix
            </button>
            <button
              onClick={() => setActiveTab('config')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'config'
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Regional Settings
            </button>
          </div>

          {activeTab === 'users' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search regional users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Users Table */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">User Identity</th>
                  <th className="pb-3 font-semibold">Assigned Role</th>
                  <th className="pb-3 font-semibold">Operating Branch</th>
                  <th className="pb-3 font-semibold">Last Active</th>
                  <th className="pb-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {(users || []).map((u: any) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                      {u.name}
                      <span className="block text-[10px] text-slate-400 font-normal">{u.email}</span>
                    </td>
                    <td className="py-3.5">
                      <Badge variant="blue" size="sm">{u.role}</Badge>
                    </td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">{u.branch}</td>
                    <td className="py-3.5 text-slate-500 font-mono text-[11px]">{u.lastLogin}</td>
                    <td className="py-3.5 text-right">
                      <Badge variant={u.status === 'Active' ? 'emerald' : 'slate'} size="sm">
                        {u.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Permissions Matrix */}
        {activeTab === 'permissions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">CRM Functional Resource</th>
                  <th className="pb-3 font-semibold">Regional Manager</th>
                  <th className="pb-3 font-semibold">Branch Manager</th>
                  <th className="pb-3 font-semibold">Team Lead</th>
                  <th className="pb-3 font-semibold text-right">Sales Rep</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
                {permissions.map((p: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-sans font-bold text-slate-900 dark:text-white">{p.resource}</td>
                    <td className="py-3.5 text-emerald-600 dark:text-emerald-400 font-bold">{p.regionalManager}</td>
                    <td className="py-3.5 text-brand-blue">{p.branchManager}</td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">{p.teamLead}</td>
                    <td className="py-3.5 text-right text-slate-400">{p.rep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Regional Configuration */}
        {activeTab === 'config' && (
          <form onSubmit={handleSaveConfig} className="max-w-xl space-y-4 text-xs pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Regional Currency</label>
                <input
                  type="text"
                  value={configForm.defaultCurrency}
                  onChange={(e) => setConfigForm({ ...configForm, defaultCurrency: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Fiscal Quarter</label>
                <input
                  type="text"
                  value={configForm.fiscalQuarter}
                  onChange={(e) => setConfigForm({ ...configForm, fiscalQuarter: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Lead Rebalance Threshold</label>
                <input
                  type="number"
                  value={configForm.autoLeadRebalanceThreshold}
                  onChange={(e) => setConfigForm({ ...configForm, autoLeadRebalanceThreshold: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <span className="text-[10px] text-slate-400">Trigger alert if team backlog exceeds ratio</span>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Max Autonomous Discount (%)</label>
                <input
                  type="number"
                  value={configForm.maxAutonomousDiscountPct}
                  onChange={(e) => setConfigForm({ ...configForm, maxAutonomousDiscountPct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <span className="text-[10px] text-slate-400">Higher discounts require corporate sign-off</span>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">SLA Escalation Window (Hours)</label>
              <input
                type="number"
                value={configForm.slaEscalationWindowHours}
                onChange={(e) => setConfigForm({ ...configForm, slaEscalationWindowHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <span className="text-[10px] text-slate-400">Auto-flag ticket when remaining time drops below window</span>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                size="sm"
                icon={<Save className="w-4 h-4" />}
                className="!bg-emerald-600 hover:!bg-emerald-700 !text-white shadow-md shadow-emerald-600/25 border-0"
              >
                Save Regional Configuration
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
