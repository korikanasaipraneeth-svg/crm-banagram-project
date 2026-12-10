import React, { useState, useEffect } from 'react';
import { executiveApi, ExecPermissions } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { ShieldCheck, ShieldAlert, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { RequestPermissionModal } from '../../components/crm/RequestPermissionModal';
import { useAuth } from '../../context/AuthContext';

export const ExecutivePermissionsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [permissions, setPermissions] = useState<ExecPermissions | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadPermissions = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getPermissions();
      setPermissions(data);
    } catch (err) {
      console.error('Failed to load permissions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents(() => {
      setLiveSynced(true);
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!permissions) return;
    const headers = ['Category', 'Type', 'Capability Name', 'Role Requirement'];
    const rows: (string | number)[][] = [];
    permissions.categories.forEach(c => {
      c.allowed.forEach(a => rows.push([c.category, 'Allowed', a, 'Sales Executive Scope']));
      c.restricted.forEach(r => rows.push([c.category, 'Restricted', r, 'Requires Manager / Admin']));
    });
    exportToExcel('Executive_Permissions_Matrix.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!permissions) return;
    const headers = ['Category', 'Access Status', 'Capability Name'];
    const rows: (string | number)[][] = [];
    permissions.categories.forEach(c => {
      c.allowed.forEach(a => rows.push([c.category, 'Permitted', a]));
      c.restricted.forEach(r => rows.push([c.category, 'Restricted (Manager/Admin)', r]));
    });
    exportToPdf('Executive ABAC & RBAC Access Controls', `Operational Boundaries & Scoped Capabilities for ${currentUser?.name || 'Executive'}`, headers, rows, 'Executive_Permissions.pdf');
  };

  if (loading && !permissions) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin mr-2" />
        Loading Permissions...
      </div>
    );
  }

  if (!loading && !permissions) {
    return (
      <div className="p-8 text-center bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/20">
        <h3 className="text-red-600 dark:text-red-400 font-bold mb-2">Permissions Unavailable</h3>
        <p className="text-sm text-red-500 mb-4">We couldn't load your permissions matrix.</p>
        <Button variant="primary" size="sm" onClick={loadPermissions}>Try Again</Button>
      </div>
    );
  }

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
            <Badge variant="gold" size="sm">ABAC / RBAC Transparency</Badge>
            <span className="text-xs text-slate-300">&bull; Scope View</span>
            {liveSynced && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Permission Access & Operational Boundaries
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Clear visibility into your allowed individual contributor capabilities and restricted administrative controls.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <Button 
            variant="primary" 
            size="sm" 
            onClick={() => setIsRequestModalOpen(true)}
          >
            Request Permission
          </Button>
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadPermissions}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Permissions Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {permissions?.categories.map((cat, idx) => (
          <div
            key={idx}
            className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
              <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
                {cat.category}
              </h3>
              <Badge variant="info" size="xs">
                Scoped ABAC
              </Badge>
            </div>

            {/* Allowed Capabilities */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Permitted Capabilities</span>
              </span>
              <ul className="space-y-1.5 pl-2">
                {cat.allowed.map((item, i) => (
                  <li key={i} className="text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Restricted Capabilities */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-border-dark">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5" />
                <span>Restricted Capabilities (Requires Manager/Admin)</span>
              </span>
              <ul className="space-y-1.5 pl-2">
                {cat.restricted.map((item, i) => (
                  <li key={i} className="text-slate-400 dark:text-slate-500 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Request Permission Modal */}
      <RequestPermissionModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onRequestSubmitted={() => {
          showToast(`Elevated permission request submitted for review.`);
          loadPermissions();
        }}
      />
    </div>
  );
};
export default ExecutivePermissionsPage;
