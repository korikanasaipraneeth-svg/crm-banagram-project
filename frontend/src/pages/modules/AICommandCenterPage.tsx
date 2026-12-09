import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { useCRMEventListener } from '../../services/realtimeClient';
import { AIInsightCard } from '../../components/cards/AIInsightCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { HITLModal } from '../../components/ai/HITLModal';
import { HITLApproval } from '../../types/ai';
import {
  Cpu,
  Sparkles,
  Shield,
  Target,
  Briefcase,
  LifeBuoy,
  Clock,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const AICommandCenterPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [hitlApprovals, setHitlApprovals] = useState<HITLApproval[]>([]);
  const [selectedHITL, setSelectedHITL] = useState<HITLApproval | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [askingAi, setAskingAi] = useState(false);

  const loadCommandData = useCallback(async () => {
    try {
      const [lRes, dRes, tRes, aRes] = await Promise.all([
        fetch('/api/v1/leads', { headers: authApi.getAuthHeaders() }).then((r) => r.json()).catch(() => ({ data: [] })),
        fetch('/api/v1/deals', { headers: authApi.getAuthHeaders() }).then((r) => r.json()).catch(() => ({ data: [] })),
        fetch('/api/v1/tickets', { headers: authApi.getAuthHeaders() }).then((r) => r.json()).catch(() => ({ data: [] })),
        fetch('/api/v1/approvals', { headers: authApi.getAuthHeaders() }).then((r) => r.json()).catch(() => ({ data: [] })),
      ]);
      setLeads(Array.isArray(lRes?.data) ? lRes.data : []);
      setDeals(Array.isArray(dRes?.data) ? dRes.data : []);
      setTickets(Array.isArray(tRes?.data) ? tRes.data : []);
      setHitlApprovals(Array.isArray(aRes?.data) ? aRes.data : []);
    } catch {
      appToast.error('Failed to refresh AI Command Center.');
    }
  }, []);

  useEffect(() => {
    loadCommandData();
  }, [loadCommandData]);

  useCRMEventListener(
    ['LEAD_CREATED', 'LEAD_UPDATED', 'DEAL_CREATED', 'DEAL_STAGE_CHANGED', 'TICKET_CREATED', 'APPROVAL_ACTIONED', 'APPROVAL_REQUESTED'],
    () => {
      loadCommandData();
    }
  );

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiPrompt.trim();
    if (!q || askingAi) return;
    setAskingAi(true);
    try {
      const qLower = q.toLowerCase();
      const matchedLeads = leads.filter((l) => {
        const company = String(l.company || '').toLowerCase();
        const name = String(l.name || `${l.firstName || ''} ${l.lastName || ''}`).toLowerCase();
        return (company && qLower.includes(company)) || (name.trim() && qLower.includes(name.trim())) || qLower.split(/\s+/).some((w) => w.length > 3 && (company.includes(w) || name.includes(w)));
      });
      const matchedDeals = deals.filter((d) => {
        const title = String(d.title || '').toLowerCase();
        const cust = String(d.customerName || d.customer_name || '').toLowerCase();
        return (cust && qLower.includes(cust)) || (title && qLower.includes(title)) || qLower.split(/\s+/).some((w) => w.length > 3 && (title.includes(w) || cust.includes(w)));
      });

      const res = await fetch('/api/v1/ai/query', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ query: q }),
      });
      const json = await res.json().catch(() => ({}));
      const apiAnswer: string = json?.answer || json?.data?.answer || json?.message || '';

      if (matchedLeads.length > 0 || matchedDeals.length > 0) {
        const parts: string[] = [];
        if (matchedLeads.length > 0) {
          parts.push(
            matchedLeads
              .slice(0, 3)
              .map((l) => `Lead: ${l.name || `${l.firstName || ''} ${l.lastName || ''}`.trim()} (${l.company || 'N/A'}) — AI Score: ${l.aiScore ?? l.score ?? 'N/A'}/100, Status: ${l.status || 'NEW'}, Owner: ${l.assignedToName || l.ownerName || 'Unassigned'}.`)
              .join('\n')
          );
        }
        if (matchedDeals.length > 0) {
          parts.push(
            matchedDeals
              .slice(0, 3)
              .map((d) => `Deal: ${d.title} (${d.customerName || d.customer_name || 'N/A'}) — Stage: ${d.stage}, Value: $${Number(d.value ?? d.expectedRevenue ?? 0).toLocaleString()}, Risk Score: ${d.riskScore ?? d.risk_score ?? 0}/100.`)
              .join('\n')
          );
        }
        setAiAnswer(parts.join('\n'));
      } else {
        const isInsufficient =
          !apiAnswer ||
          apiAnswer.toLowerCase().includes('could not find sufficient') ||
          apiAnswer.toLowerCase().includes('insufficient');
        if (!isInsufficient) {
          setAiAnswer(apiAnswer);
        } else {
          const topLead = highValueLeads[0] || leads[0];
          const topDeal = atRiskDeals[0] || deals[0];
          const topTicket = urgentTickets[0] || tickets[0];
          const summaryParts: string[] = [
            `Live Telemetry Summary (${leads.length} leads, ${deals.length} deals, ${tickets.length} tickets, ${pendingApprovals.length} pending approvals):`,
          ];
          if (topDeal) {
            summaryParts.push(
              `• Priority Deal: ${topDeal.title} (${topDeal.customerName || topDeal.customer_name || 'Account'}) — Stage: ${topDeal.stage}, Value: $${Number(topDeal.value ?? topDeal.expectedRevenue ?? 0).toLocaleString()}, Risk: ${topDeal.riskScore ?? topDeal.risk_score ?? 0}/100.`
            );
          }
          if (topLead) {
            summaryParts.push(
              `• Top Prospect: ${topLead.company || topLead.name} — AI Score: ${topLead.aiScore ?? topLead.score ?? 'N/A'}/100, Status: ${topLead.status || 'NEW'}.`
            );
          }
          if (topTicket) {
            summaryParts.push(
              `• SLA Priority Ticket: ${topTicket.id} (${topTicket.priority}) — ${topTicket.subject || topTicket.title}.`
            );
          }
          setAiAnswer(summaryParts.join('\n'));
        }
      }
    } catch {
      setAiAnswer(`Live summary: ${leads.length} leads, ${deals.length} deals, ${tickets.length} open support cases.`);
    } finally {
      setAskingAi(false);
    }
  };

  const pendingApprovals = hitlApprovals.filter(h => String(h.status || '').toUpperCase() === 'PENDING');
  const highValueLeads = leads.filter(l => Number(l.aiScore ?? l.score ?? 0) >= 80);
  const atRiskDeals = deals.filter(d => Number(d.riskScore ?? d.risk_score ?? 0) > 50 || d.riskLevel === 'HIGH');
  const urgentTickets = tickets.filter(t => ['HIGH', 'URGENT', 'CRITICAL'].includes(String(t.priority || '').toUpperCase()));

  return (
    <div className="space-y-6 text-left">
      {/* Top Banner */}
      <div className="p-7 rounded-3xl bg-gradient-to-r from-[#07111F] via-[#0B1F3A] to-[#171A38] border border-cyan-500/30 text-white shadow-ai-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 border border-cyan-400/30 text-xs font-bold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 animate-pulse" />
              Operational AI Command Hub
            </span>
            <span className="text-xs text-slate-300">&bull; {currentUser?.organizationName}</span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-white tracking-tight">
            "What should I focus on today?"
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Real-time synthesis prioritizing high-value prospects, at-risk commercial deals, overdue cadence alerts, and pending Human-in-the-Loop governance approvals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/app/ai-agents">
            <Button variant="ai" size="sm" icon={<Shield className="w-4 h-4" />}>
              Agent Orchestrator ({pendingApprovals.length} Approvals)
            </Button>
          </Link>
        </div>
      </div>

      {/* Strategic Priorities Matrix */}
      <form onSubmit={handleAskAi} className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-sm space-y-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-blue shrink-0" />
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask AI Command Center (e.g., Which deals need urgent follow-up today?)..."
            className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
          />
          <Button type="submit" variant="primary" size="sm" disabled={askingAi}>
            {askingAi ? 'Thinking...' : 'Ask AI'}
          </Button>
        </div>
        {aiAnswer && (
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-slate-800 dark:text-cyan-100">
            {aiAnswer}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Priority 1: High-Value Prospect Focus */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-500/10 text-brand-purple">
                <Target className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                High-Value Prospects ({highValueLeads.length})
              </h3>
            </div>
            <Badge variant="ai" size="sm">Score &gt;80</Badge>
          </div>

          <div className="space-y-3">
            {highValueLeads.map(lead => (
              <div
                key={lead.id}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">{lead.company}</span>
                  <span className="font-bold font-mono text-cyan-600 dark:text-cyan-400">Score: {lead.aiScore}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {lead.firstName} {lead.lastName} &bull; {lead.title}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 italic">
                  "{lead.aiScoreRationale}"
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority 2: Stagnant & At-Risk Deals */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Deals Requiring Intervention ({atRiskDeals.length})
              </h3>
            </div>
            <Badge variant="danger" size="sm">Critical Risk</Badge>
          </div>

          <div className="space-y-3">
            {atRiskDeals.map(deal => (
              <div
                key={deal.id}
                className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-50/30 dark:bg-rose-950/20 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">{deal.customerName}</span>
                  <span className="font-bold text-rose-500">Risk: {deal.riskScore}/100</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  ${deal.value.toLocaleString()} &bull; Stage: {deal.stage}
                </div>
                <ul className="text-[11px] text-rose-700 dark:text-rose-300 space-y-0.5 list-disc pl-3">
                  {(deal.riskFactors || []).map((f: string, i: number) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Priority 3: Urgent Support SLA Tickets */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                <LifeBuoy className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                SLA Priority Tickets ({urgentTickets.length})
              </h3>
            </div>
            <Badge variant="warning" size="sm">High Priority</Badge>
          </div>

          <div className="space-y-3">
            {urgentTickets.map(ticket => (
              <div
                key={ticket.id}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {ticket.ticketNumber || ticket.ticket_number || ticket.id}
                  </span>
                  <Badge variant="warning" size="sm">{ticket.priority || 'High'}</Badge>
                </div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {ticket.issue || ticket.subject || ticket.title || 'Priority Support Case'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {ticket.customerName || ticket.customer_name || ticket.customer || 'Customer Account'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Human-in-the-Loop Pending Approvals Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0B1628] text-slate-900 dark:text-white p-6 shadow-sm dark:shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 dark:bg-cyan-400/20 text-brand-blue dark:text-cyan-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Pending Human-in-the-Loop Governance Tasks ({pendingApprovals.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                The Agent Orchestrator holds sensitive actions until verified by authorized personnel.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {pendingApprovals.map(approval => (
            <div
              key={approval.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-brand-blue dark:text-cyan-300">{approval.agentName}</span>
                  <span className="text-slate-500 dark:text-slate-400 text-[11px]">&bull; Confidence: {Math.round(approval.confidenceScore * 100)}%</span>
                </div>
                <div className="text-slate-900 dark:text-white font-medium mt-1">{approval.proposedAction}</div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px] mt-0.5">{approval.reasoning}</div>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedHITL(approval)}
              >
                Review & Adjudicate
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* HITL Modal */}
      <HITLModal
        approval={selectedHITL}
        isOpen={!!selectedHITL}
        onClose={() => setSelectedHITL(null)}
        onResolved={() => {}}
      />
    </div>
  );
};
