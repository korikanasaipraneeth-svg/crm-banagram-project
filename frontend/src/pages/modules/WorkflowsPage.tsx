import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  GitBranch,
  Play,
  Zap,
  CheckCircle2,
  Shield,
  Layers,
  ArrowRight,
  Plus
} from 'lucide-react';

export const WorkflowsPage: React.FC = () => {
  const { tenantId, currentUser } = useAuth();

  const [workflows, setWorkflows] = useState([
    {
      id: 'wf-1',
      name: 'High-Value Lead Escalation & Immediate Routing',
      trigger: 'WHEN: New Lead Captured from Website / Campaign',
      condition: 'IF: Company Size > 250 Reps AND Domain is Verified B2B',
      aiAnalysis: 'AI ANALYSIS: Score Intent & Velocity (Predictive Score > 85)',
      proposedAction: 'THEN: Automatically Forward to Sales Manager David Kim',
      approval: 'APPROVAL: Auto-executed with Notification',
      status: 'ACTIVE',
      executionsCount: 148,
    },
    {
      id: 'wf-2',
      name: 'Deal Stagnation & Negative Sentiment Alert',
      trigger: 'WHEN: Opportunity Stagnant for > 14 Days in Proposal Stage',
      condition: 'IF: Deal Value > $20,000 OR Missing Decision-Maker Touchpoint',
      aiAnalysis: 'AI ANALYSIS: Risk Score Model identifies Stagnation Risk > 60',
      proposedAction: 'THEN: Escalate to Department Head & Propose Technical Session',
      approval: 'APPROVAL: Requires Human Review (HITL)',
      status: 'ACTIVE',
      executionsCount: 42,
    },
    {
      id: 'wf-3',
      name: 'Contract Renewal & Upsell Intelligence Trigger',
      trigger: 'WHEN: Customer Contract is 60 Days Prior to Renewal Date',
      condition: 'IF: Customer Health Score > 85 AND Zero Unresolved Tickets',
      aiAnalysis: 'AI ANALYSIS: Evaluate Upsell Fit against Enterprise Cloud SKU',
      proposedAction: 'THEN: Generate Draft Renewal Proposal v2 with 5% Multi-Year Discount',
      approval: 'APPROVAL: Requires Sales Executive Sign-off (HITL)',
      status: 'ACTIVE',
      executionsCount: 31,
    },
  ]);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Intelligent Event-Driven Workflow Automation
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Rules engine operating on: WHEN (Trigger) &rarr; IF (Rule) &rarr; AI Analysis &rarr; THEN (Proposed Action) &rarr; Approval (HITL) &rarr; Execution &rarr; Audit.
          </p>
        </div>
      </div>

      {/* Workflows Canvas / Cards */}
      <div className="space-y-4">
        {workflows.map(wf => (
          <div
            key={wf.id}
            className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-4 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
                    {wf.name}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Executions: {wf.executionsCount} times
                  </span>
                </div>
              </div>
              <Badge variant="success" size="sm">
                {wf.status}
              </Badge>
            </div>

            {/* Visual Logic Flow Steps */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-2">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                <span className="text-[10px] font-bold text-brand-blue dark:text-cyan-400 uppercase block mb-1">
                  1. Trigger
                </span>
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {wf.trigger}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  2. Rule Condition
                </span>
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {wf.condition}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-700 dark:text-purple-300">
                <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase block mb-1">
                  3. AI Analysis
                </span>
                <span className="font-medium">
                  {wf.aiAnalysis}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                <span className="text-[10px] font-bold text-brand-gold uppercase block mb-1">
                  4. Action & Approval
                </span>
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {wf.proposedAction} &bull; <strong className="text-cyan-500">{wf.approval}</strong>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block mb-1">
                  5. Audit Record
                </span>
                <span className="font-medium">
                  Immutable ledger recorded with user & agent timestamps.
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
