import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Layers,
  Activity,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Clock,
  Building2,
  Play
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalOperationsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadOperations = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getOperations(regionName, tenantId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOperations();
  }, [regionName, tenantId]);

  const workflows = data?.activeWorkflows || [];
  const bottlenecks = data?.operationalBottlenecks || [];
  const branchStatus = data?.branchesStatus || [];

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Operational Command</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Regional Operations & Workflow Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time workflow execution telemetry, operational delay and jam identification, and branch health index.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadOperations}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {/* Health Score Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#0C2442] to-[#124B88] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs text-cyan-300 font-bold uppercase tracking-wider">Overall Operational Health</span>
          <h2 className="text-3xl font-extrabold font-heading text-white mt-1">
            {data?.regionalHealthScore || 94.8}% Operational Purity
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            All regional dispatch workers operating within SLA boundaries. No critical system failure observed.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white/10 p-4 rounded-2xl border border-white/15">
          <div className="text-center">
            <span className="text-[10px] uppercase text-slate-300 block">Active Workflows</span>
            <span className="text-2xl font-extrabold text-white">{workflows.length}</span>
          </div>
          <div className="w-px h-10 bg-white/20" />
          <div className="text-center">
            <span className="text-[10px] uppercase text-slate-300 block">Delay and Jam</span>
            <span className="text-2xl font-extrabold text-amber-300">{bottlenecks.length}</span>
          </div>
        </div>
      </div>

      {/* Grid: Active Workflows & Operational Bottlenecks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Workflows Telemetry */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-1">
            Active Regional Workflow Dispatches
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Automated lead assignment, SLA tracking, and quota syncing workers
          </p>

          <div className="space-y-3">
            {workflows.map((wf: any) => (
              <div key={wf.id} className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-brand-blue font-bold">{wf.id}</span>
                    <Badge variant={wf.status === 'ACTIVE' ? 'emerald' : 'blue'} size="sm">
                      {wf.status}
                    </Badge>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">{wf.name}</h4>
                  <span className="text-[11px] text-slate-400 block">{wf.executionsToday} executions today &bull; {wf.latencyMs}ms avg latency</span>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{wf.successRate}% Success</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottlenecks & Alerts */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Detected Delay and Jam
              </h3>
              <span className="text-xs text-slate-400">Process delays & queue congestion</span>
            </div>
          </div>

          <div className="space-y-3">
            {bottlenecks.map((b: any, i: number) => (
              <div key={i} className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200">{b.area}</span>
                  <Badge variant="amber" size="sm">{b.severity}</Badge>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{b.description}</p>
              </div>
            ))}
          </div>

          {/* Branch Status Index */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Branch Status Telemetry
            </h4>
            <div className="space-y-2">
              {branchStatus.map((bs: any) => (
                <div key={bs.branchId} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{bs.branchName}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{bs.pacingRate}% Pacing Rate</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
