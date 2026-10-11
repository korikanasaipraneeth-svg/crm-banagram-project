import React, { useState, useEffect } from 'react';
import { executiveApi, ExecTicket } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { LifeBuoy, AlertTriangle, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';

export const ExecutiveTicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<ExecTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getTickets();
      setTickets(data);
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadTickets();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Ticket #', 'Subject', 'Description', 'Customer', 'Category', 'Priority', 'Status', 'SLA Deadline'];
    const rows = (tickets || []).map(t => [t.ticketNumber || 'N/A', t.subject || 'Untitled', t.description || 'No description', t.customer || 'Unknown', t.category || 'Uncategorized', t.priority || 'Normal', t.status || 'Open', t.slaDeadline || 'N/A']);
    exportToExcel('Executive_Support_Tickets.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Ticket #', 'Customer', 'Category', 'Priority', 'Status', 'SLA Deadline'];
    const rows = (tickets || []).map(t => [t.ticketNumber || 'N/A', t.customer || 'Unknown', t.category || 'Uncategorized', t.priority || 'Normal', t.status || 'Open', t.slaDeadline || 'N/A']);
    exportToPdf('Executive Customer Support Tickets Log', 'Open Account Support Issues & Technical SLAs', headers, rows, 'Executive_Tickets.pdf');
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Customer Support Desk</Badge>
            <span className="text-xs text-slate-300">&bull; Liam Cooper Accounts</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Support Tickets & Technical Redlines
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Monitor resolution velocity, customer escalation SLAs, and technical questions on your deals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="primary" size="sm" onClick={() => console.log('Create Ticket')}>
            Create Ticket
          </Button>
          <Button variant="neutral" size="sm" onClick={() => console.log('Filter Tickets')}>
            Filter
          </Button>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadTickets}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
          Open & Tracked Support Issues ({tickets.length})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Ticket #</th>
                <th className="pb-3">Subject</th>
                <th className="pb-3">Account</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Priority</th>
                <th className="pb-3">SLA Deadline</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {(tickets || []).map(t => (
                <tr key={t.id || Math.random().toString()} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3.5 font-mono font-bold text-slate-900 dark:text-white">{t.ticketNumber || 'N/A'}</td>
                  <td className="py-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{t.subject || 'Untitled'}</div>
                    <div className="text-[11px] text-slate-400">{t.description || 'No description provided.'}</div>
                  </td>
                  <td className="py-3.5 font-medium text-slate-700 dark:text-slate-300">{t.customer || 'Unknown'}</td>
                  <td className="py-3.5 text-slate-500">{t.category || 'Uncategorized'}</td>
                  <td className="py-3.5">
                    <Badge variant={t.priority === 'Critical' ? 'danger' : t.priority === 'High' ? 'warning' : 'neutral'} size="xs">
                      {t.priority || 'Normal'}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-slate-500 flex items-center gap-1.5 pt-4">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{t.slaDeadline || 'No Deadline'}</span>
                  </td>
                  <td className="py-3.5 text-right">
                    <Badge variant={t.status === 'Resolved' ? 'success' : 'info'} size="sm">
                      {t.status || 'Open'}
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
export default ExecutiveTicketsPage;
