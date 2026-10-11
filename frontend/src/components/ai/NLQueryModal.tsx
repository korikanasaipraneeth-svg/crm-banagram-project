import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { crmStorage, GlobalSearchResult } from '../../services/crmStorage';
import {
  Sparkles,
  X,
  Search,
  ArrowRight,
  Shield,
  FileCheck,
  Building2,
  Users,
  TrendingUp,
  LifeBuoy,
  CheckSquare,
  UserCheck,
  ExternalLink
} from 'lucide-react';
import { Badge } from '../common/Badge';

interface NLQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryFilter = 'ALL' | 'LEAD' | 'CUSTOMER' | 'DEAL' | 'TICKET' | 'TASK' | 'EMPLOYEE';

export const NLQueryModal: React.FC<NLQueryModalProps> = ({ isOpen, onClose }) => {
  const { tenantId, currentUser, isPlatformAdmin } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('ALL');
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [resultData, setResultData] = useState<{
    results: GlobalSearchResult[];
    totalCount: number;
    categoryCounts: Record<string, number>;
    explanation?: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize or perform default search when modal opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveCategory('ALL');
      setSelectedIndex(-1);
      // Run initial search showing available records in tenant
      const initial = crmStorage.universalGlobalSearch('', tenantId, isPlatformAdmin, currentUser?.role);
      setResultData({
        results: initial.results,
        totalCount: initial.totalCount,
        categoryCounts: initial.categoryCounts,
        explanation: `Showing all indexed CRM records in tenant ${currentUser?.organizationName || 'Acme Global'}.`,
      });
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, tenantId, isPlatformAdmin, currentUser?.role, currentUser?.organizationName]);

  if (!isOpen) return null;

  const sampleQueries = [
    'Apex Cloud',
    'Deals at risk',
    'High value leads',
    'Open tickets',
    'David Chen',
    'Overdue tasks',
  ];

  const handleExecute = (searchQuery: string) => {
    const q = searchQuery.trim();
    setIsProcessing(true);

    // Natural language query & multi-entity keyword resolution
    const searchRes = crmStorage.universalGlobalSearch(q, tenantId, isPlatformAdmin, currentUser?.role);
    const nlRes = crmStorage.queryCRMByNaturalLanguage(q, tenantId, isPlatformAdmin, currentUser?.role);

    setResultData({
      results: searchRes.results,
      totalCount: searchRes.totalCount,
      categoryCounts: searchRes.categoryCounts,
      explanation: nlRes.explanation,
    });
    setSelectedIndex(-1);
    setIsProcessing(false);

    if (q) {
      // Record immutable audit log
      crmStorage.createAuditRecord({
        tenantId,
        agentId: 'agent-universal-search',
        agentName: 'Universal CRM Global Search Engine',
        triggeringUserId: currentUser?.id || 'anon',
        triggeringUserName: currentUser?.name || 'User',
        proposedAction: `CRM Global Search: "${q}"`,
        reasoning: nlRes.explanation,
        sourceDataRefs: [`Matched ${searchRes.totalCount} records across tenant ${tenantId}`],
        confidenceScore: 0.98,
        decision: 'AUTO_EXECUTED',
        executedAction: 'Resolved universal entity index with strict multi-tenant boundary isolation.',
        systemResult: 'SUCCESS',
      });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    handleExecute(val);
  };

  const handleNavigateToResult = (targetUrl: string) => {
    onClose();
    navigate(targetUrl);
  };

  // Keyboard Navigation: Arrow Up / Down and Enter
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const filteredResults =
      resultData?.results.filter((r) => activeCategory === 'ALL' || r.type === activeCategory) || [];

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredResults.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && filteredResults[selectedIndex]) {
        handleNavigateToResult(filteredResults[selectedIndex].targetUrl);
      } else if (filteredResults.length > 0) {
        handleNavigateToResult(filteredResults[0].targetUrl);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const filteredItems =
    resultData?.results.filter((r) => activeCategory === 'ALL' || r.type === activeCategory) || [];

  const getEntityIcon = (type: GlobalSearchResult['type']) => {
    switch (type) {
      case 'LEAD':
        return <UserCheck className="w-4 h-4 text-blue-400" />;
      case 'CUSTOMER':
        return <Building2 className="w-4 h-4 text-emerald-400" />;
      case 'DEAL':
        return <TrendingUp className="w-4 h-4 text-amber-400" />;
      case 'TICKET':
        return <LifeBuoy className="w-4 h-4 text-rose-400" />;
      case 'TASK':
        return <CheckSquare className="w-4 h-4 text-purple-400" />;
      case 'EMPLOYEE':
        return <Users className="w-4 h-4 text-cyan-400" />;
    }
  };

  const getEntityBadgeClasses = (type: GlobalSearchResult['type']) => {
    switch (type) {
      case 'LEAD':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'CUSTOMER':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'DEAL':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'TICKET':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'TASK':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'EMPLOYEE':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-3xl border border-slate-700/80 bg-[#0B1426] text-white shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Gradient */}
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-blue via-indigo-500 to-cyan-400" />

        <div className="p-6 pb-3 border-b border-white/10">
          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-heading text-white">
                  Universal CRM Global Search
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Tenant Scope: <strong className="text-slate-200">{currentUser?.organizationName || 'Acme Global'}</strong>
                  </span>
                  <span>&bull;</span>
                  <span>6 Collections Indexed</span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search Input Box */}
          <div className="relative mt-2">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Search leads, customers, deals, tickets, tasks, employees..."
              className="w-full px-4 py-3.5 pl-12 pr-28 rounded-2xl bg-surface-dark-elevated/90 border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition-all shadow-inner"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
            <div className="absolute right-3 top-2.5 flex items-center gap-1.5">
              <kbd className="hidden sm:inline-flex items-center px-2 py-1 text-[10px] font-mono text-slate-400 bg-white/5 rounded border border-white/10">
                ESC
              </kbd>
              <kbd className="hidden sm:inline-flex items-center px-2 py-1 text-[10px] font-mono text-slate-400 bg-white/5 rounded border border-white/10">
                ↵
              </kbd>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 text-xs no-scrollbar">
            {[
              { id: 'ALL', label: 'All Records', count: resultData?.categoryCounts.ALL || 0 },
              { id: 'LEAD', label: 'Leads', count: resultData?.categoryCounts.LEAD || 0 },
              { id: 'CUSTOMER', label: 'Customers', count: resultData?.categoryCounts.CUSTOMER || 0 },
              { id: 'DEAL', label: 'Deals', count: resultData?.categoryCounts.DEAL || 0 },
              { id: 'TICKET', label: 'Tickets', count: resultData?.categoryCounts.TICKET || 0 },
              { id: 'TASK', label: 'Tasks', count: resultData?.categoryCounts.TASK || 0 },
              { id: 'EMPLOYEE', label: 'Team', count: resultData?.categoryCounts.EMPLOYEE || 0 },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id as CategoryFilter);
                  setSelectedIndex(-1);
                }}
                className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeCategory === cat.id
                    ? 'bg-brand-blue text-white shadow-md font-semibold'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeCategory === cat.id ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Suggestion Chips */}
        {query === '' && (
          <div className="px-6 py-2.5 bg-white/[0.02] border-b border-white/5 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] text-slate-400 mr-1 font-medium">Quick Suggestions:</span>
            {sampleQueries.map((sq, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(sq);
                  handleExecute(sq);
                }}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                "{sq}"
              </button>
            ))}
          </div>
        )}

        {/* Results List Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5 max-h-[50vh]">
          {resultData?.explanation && query.trim() !== '' && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 flex items-start gap-2 mb-3">
              <FileCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>{resultData.explanation}</span>
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Search className="w-10 h-10 mx-auto text-slate-600 mb-2 opacity-50" />
              <div className="text-sm font-semibold text-slate-300">
                No matching records found for "{query}".
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Try searching by contact name, company account, deal title, ticket number, task subject, or employee name.
              </p>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <div
                  key={item.id}
                  onClick={() => handleNavigateToResult(item.targetUrl)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`group p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-brand-blue/20 border-cyan-400/60 shadow-lg shadow-cyan-500/10'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${getEntityBadgeClasses(
                        item.type
                      )}`}
                    >
                      {getEntityIcon(item.type)}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors truncate">
                          {item.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getEntityBadgeClasses(
                            item.type
                          )}`}
                        >
                          {item.typeLabel}
                        </span>
                        {item.status && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-slate-300 border border-white/10">
                            {item.status}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-400 mt-0.5 truncate font-medium">
                        {item.subtitle}
                      </div>

                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {item.details}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNavigateToResult(item.targetUrl);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 group-hover:bg-cyan-500 group-hover:text-slate-900 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 bg-black/40 border-t border-white/10 px-6 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-white">{filteredItems.length}</strong> of{' '}
              <strong className="text-white">{resultData?.totalCount || 0}</strong> results
            </span>
            <span className="hidden sm:inline">&bull;</span>
            <span className="hidden sm:inline">Use ↑ ↓ keys to navigate, ↵ to open</span>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
export default NLQueryModal;
