import React from 'react';
import {
  X,
  Building2,
  User,
  Mail,
  Phone,
  Calendar,
  DollarSign,
  TrendingUp,
  Clock,
  ArrowRightLeft,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Tag,
  Share2,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TeamLead } from '../../services/teamApi';
import { OwnershipTimeline } from './OwnershipTimeline';
import { ActivityTimeline } from './ActivityTimeline';

export interface LeadDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lead: TeamLead | null;
  onReassign?: (lead: TeamLead) => void;
}

export const LeadDetailsDrawer: React.FC<LeadDetailsDrawerProps> = ({
  isOpen,
  onClose,
  lead,
  onReassign,
}) => {
  if (!isOpen || !lead) return null;

  const scoreBadgeVariant =
    (lead.score || 0) >= 90
      ? 'success'
      : (lead.score || 0) >= 75
      ? 'warning'
      : 'neutral';

  const statusVariant =
    lead.status === 'Negotiation'
      ? 'primary'
      : lead.status === 'Proposal'
      ? 'blue'
      : lead.status === 'Qualified'
      ? 'success'
      : 'neutral';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B1628] w-full max-w-xl h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0B1F3A] to-[#07111F] text-white flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="gold" size="sm">Lead Details</Badge>
              <span className="text-[11px] font-mono text-slate-400">ID: {lead.id}</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-400" />
              <span>{lead.company}</span>
            </h2>
            <p className="text-xs text-slate-300">
              Contact: {lead.contactPerson} &bull; Rep: {lead.assignedRep || 'Unassigned'}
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
          {/* Top KPI Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Estimated Value</div>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono mt-1">
                ${(lead.estimatedValue || 0).toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">AI Lead Score</div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  {lead.score || 0}
                </span>
                <span className="text-xs text-slate-400">/100</span>
                <Badge variant={scoreBadgeVariant as any} size="xs" className="ml-auto">
                  {(lead.score || 0) >= 85 ? 'Hot' : 'Warm'}
                </Badge>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Stage / Status</div>
              <div className="mt-1.5">
                <Badge variant={statusVariant as any} size="sm">
                  {lead.status}
                </Badge>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-500" />
              Contact Information
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400">Primary Contact:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {lead.contactPerson}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Acquisition Source:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {lead.source || 'Inbound Webform'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Email Address:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  {lead.email || 'N/A'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Phone Number:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {lead.phone || '+1 (555) 019-2831'}
                </div>
              </div>
            </div>
          </div>

          {/* Assignment & Cadence */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Squad Assignment &amp; Cadence
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400">Assigned Sales Executive:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {lead.assignedRep || 'Unassigned'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Assigned Squad:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                  {lead.teamName || 'Commercial Sales Squad'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Last Touch:</span>
                <div className="font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                  {lead.lastContact || 'Yesterday'}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Next Action:</span>
                <div className="font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {lead.nextAction || 'Schedule follow-up demo'}
                </div>
              </div>
            </div>
          </div>

          {/* Ownership History Timeline (Issue #27) */}
          {lead.forwardingHistory && lead.forwardingHistory.length > 0 && (
            <OwnershipTimeline
              history={lead.forwardingHistory}
              entityName={`${lead.company} (${lead.contactPerson})`}
              entityType="Lead"
              maxHeight="max-h-48"
              compact
            />
          )}

          {/* Lifecycle & Engagement Timeline */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <ActivityTimeline
              activities={[
                {
                  id: `lead-act-1-${lead.id}`,
                  activityType: 'CALL',
                  title: `Introductory Call with ${lead.contactPerson}`,
                  actor: lead.assignedRep || 'BDE Specialist',
                  timestamp: new Date(Date.now() - 86400000).toISOString(),
                  metadata: {
                    outcome: 'CONNECTED',
                    sentiment: 'POSITIVE',
                    durationSeconds: 900,
                    notes: `Spoke with ${lead.contactPerson}. Discussed current CRM pain points and agreed to schedule an architectural deep dive demo.`,
                  },
                },
                {
                  id: `lead-act-2-${lead.id}`,
                  activityType: 'STAGE_CHANGE',
                  title: 'Lead Qualified by AI Scoring Engine',
                  actor: 'AI Scoring Engine',
                  timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
                  metadata: {
                    notes: `Assessed lead score at ${lead.score}/100 based on firmographics and engagement metrics.`,
                  },
                },
                {
                  id: `lead-act-3-${lead.id}`,
                  activityType: 'NOTE',
                  title: 'Inbound Lead Ingestion',
                  actor: 'System Inbound Webhook',
                  timestamp: lead.createdAt || new Date(Date.now() - 3 * 86400000).toISOString(),
                  metadata: {
                    notes: `Captured via ${lead.source || 'Inbound Webform'}. Primary contact: ${lead.contactPerson} (${lead.email || 'N/A'}).`,
                  },
                },
              ]}
              entityType="LEAD"
              entityId={lead.id}
              entityName={lead.company}
              contactPerson={lead.contactPerson}
              contactPhone={lead.phone}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between gap-3">
          {onReassign && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onReassign(lead);
              }}
              icon={<ArrowRightLeft className="w-4 h-4" />}
            >
              Reassign Rep
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClose} className="ml-auto">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
