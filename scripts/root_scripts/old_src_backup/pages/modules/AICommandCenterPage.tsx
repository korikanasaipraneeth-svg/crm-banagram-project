import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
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
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const leads = crmStorage.getLeads(tenantId, isPlatformAdmin);
  const deals = crmStorage.getDeals(tenantId, isPlatformAdmin);
  const tickets = crmStorage.getSupportTickets(tenantId, isPlatformAdmin);
  const hitlApprovals = crmStorage.getHITLApprovals(tenantId, isPlatformAdmin);

  const [selectedHITL, setSelectedHITL] = useState<HITLApproval | null>(null);

  const pendingApprovals = hitlApprovals.filter(h => h.status === 'PENDING');
  const highValueLeads = leads.filter(l => l.aiScore >= 80);
  const atRiskDeals = deals.filter(d => d.riskScore > 50 || d.riskLevel === 'HIGH');
  const urgentTickets = tickets.filter(t => t.priority === 'HIGH' || t.priority === 'URGENT');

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
                  {deal.riskFactors.map((f, i) => (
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
                  <span className="font-bold text-slate-900 dark:text-white">{ticket.ticketNumber}</span>
                  <Badge variant="warning" size="sm">{ticket.priority}</Badge>
                </div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">{ticket.issue}</div>
                <div className="text-[11px] text-slate-500">{ticket.customerName}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Human-in-the-Loop Pending Approvals Banner */}
      <div className="rounded-2xl border border-cyan-500/30 bg-[#0B1628] text-white p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-400/20 text-cyan-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-white">
                Pending Human-in-the-Loop Governance Tasks ({pendingApprovals.length})
              </h3>
              <p className="text-xs text-slate-400">
                The Agent Orchestrator holds sensitive actions until verified by authorized personnel.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {pendingApprovals.map(approval => (
            <div
              key={approval.id}
              className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-cyan-300">{approval.agentName}</span>
                  <span className="text-slate-400 text-[11px]">&bull; Confidence: {Math.round(approval.confidenceScore * 100)}%</span>
                </div>
                <div className="text-white font-medium mt-1">{approval.proposedAction}</div>
                <div className="text-slate-400 text-[11px] mt-0.5">{approval.reasoning}</div>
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
