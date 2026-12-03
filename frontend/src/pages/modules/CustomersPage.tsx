import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { customerAccountApi, CustomerAccount } from '../../services/customerAccountApi';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { LiveUpdateBadge } from '../../components/common/LiveUpdateBadge';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  Users,
  Search,
  Building2,
  DollarSign,
  HeartPulse,
  Calendar,
  Eye,
  Plus,
  ArrowRight,
  AlertCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const CustomersPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [customers, setCustomers] = useState<CustomerAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const refreshCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const accounts = await customerAccountApi.getAccounts();
      setCustomers(Array.isArray(accounts) ? accounts : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load customer accounts.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const { isLiveUpdated, timeAgoText, triggerManualRefresh } = useCrmSync(refreshCustomers);

  useEffect(() => {
    refreshCustomers();
  }, [tenantId, isPlatformAdmin, refreshCustomers]);

  const filteredCustomers = customers.filter(c =>
    (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.industry || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExportExcel = () => {
    const headers = ['ID', 'Company', 'Email', 'Phone', 'Account Type', 'Health Score', 'Contract Value ($)', 'Status', 'Account Owner'];
    const rows = filteredCustomers.map(c => [
      c.id,
      c.name,
      c.email || '',
      c.phone || '',
      c.accountType || 'Standard',
      `${c.healthScore ?? 0}/100`,
      c.totalContractValue || c.annualRevenue || 0,
      c.status,
      c.ownerName || 'Unassigned'
    ]);
    exportToExcel('Customer_360_Directory', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Company', 'Email', 'Account Type', 'Health Score', 'Value ($)', 'Status', 'Owner'];
    const rows = filteredCustomers.map(c => [
      c.name,
      c.email || '',
      c.accountType || 'Standard',
      `${c.healthScore ?? 0}/100`,
      `$${(c.totalContractValue || c.annualRevenue || 0).toLocaleString()}`,
      c.status,
      c.ownerName || 'Unassigned'
    ]);
    exportToPdf('Customer 360° Directory Report', 'Enterprise Customer Accounts, Health Scores & Commercial Relationships', headers, rows, 'Customer_360_Directory');
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Customer Accounts & Customer 360° Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Maintain complete customer profiles, health scores, commercial relationships, and omnichannel timelines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LiveUpdateBadge
            isLiveUpdated={isLiveUpdated}
            timeAgoText={timeAgoText}
            onRefresh={triggerManualRefresh}
          />
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={filteredCustomers.length === 0}
          />
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm">
        <div className="relative max-w-md">
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search customers by company or contact name..."
            className="w-full px-3.5 py-2 pl-9 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-1 focus:ring-brand-blue"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Customer / Company</th>
                <th className="py-3 px-4">Account Type</th>
                <th className="py-3 px-4">Health Score</th>
                <th className="py-3 px-4">Lifetime Revenue</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Account Owner</th>
                <th className="py-3 px-4 text-right">Customer 360</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-blue" />
                      <span>Loading customer accounts...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center">
                    <div className="inline-flex flex-col items-center gap-2 text-rose-600 dark:text-rose-400">
                      <div className="inline-flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="w-4 h-4" />
                        <span>{error}</span>
                      </div>
                      <Button variant="secondary" size="sm" onClick={refreshCustomers}>
                        <RefreshCw className="w-3.5 h-3.5 mr-1" /> Retry
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-slate-500">
                    No customer accounts found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map(customer => (
                  <tr key={customer.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {customer.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {customer.industry || 'General'} {customer.email ? `· ${customer.email}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-brand-blue dark:text-cyan-400">
                      {customer.accountType || 'Standard'}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 font-bold font-heading">
                        <span className={`w-2 h-2 rounded-full ${(customer.healthScore ?? 0) > 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        <span className="text-slate-900 dark:text-white">{customer.healthScore ?? 0} / 100</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                      ${(customer.totalContractValue || customer.annualRevenue || 0).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <Badge variant={customer.status === 'Active' ? 'success' : 'info'} size="sm">
                        {customer.status}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                      {customer.ownerName || 'Unassigned'}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/app/customer-360/${customer.id}`}
                        className="px-3 py-1.5 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-semibold inline-flex items-center gap-1 transition-all shadow-sm"
                      >
                        <span>Open 360°</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
