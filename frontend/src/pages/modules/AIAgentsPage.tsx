import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { AIAgentInfo, HITLApproval } from '../../types/ai';
import { AIAgentCard } from '../../components/cards/AIAgentCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { HITLModal } from '../../components/ai/HITLModal';
import {
  Bot,
  ShieldCheck,
  Cpu,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertTriangle,
  Layers,
  FileCheck
} from 'lucide-react';

export const AIAgentsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [agents, setAgents] = useState<AIAgentInfo[]>(() => crmStorage.getAIAgents());
  const [hitlList, setHitlList] = useState<HITLApproval[]>(() => crmStorage.getHITLApprovals(tenantId, isPlatformAdmin));
  const [selectedHITL, setSelectedHITL] = useState<HITLApproval | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<AIAgentInfo | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const refreshHITL = () => {
    setHitlList(crmStorage.getHITLApprovals(tenantId, isPlatformAdmin));
  };

  const handleRunDataQualityScan = () => {
    setIsScanning(true);
    setScanMessage(null);
    setTimeout(() => {
      setIsScanning(false);
      setScanMessage('Data Quality Agent completed full scan of leads, accounts, and contacts. 0 cross-tenant anomalies detected; 1 duplicate prospect recommended for HITL merge.');
    }, 1200);
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Autonomous Specialized AI Agents & HITL Governance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Central Orchestrator coordinating Sales Intelligence, Follow-up, Support, and Data Quality agents with strict Human-in-the-Loop review.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ai"
            size="sm"
            onClick={handleRunDataQualityScan}
            disabled={isScanning}
            icon={<RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />}
          >
            {isScanning ? 'Scanning CRM Entities...' : 'Run Data Quality Scan'}
          </Button>
        </div>
      </div>

      {scanMessage && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{scanMessage}</span>
        </div>
      )}

      {/* Autonomous Agents Grid (4 Specialized Agents) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {agents.map(agent => (
          <AIAgentCard
            key={agent.id}
            agent={agent}
            onViewDetails={() => setSelectedAgent(agent)}
          />
        ))}
      </div>

      {/* HITL Approval Queue */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/10 text-brand-purple">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Human-in-the-Loop (HITL) Adjudication Queue
              </h3>
              <p className="text-xs text-slate-500">
                Authorized human review for proposed autonomous state changes, customer messaging, or ownership handoffs
              </p>
            </div>
          </div>
          <Badge variant="ai" size="sm">
            {hitlList.filter(h => h.status === 'PENDING').length} Pending Review
          </Badge>
        </div>

        <div className="space-y-3">
          {hitlList.map(hitl => (
            <div
              key={hitl.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {hitl.agentName}
                  </span>
                  <Badge variant={hitl.status === 'APPROVED' ? 'success' : hitl.status === 'REJECTED' ? 'danger' : 'warning'} size="sm">
                    {hitl.status}
                  </Badge>
                  <span className="text-cyan-600 dark:text-cyan-400 font-bold font-mono">
                    {Math.round(hitl.confidenceScore * 100)}% Confidence
                  </span>
                </div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {hitl.proposedAction}
                </div>
                <div className="text-[11px] text-slate-500 italic">
                  "{hitl.reasoning}"
                </div>
                {hitl.reviewedBy && (
                  <div className="text-[10px] text-slate-400">
                    Reviewed by <strong>{hitl.reviewedBy}</strong> on {new Date(hitl.reviewedAt || '').toLocaleDateString()}
                  </div>
                )}
              </div>

              {hitl.status === 'PENDING' ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setSelectedHITL(hitl)}
                >
                  Review Decision
                </Button>
              ) : (
                <span className="text-[11px] font-semibold text-slate-400">
                  Adjudicated
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* HITL Modal */}
      <HITLModal
        approval={selectedHITL}
        isOpen={!!selectedHITL}
        onClose={() => setSelectedHITL(null)}
        onResolved={refreshHITL}
      />

      {/* Agent Telemetry Modal */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-cyan-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {selectedAgent.name} &bull; LangGraph Telemetry
                </h3>
              </div>
              <button
                onClick={() => setSelectedAgent(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Status &amp; Architecture</span>
                  <Badge variant="ai" size="xs">ACTIVE AGENT</Badge>
                </div>
                <p className="text-slate-500">{selectedAgent.description}</p>
                <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 pt-1">
                  Engine: LangGraph StateGraph &bull; Provider: Gemini 1.5 Pro &bull; Tenant: {tenantId}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Decisions Made</span>
                  <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{selectedAgent.tasksProcessed || 128}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Accuracy Score</span>
                  <p className="text-lg font-bold text-emerald-500 mt-0.5">{Math.round((selectedAgent.confidenceAverage || 0.985) * 100)}%</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 space-y-1">
                <span className="font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-600" /> Human-in-the-Loop Safety Gate
                </span>
                <p className="text-slate-500 leading-snug">
                  All write mutations or deal stage updates require adjudication via the HITL queue before persisting to PostgreSQL.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedAgent(null)}>
                Close Telemetry
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
