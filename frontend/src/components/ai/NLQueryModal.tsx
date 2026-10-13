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
  ExternalLink,
  Layers,
  Command,
  CornerDownLeft,
  Loader2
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
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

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

  // Auto-scroll selected item into view during keyboard navigation
  useEffect(() => {
    if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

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
              className="w-full px-4 py-3.5 pl-12 pr-24 rounded-2xl bg-white/[0.04] border border-white/15 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400/80 transition-all shadow-inner"
            />
            {isProcessing ? (
              <Loader2 className="w-5 h-5 text-cyan-400 absolute left-4 top-3.5 animate-spin" />
            ) : (
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
            )}
            <div className="absolute right-3 top-2.5 flex items-center gap-1.5">
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    handleExecute('');
                    inputRef.current?.focus();
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white/5 rounded border border-white/10 shadow-2xs">
                    ESC
                  </kbd>
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white/5 rounded border border-white/10 shadow-2xs">
                    ↵
                  </kbd>
                </>
              )}
            </div>
          </div>

          {/* Category Filter Pills (No native scrollbar!) */}
          <div className="flex items-center gap-2 overflow-x-auto pt-3 pb-1 text-xs no-scrollbar scrollbar-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden select-none">
            {[
              { id: 'ALL', label: 'All Records', count: resultData?.categoryCounts.ALL || 0, icon: <Layers className="w-3.5 h-3.5" /> },
              { id: 'LEAD', label: 'Leads', count: resultData?.categoryCounts.LEAD || 0, icon: <UserCheck className="w-3.5 h-3.5" /> },
              { id: 'CUSTOMER', label: 'Customers', count: resultData?.categoryCounts.CUSTOMER || 0, icon: <Building2 className="w-3.5 h-3.5" /> },
              { id: 'DEAL', label: 'Deals', count: resultData?.categoryCounts.DEAL || 0, icon: <TrendingUp className="w-3.5 h-3.5" /> },
              { id: 'TICKET', label: 'Tickets', count: resultData?.categoryCounts.TICKET || 0, icon: <LifeBuoy className="w-3.5 h-3.5" /> },
              { id: 'TASK', label: 'Tasks', count: resultData?.categoryCounts.TASK || 0, icon: <CheckSquare className="w-3.5 h-3.5" /> },
              { id: 'EMPLOYEE', label: 'Team', count: resultData?.categoryCounts.EMPLOYEE || 0, icon: <Users className="w-3.5 h-3.5" /> },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id as CategoryFilter);
                  setSelectedIndex(-1);
                }}
                className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all cursor-pointer flex items-center gap-2 text-xs select-none ${
                  activeCategory === cat.id
                    ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white shadow-md shadow-blue-500/25 ring-1 ring-blue-400/50 font-semibold'
                    : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white border border-white/10 hover:border-white/20'
                }`}
              >
                <span className={activeCategory === cat.id ? 'text-white' : 'text-slate-400'}>
                  {cat.icon}
                </span>
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${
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
          <div className="px-6 py-2.5 bg-white/[0.02] border-b border-white/5 flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Quick Suggestions:</span>
            </div>
            {sampleQueries.map((sq, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(sq);
                  handleExecute(sq);
                }}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-gradient-to-r hover:from-blue-600/20 hover:to-cyan-500/20 border border-white/10 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition-all cursor-pointer flex items-center gap-1 group shadow-2xs"
              >
                <span className="text-slate-500 group-hover:text-cyan-400 font-mono">#</span>
                <span>{sq}</span>
              </button>
            ))}
          </div>
        )}

        {/* Results List Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5 max-h-[50vh] custom-scrollbar">
          {resultData?.explanation && query.trim() !== '' && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 flex items-start gap-2 mb-3">
              <FileCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>{resultData.explanation}</span>
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="py-14 text-center text-slate-400 space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-500">
                <Search className="w-6 h-6 opacity-60" />
              </div>
              <div className="text-sm font-semibold text-slate-200">
                No matching records found for "{query}".
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Try searching by contact name, company account, deal title, ticket number, task subject, or employee name.
              </p>
              {query && (
                <button
                  onClick={() => {
                    setQuery('');
                    handleExecute('');
                    inputRef.current?.focus();
                  }}
                  className="text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-4 cursor-pointer pt-1"
                >
                  Clear search to see all records
                </button>
              )}
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => handleNavigateToResult(item.targetUrl)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`group p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-gradient-to-r from-blue-600/20 via-indigo-600/15 to-cyan-500/10 border-cyan-400/60 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-400/30'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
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
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/5 text-slate-300 border border-white/10">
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
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                          : 'bg-white/10 text-slate-200 group-hover:bg-cyan-500 group-hover:text-slate-950'
                      }`}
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
            <span className="hidden sm:inline text-slate-600">&bull;</span>
            <div className="hidden sm:flex items-center gap-2 text-slate-400">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white/5 rounded border border-white/10 text-slate-300">↑</kbd>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white/5 rounded border border-white/10 text-slate-300">↓</kbd>
                <span>to navigate</span>
              </span>
              <span className="text-slate-600">&bull;</span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white/5 rounded border border-white/10 text-slate-300">↵</kbd>
                <span>to open</span>
              </span>
              <span className="text-slate-600">&bull;</span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white/5 rounded border border-white/10 text-slate-300">ESC</kbd>
                <span>to dismiss</span>
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
export default NLQueryModal;
