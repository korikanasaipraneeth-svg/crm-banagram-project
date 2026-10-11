import React from 'react';
import {
  X,
  Briefcase,
  DollarSign,
  TrendingUp,
  User,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Activity,
  Layers,
  FileText,
  History,
  Download,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TeamDeal } from '../../services/teamApi';
import { ActivityTimeline, ActivityItem } from './ActivityTimeline';
import { downloadDocumentFile } from '../documents/DocumentActionsModal';

export interface DealDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  deal: TeamDeal | null;
}

export const DealDetailsDrawer: React.FC<DealDetailsDrawerProps> = ({
  isOpen,
  onClose,
  deal,
}) => {
  if (!isOpen || !deal) return null;

  const stageVariant =
    deal.stage === 'Closed Won'
      ? 'success'
      : deal.stage === 'Negotiation'
      ? 'primary'
      : deal.stage === 'Proposal'
      ? 'blue'
      : 'neutral';

  const healthVariant =
    deal.health === 'HEALTHY'
      ? 'text-emerald-500 bg-emerald-500/10'
      : 'text-amber-500 bg-amber-500/10';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B1628] w-full max-w-xl h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0B1F3A] to-[#07111F] text-white flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="gold" size="sm">Opportunity &amp; Deal Inspection</Badge>
              <span className="text-[11px] font-mono text-slate-400">ID: {deal.id}</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-400" />
              <span>{deal.title}</span>
            </h2>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{deal.customer}</span> &bull; Rep: {deal.assignedRep || 'Unassigned'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-left">
          {/* Top Deal Metrics: Value, Stage, Probability, Expected Close */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Deal Value</div>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono mt-1">
                ${(deal.value || 0).toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Pipeline Stage</div>
              <div className="mt-1.5">
                <Badge variant={stageVariant as any} size="sm">
                  {deal.stage}
                </Badge>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Win Probability</div>
              <div className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono mt-1">
                {deal.probability}%
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Deal Health</div>
              <div className="mt-1.5">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${healthVariant}`}>
                  {deal.health}
                </span>
              </div>
            </div>
          </div>

          {/* Ownership & Close Horizon */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-500" />
              Ownership &amp; Close Horizon
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400">Assigned Deal Owner:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {deal.assignedRep || 'Unassigned'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Target Close Date:</span>
                <div className="font-mono font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {deal.expectedClose || 'End of Quarter'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Days in Current Stage:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {deal.daysInStage ?? 6} Days
                </div>
              </div>
              <div>
                <span className="text-slate-400">Weighted Forecast Value:</span>
                <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  ${Math.round((deal.value || 0) * ((deal.probability || 0) / 100)).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Activities & Touchpoints */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <ActivityTimeline
              activities={[
                {
                  id: `deal-act-1-${deal.id}`,
                  activityType: 'MEETING',
                  title: 'Executive Demo & Technical Discovery Call',
                  actor: deal.assignedRep || 'Sales Executive',
                  timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
                  metadata: {
                    outcome: 'CONNECTED',
                    sentiment: 'POSITIVE',
                    durationSeconds: 2700,
                    notes: 'Completed with VP Technology. Emphasized multi-region uptime SLA and SOC2 compliance.',
                  },
                },
                {
                  id: `deal-act-2-${deal.id}`,
                  activityType: 'NOTE',
                  title: 'Legal Contract Redline Alignment',
                  actor: deal.assignedRep || 'Sales Executive',
                  timestamp: new Date(Date.now() - 86400000).toISOString(),
                  metadata: {
                    notes: 'Under review with enterprise procurement counsel regarding indemnity clauses and payment milestone schedules.',
                  },
                },
              ]}
              entityType="DEAL"
              entityId={deal.id}
              entityName={deal.title}
              contactPerson={deal.customer}
            />
          </div>

          {/* Deal Stage Progression History */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-indigo-500" />
              Stage Progression History
            </h4>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Advanced to Stage: {deal.stage}
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Probability recalculated to {deal.probability}%
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Current</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Qualified Opportunity Created
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Assigned to {deal.assignedRep || 'Unassigned'}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Recorded</span>
              </div>
            </div>
          </div>

          {/* Deal Documents & Collateral */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              Commercial Collateral &amp; Contracts
            </h4>
            <div className="space-y-2 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-brand-blue shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Commercial Proposal &amp; Scope Specification.pdf
                    </div>
                    <div className="text-slate-400 text-[11px]">
                      2.4 MB &bull; Signed by Enterprise Solutions Architect
                    </div>
                  </div>
                </div>
                <button
                  onClick={() =>
                    downloadDocumentFile({
                      id: `doc-prop-${deal.id}`,
                      tenantId: 'tenant-acme',
                      title: `${deal.title} - Proposal`,
                      fileType: 'PDF',
                      fileSize: '2.4 MB',
                      category: 'PROPOSAL',
                      uploadedBy: deal.assignedRep || 'Sales Rep',
                      uploadedAt: new Date().toISOString(),
                    })
                  }
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                  title="Download Proposal"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-end">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close Inspection
          </Button>
        </div>
      </div>
    </div>
  );
};
