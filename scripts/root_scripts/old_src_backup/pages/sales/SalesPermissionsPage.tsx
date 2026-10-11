import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  ShieldCheck,
  RefreshCw,
  Check,
  X,
  Lock
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesPermissionsPage: React.FC = () => {
  const [permData, setPermData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadPerms = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getPermissions();
      setPermData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPerms();
  }, []);

  const matrix = permData?.matrix || [];

  const exportExcel = () => {
    const headers = ['Protected Resource', 'View Permission', 'Create Permission', 'Edit / Update Permission', 'Delete Permission', 'Export / Approve Permission'];
    const rows = matrix.map((row: any) => [
      row.resource,
      row.view ? 'Granted' : 'Denied',
      row.create ? 'Granted' : 'Denied',
      row.edit ? 'Granted' : 'Denied',
      row.delete ? 'Granted' : 'Denied',
      row.export || row.approve ? 'Granted' : 'Denied'
    ]);
    exportToExcel('Sales_Permissions_Matrix.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Resource', 'View', 'Create', 'Edit', 'Delete', 'Export/Approve'];
    const rows = matrix.map((row: any) => [
      row.resource,
      row.view ? 'Granted' : 'Denied',
      row.create ? 'Granted' : 'Denied',
      row.edit ? 'Granted' : 'Denied',
      row.delete ? 'Granted' : 'Denied',
      row.export || row.approve ? 'Granted' : 'Denied'
    ]);
    exportToPdf('Sales Permission Matrix & Scope Policies Report', 'Security & Role-Based Access Control Audit', headers, rows, 'Sales_Permissions_Matrix.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="purple" size="sm">Security & RBAC</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Sales Permission Matrix & Scope Policies
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Role-based and attribute-based access control policies active for Sales Manager and team roles.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadPerms} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh Policies
          </Button>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden text-xs">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark font-bold text-slate-900 dark:text-white flex justify-between items-center">
          <span>Active Role: {permData?.role || 'Sales Manager'}</span>
          <span className="text-[11px] text-slate-400">Department Scope: {permData?.department || 'Enterprise Sales'}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Protected Resource</th>
                <th className="py-3 px-4 text-center">View</th>
                <th className="py-3 px-4 text-center">Create</th>
                <th className="py-3 px-4 text-center">Edit / Update</th>
                <th className="py-3 px-4 text-center">Delete</th>
                <th className="py-3 px-4 text-center">Export / Approve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {matrix.map((row: any, i: number) => (
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{row.resource}</td>
                  <td className="py-3.5 px-4 text-center">
                    {row.view ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {row.create ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {row.edit ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {row.delete ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {row.export || row.approve ? (
                      <Check className="w-4 h-4 text-emerald-500 mx-auto" />
                    ) : (
                      <X className="w-4 h-4 text-slate-300 mx-auto" />
                    )}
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
