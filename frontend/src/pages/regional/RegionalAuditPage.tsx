import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Activity,
  ShieldCheck,
  RefreshCw,
  Search,
  CheckCircle2,
  Calendar,
  Lock,
  Building2
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalAuditPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [logs, setLogs] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadAudit = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getAuditLogs(regionName, tenantId);
      setLogs(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, [regionName, tenantId]);

  const filteredLogs = (Array.isArray(logs) ? logs : []).filter(l =>
    (l?.action || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (l?.actorName || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (l?.details || '').toLowerCase().includes((searchTerm || '').toLowerCase())
  );

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Compliance Ledger</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            Regional Activity & Audit Logs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable regional compliance audit log capturing actor credentials, timestamps, target resources, and mutation results.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadAudit}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {/* Audit Log Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Activity Records ({filteredLogs.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cryptographically signed activity trail scoped strictly to {regionName}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search audit trail..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-semibold">Timestamp</th>
                <th className="pb-3 font-semibold">Actor / Initiator</th>
                <th className="pb-3 font-semibold">Action Performed</th>
                <th className="pb-3 font-semibold">Target Resource</th>
                <th className="pb-3 font-semibold">Branch Context</th>
                <th className="pb-3 font-semibold">Mutation Details</th>
                <th className="pb-3 font-semibold text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
              {filteredLogs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 text-slate-400 whitespace-nowrap">
                    {new Date(l.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' })}
                  </td>
                  <td className="py-3 font-sans font-bold text-slate-900 dark:text-white">
                    {l.actorName}
                    <span className="block text-[10px] text-slate-400 font-normal">{l.actorRole}</span>
                  </td>
                  <td className="py-3 font-bold text-brand-blue dark:text-cyan-400">
                    {l.action}
                  </td>
                  <td className="py-3 font-sans text-slate-700 dark:text-slate-300">
                    {l.resource}
                  </td>
                  <td className="py-3 font-sans text-slate-500">
                    <span className="truncate max-w-[130px] block">{l.branch || 'Regional Center'}</span>
                  </td>
                  <td className="py-3 font-sans text-slate-600 dark:text-slate-300 max-w-xs truncate">
                    {l.details || 'Operational record modified.'}
                  </td>
                  <td className="py-3 text-right">
                    <Badge variant={l.result === 'SUCCESS' ? 'emerald' : 'rose'} size="sm">
                      {l.result}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
