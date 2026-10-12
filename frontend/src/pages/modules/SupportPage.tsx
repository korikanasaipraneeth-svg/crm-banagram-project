import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { SupportTicket } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  LifeBuoy,
  Plus,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertTriangle,
  Send,
  Building2
} from 'lucide-react';

export const SupportPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    crmStorage.getSupportTickets(tenantId, isPlatformAdmin)
  );
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  const refreshTickets = () => {
    setTickets(crmStorage.getSupportTickets(tenantId, isPlatformAdmin));
  };

  useCrmSync(refreshTickets);

  useEffect(() => {
    refreshTickets();
  }, [tenantId, isPlatformAdmin]);

  const handleExportExcel = () => {
    const headers = ['Ticket Number', 'Customer Name', 'Issue', 'Category', 'Priority', 'Status', 'Assigned Agent', 'Created Date', 'Resolved Date'];
    const rows = (tickets || []).map(t => [
      t.ticketNumber,
      t.customerName,
      t.issue,
      t.category,
      t.priority,
      t.status,
      t.assignedTo || 'Unassigned',
      t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A',
      t.resolvedAt ? new Date(t.resolvedAt).toLocaleDateString() : 'N/A'
    ]);
    exportToExcel('Customer_Support_Tickets', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Ticket Number', 'Customer Name', 'Issue', 'Category', 'Priority', 'Status', 'Created Date'];
    const rows = (tickets || []).map(t => [
      t.ticketNumber,
      t.customerName,
      t.issue,
      t.category,
      t.priority,
      t.status,
      t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A'
    ]);
    exportToPdf('Customer Support & SLA Resolution Report', 'Omnichannel support cases and AI-assisted resolution tracking', headers, rows, 'Customer_Support_Tickets');
  };

  const handleResolveTicket = (ticketId: string) => {
    const all = crmStorage.getSupportTickets(tenantId, isPlatformAdmin);
    const match = all.find(t => t.id === ticketId);
    if (match) {
      match.status = 'RESOLVED';
      match.resolvedAt = new Date().toISOString();
      refreshTickets();
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Customer Support & RAG Assisted Resolution
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage enterprise support requests with automated classification and RAG-grounded resolution drafts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={tickets.length === 0}
          />
        </div>
      </div>

      {/* Tickets List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Active Support Cases ({tickets.length})
        </h3>

        <div className="space-y-3">
          {(tickets || []).map(ticket => (
            <div
              key={ticket.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-3 text-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {ticket.ticketNumber}
                  </span>
                  <Badge variant={ticket.priority === 'HIGH' || ticket.priority === 'URGENT' ? 'danger' : 'warning'} size="sm">
                    {ticket.priority} Priority
                  </Badge>
                  <Badge variant="neutral" size="sm">
                    {ticket.category}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={ticket.status === 'RESOLVED' ? 'success' : 'warning'} size="sm">
                    {ticket.status}
                  </Badge>
                  <span className="text-[11px] text-slate-400">
                    Created: {new Date(ticket.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {ticket.issue}
                </h4>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {ticket.description}
                </p>
                <div className="text-[11px] text-slate-500 mt-1">
                  Account: <strong>{ticket.customerName}</strong> &bull; Assigned to: <strong>{ticket.assignedTo}</strong>
                </div>
              </div>

              {/* RAG-Grounded AI Solution */}
              {ticket.aiSuggestedSolution && (
                <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/25 text-cyan-800 dark:text-cyan-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-600 dark:text-cyan-300 uppercase">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>RAG Suggested Resolution (Grounded from Technical Knowledge Base)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {ticket.aiSuggestedSolution}
                  </p>
                </div>
              )}

              {ticket.status !== 'RESOLVED' && (
                <div className="pt-2 flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleResolveTicket(ticket.id)}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Accept AI Resolution & Close Ticket
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
