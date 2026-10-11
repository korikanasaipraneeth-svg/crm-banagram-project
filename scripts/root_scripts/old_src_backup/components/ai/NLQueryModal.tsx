import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import {
  Sparkles,
  X,
  Search,
  ArrowRight,
  Shield,
  Clock,
  Layers,
  FileCheck
} from 'lucide-react';
import { Badge } from '../common/Badge';

interface NLQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NLQueryModal: React.FC<NLQueryModalProps> = ({ isOpen, onClose }) => {
  const { tenantId, currentUser, isPlatformAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{
    category: string;
    count: number;
    items: any[];
    explanation: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const sampleQueries = [
    'Show deals at risk this month',
    'Which high value leads have AI score > 80?',
    'Which customers have open support issues?',
    'Show upcoming enterprise contract renewals',
  ];

  const handleExecute = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setQuery(searchQuery);
    setIsProcessing(true);

    setTimeout(() => {
      const res = crmStorage.queryCRMByNaturalLanguage(searchQuery, tenantId, isPlatformAdmin);
      setResult(res);
      setIsProcessing(false);

      // Record immutable audit log
      crmStorage.createAuditRecord({
        tenantId,
        agentId: 'agent-nl-crm',
        agentName: 'Natural Language CRM Query Engine',
        triggeringUserId: currentUser?.id || 'anon',
        triggeringUserName: currentUser?.name || 'User',
        proposedAction: `Natural Language Query: "${searchQuery}"`,
        reasoning: res.explanation,
        sourceDataRefs: [`Returned ${res.count} records in category ${res.category}`],
        confidenceScore: 0.96,
        decision: 'AUTO_EXECUTED',
        executedAction: 'Resolved structured query while enforcing RBAC/ABAC and tenant isolation.',
        systemResult: 'SUCCESS',
      });
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-2xl border border-cyan-500/30 bg-[#0B1628] text-white shadow-2xl overflow-hidden">
        {/* Decorative Top Gradient */}
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-blue via-purple-500 to-cyan-400" />

        <div className="p-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-500/20 text-cyan-400 border border-purple-500/30">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold font-heading text-white">
                  Enterprise Natural-Language CRM Interface
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Shield className="w-3 h-3 text-emerald-400" />
                  <span>Tenant Isolated: <strong className="text-slate-200">{currentUser?.organizationName}</strong></span>
                  <span>&bull;</span>
                  <span>RBAC Enforced</span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Input Box */}
          <div className="my-5">
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleExecute(query)}
                placeholder="Ask any CRM question (e.g. 'Show deals at risk this month')..."
                className="w-full px-4 py-3 pl-11 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all"
                autoFocus
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <button
                onClick={() => handleExecute(query)}
                disabled={isProcessing || !query.trim()}
                className="absolute right-2 top-2 px-3 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-xs font-semibold text-white transition-all disabled:opacity-50"
              >
                {isProcessing ? 'Analyzing...' : 'Run Query'}
              </button>
            </div>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              <span className="text-[11px] text-slate-400 self-center mr-1">Suggestions:</span>
              {sampleQueries.map((sq, i) => (
                <button
                  key={i}
                  onClick={() => handleExecute(sq)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-cyan-300 transition-colors text-left"
                >
                  "{sq}"
                </button>
              ))}
            </div>
          </div>

          {/* Results Area */}
          {result && (
            <div className="mt-4 p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FileCheck className="w-3.5 h-3.5" />
                  {result.category} ({result.count} Found)
                </span>
                <Badge variant="ai" size="sm">Grounded Resolution</Badge>
              </div>

              <p className="text-xs text-slate-300 italic border-l-2 border-cyan-400 pl-2.5">
                "{result.explanation}"
              </p>

              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {result.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-white/5 border border-white/5 flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {item.name || `${item.firstName} ${item.lastName}` || item.issue || item.company}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.status && <span className="mr-2">Status: <strong>{item.status}</strong></span>}
                        {item.value && <span className="mr-2 text-brand-gold">Value: ${item.value.toLocaleString()}</span>}
                        {item.aiScore && <span className="text-cyan-400">AI Score: {item.aiScore}</span>}
                        {item.riskScore && <span className="text-rose-400">Risk Score: {item.riskScore} ({item.riskLevel})</span>}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
