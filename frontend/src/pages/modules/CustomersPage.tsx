import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Customer } from '../../types/crm';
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
  ArrowRight
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const CustomersPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>(() => crmStorage.getCustomers(tenantId, isPlatformAdmin));
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const refreshCustomers = () => {
    setCustomers(crmStorage.getCustomers(tenantId, isPlatformAdmin));
  };

  const { isLiveUpdated, timeAgoText, triggerManualRefresh } = useCrmSync(refreshCustomers);

  useEffect(() => {
    refreshCustomers();
  }, [tenantId, isPlatformAdmin]);

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExportExcel = () => {
    const headers = ['ID', 'Company', 'Primary Contact', 'Email', 'Phone', 'Account Type', 'Health Score', 'Lifetime Revenue ($)', 'Status', 'Account Owner'];
    const rows = filteredCustomers.map(c => [
      c.id,
      c.company,
      c.name,
      c.email,
      c.phone || '',
      c.customerType,
      `${c.healthScore}/100`,
      c.lifetimeRevenue || 0,
      c.status,
      c.assignedSalesName || 'Unassigned'
    ]);
    exportToExcel('Customer_360_Directory', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Company', 'Contact Name', 'Account Type', 'Health Score', 'Revenue ($)', 'Status', 'Owner'];
    const rows = filteredCustomers.map(c => [
      c.company,
      c.name,
      c.customerType,
      `${c.healthScore}/100`,
      `$${(c.lifetimeRevenue || 0).toLocaleString()}`,
      c.status,
      c.assignedSalesName || 'Unassigned'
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
              {filteredCustomers.map(customer => (
                <tr key={customer.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {customer.company}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Primary Contact: <strong className="text-slate-700 dark:text-slate-300">{customer.name}</strong> ({customer.email})
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-brand-blue dark:text-cyan-400">
                    {customer.customerType}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5 font-bold font-heading">
                      <span className={`w-2 h-2 rounded-full ${customer.healthScore > 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      <span className="text-slate-900 dark:text-white">{customer.healthScore} / 100</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                    ${customer.lifetimeRevenue.toLocaleString()}
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge variant={customer.status === 'ACTIVE' ? 'success' : 'info'} size="sm">
                      {customer.status}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                    {customer.assignedSalesName || 'Unassigned'}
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
