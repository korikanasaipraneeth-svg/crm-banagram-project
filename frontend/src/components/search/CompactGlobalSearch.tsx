import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { searchApi, SearchApiResponse } from '../../services/searchApi';
import { searchDashboardNavigation } from '../../services/navigationSearch';
import { isCustomerRole } from '../../utils/roleUtils';
import { useRecentSearches, RecentSearchItem } from '../../hooks/useRecentSearches';
import { crmStorage, GlobalSearchResult } from '../../services/crmStorage';
import {
  Search,
  Sparkles,
  X,
  RotateCcw,
  UserCheck,
  Building2,
  TrendingUp,
  LifeBuoy,
  CheckSquare,
  Users,
  ArrowRight,
  Loader2,
  FileCheck,
  ExternalLink,
  Trash2,
  Compass,
  AlertCircle
} from 'lucide-react';

interface CompactGlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export const CompactGlobalSearch: React.FC<CompactGlobalSearchProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
}) => {
  const { tenantId, currentUser, isPlatformAdmin } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [searchResponse, setSearchResponse] = useState<SearchApiResponse | null>(null);
  const [allCounts, setAllCounts] = useState<Record<string, number> | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [nlExplanation, setNlExplanation] = useState<string | null>(null);

  const { recentSearches, addSearch, removeSearch, clearAllSearches } = useRecentSearches();

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const debounceTimerRef = useRef<any>(null);
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({});

  // Dynamic anchoring relative to #global-search-trigger
  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const trigger = document.getElementById('global-search-trigger');
      const isMobile = window.innerWidth < 640;

      if (isMobile) {
        setPanelStyle({
          position: 'fixed',
          top: 8,
          left: 8,
          right: 8,
          width: 'calc(100vw - 16px)',
          maxWidth: 'calc(100vw - 16px)',
        });
      } else if (trigger) {
        const rect = trigger.getBoundingClientRect();
        const panelWidth = Math.min(640, window.innerWidth - 32);
        // Align left with trigger, constrained within viewport bounds
        const left = Math.max(12, Math.min(rect.left, window.innerWidth - panelWidth - 16));
        setPanelStyle({
          position: 'fixed',
          top: Math.max(8, rect.top),
          left,
          width: panelWidth,
        });
      } else {
        setPanelStyle({
          position: 'fixed',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          width: Math.min(640, window.innerWidth - 32),
        });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  // Auto-focus input when search panel opens
  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery || '');
      setSelectedCategory('ALL');
      setSelectedIndex(-1);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);

      if (initialQuery) {
        performSearch(initialQuery, 'ALL');
      }
    } else {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    }
  }, [isOpen, initialQuery]);

  // Handle clicking outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Auto-scroll selected item into view during arrow key navigation
  useEffect(() => {
    if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  // Execute search API call with debounce
  const performSearch = useCallback(
    async (q: string, category: string) => {
      const trimmed = q.trim();
      if (!trimmed) {
        setSearchResponse(null);
        setAllCounts(null);
        setSearchError(null);
        setNlExplanation(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setSearchError(null);
      try {
        const navMatches = category === 'ALL' ? searchDashboardNavigation(trimmed, currentUser?.role) : [];
        const resp = await searchApi.search(
          trimmed,
          category,
          20,
          tenantId,
          currentUser?.role,
          isPlatformAdmin
        );

        const mergedResults = category === 'ALL' ? [...navMatches, ...(resp.results || [])] : (resp.results || []);
        const mergedCounts = {
          ...(resp.counts || {}),
          ALL:
            category === 'ALL'
              ? (resp.counts?.ALL ?? (resp.results || []).length) + navMatches.length
              : allCounts?.ALL ?? (resp.counts?.ALL ?? 0),
        };
        if (category === 'ALL') {
          setAllCounts(mergedCounts);
        }

        setSearchResponse({
          ...resp,
          totalCount: mergedResults.length,
          counts: mergedCounts,
          results: mergedResults,
        });
        setSelectedIndex(-1);

        // Check if query triggers natural language understanding
        const nlRes = crmStorage.queryCRMByNaturalLanguage(
          trimmed,
          tenantId,
          isPlatformAdmin,
          currentUser?.role
        );
        if (nlRes && nlRes.category !== 'General Search') {
          setNlExplanation(nlRes.explanation);
        } else {
          setNlExplanation(null);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error('[CompactGlobalSearch] Search failed:', err);
          const navMatches = category === 'ALL' ? searchDashboardNavigation(trimmed, currentUser?.role) : [];
          if (navMatches.length > 0) {
            setSearchResponse({
              success: true,
              query: trimmed,
              totalCount: navMatches.length,
              counts: { ALL: navMatches.length },
              results: navMatches,
            });
          } else {
            setSearchError('Search service temporarily unavailable. Please try again.');
          }
        }
      } finally {
        setIsLoading(false);
      }
    },
    [tenantId, currentUser?.role, isPlatformAdmin, allCounts?.ALL]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!val.trim()) {
      setSearchResponse(null);
      setNlExplanation(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      performSearch(val, selectedCategory);
    }, 180);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    performSearch(query, cat);
  };

  const handleSelectRecent = (q: string) => {
    setQuery(q);
    performSearch(q, selectedCategory);
    inputRef.current?.focus();
  };

  const handleNavigateToResult = (targetUrl: string, recordTitle?: string) => {
    if (query.trim()) {
      addSearch(query.trim());
    } else if (recordTitle) {
      addSearch(recordTitle);
    }
    onClose();
    navigate(targetUrl);
  };

  // Keyboard navigation: ArrowUp, ArrowDown, Enter, Escape
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = searchResponse?.results || [];

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) {
        setSelectedIndex(prev => (prev < items.length - 1 ? prev + 1 : 0));
      } else if (recentSearches.length > 0 && !query.trim()) {
        setSelectedIndex(prev => (prev < recentSearches.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : items.length - 1));
      } else if (recentSearches.length > 0 && !query.trim()) {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : recentSearches.length - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && items[selectedIndex]) {
        handleNavigateToResult(items[selectedIndex].targetUrl, items[selectedIndex].title);
      } else if (selectedIndex >= 0 && !query.trim() && recentSearches[selectedIndex]) {
        handleSelectRecent(recentSearches[selectedIndex].query);
      } else if (items.length > 0) {
        handleNavigateToResult(items[0].targetUrl, items[0].title);
      } else if (query.trim()) {
        addSearch(query.trim());
        performSearch(query, selectedCategory);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  const results = searchResponse?.results || [];
  const counts = (selectedCategory === 'ALL' ? searchResponse?.counts : allCounts || searchResponse?.counts) || {};
  const hasQuery = query.trim().length > 0;

  const getEntityIcon = (type: GlobalSearchResult['type']) => {
    switch (type) {
      case 'NAVIGATION':
        return <Compass className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />;
      case 'LEAD':
        return <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      case 'CUSTOMER':
        return <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case 'DEAL':
        return <TrendingUp className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case 'TICKET':
        return <LifeBuoy className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      case 'TASK':
        return <CheckSquare className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />;
      case 'EMPLOYEE':
        return <Users className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />;
      default:
        return <Search className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const getEntityBadgeStyle = (type: GlobalSearchResult['type']) => {
    switch (type) {
      case 'NAVIGATION':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40';
      case 'LEAD':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40';
      case 'CUSTOMER':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40';
      case 'DEAL':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40';
      case 'TICKET':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40';
      case 'TASK':
        return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40';
      case 'EMPLOYEE':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/40';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Light subtle backdrop overlay to capture outside clicks and dim background lightly */}
      <div 
        className="fixed inset-0 z-40 bg-slate-900/15 dark:bg-black/30 backdrop-blur-[1px] transition-opacity" 
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Compact Floating Search Panel anchored dynamically relative to trigger */}
      <div
        ref={dropdownRef}
        role="dialog"
        aria-label="CRM Global Search"
        aria-modal="true"
        style={panelStyle}
        className="z-50 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 transition-all text-slate-800 dark:text-slate-100"
      >
        {/* Top Input Bar with Search Icon and Controls */}
        <div className="relative flex items-center px-3.5 py-2.5 sm:py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          {isLoading ? (
            <Loader2 className="w-4 h-4 text-brand-blue dark:text-cyan-400 animate-spin shrink-0 mr-2.5" />
          ) : (
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mr-2.5" />
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Search CRM or type a query..."
            className="flex-1 bg-transparent text-sm sm:text-base font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none min-w-0"
            aria-label="Search query"
          />

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearchResponse(null);
                  setNlExplanation(null);
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Clear query"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}

            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 text-[10px] font-bold">
              <Sparkles className="w-2.5 h-2.5" />
              AI
            </span>

            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
              ESC
            </kbd>
          </div>
        </div>

        {/* Category Filters Bar (Active when querying) */}
        {hasQuery && (
          <div className="flex items-center gap-1 px-3.5 py-2 overflow-x-auto border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 scrollbar-none text-xs">
            {[
              { id: 'ALL', label: 'All Results', count: counts.ALL || results.length },
              { id: 'LEAD', label: 'Leads', count: counts.LEAD || 0 },
              { id: 'CUSTOMER', label: 'Customers', count: counts.CUSTOMER || 0 },
              { id: 'DEAL', label: 'Deals', count: counts.DEAL || 0 },
              { id: 'TICKET', label: 'Tickets', count: counts.TICKET || 0 },
              { id: 'TASK', label: 'Tasks', count: counts.TASK || 0 },
              { id: 'EMPLOYEE', label: 'Employees', count: counts.EMPLOYEE || 0 },
            ]
              .filter(tab => tab.id === 'ALL' || (isCustomerRole(currentUser?.role) ? (tab.id === 'CUSTOMER' || tab.id === 'TICKET') : true))
              .map(tab => (
                <button
                  key={tab.id}
                  onClick={() => handleCategoryChange(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    selectedCategory === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      selectedCategory === tab.id
                        ? 'bg-brand-blue/10 dark:bg-cyan-500/20 text-brand-blue dark:text-cyan-300'
                        : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
          </div>
        )}

        {/* Content Body: Recent Searches vs Matching Results */}
        <div className="max-h-[62vh] sm:max-h-[460px] overflow-y-auto overscroll-contain py-2 custom-scrollbar">
          {/* AI Explanation Banner if Natural Language was queried */}
          {nlExplanation && hasQuery && (
            <div className="mx-3 mb-2 p-2.5 rounded-xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/40 text-xs text-purple-900 dark:text-purple-200 flex items-start gap-2">
              <FileCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{nlExplanation}</div>
            </div>
          )}

          {/* 1. STATE A: Input is Empty -> Show RECENT SEARCHES (Exact Screenshot 1 design) */}
          {!hasQuery && (
            <div>
              <div className="px-3.5 pt-1.5 pb-2 flex items-center justify-between">
                <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 text-[10px] font-bold tracking-wider uppercase">
                  RECENT SEARCHES
                </span>
                {recentSearches.length > 0 && (
                  <button
                    onClick={clearAllSearches}
                    className="text-[11px] text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors font-medium flex items-center gap-1 cursor-pointer"
                  >
                    Clear history
                  </button>
                )}
              </div>

              {recentSearches.length === 0 ? (
                <div className="px-4 py-8 text-center text-slate-400 dark:text-slate-500">
                  <RotateCcw className="w-5 h-5 mx-auto mb-2 opacity-40" />
                  <p className="text-xs font-medium">No recent searches</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Search by company name, contact, deal title, or ticket number.
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {recentSearches.map((item, idx) => {
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectRecent(item.query)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`group px-3.5 py-2 flex items-center justify-between cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {/* Screenshot 1: Counter-clockwise history icon */}
                          <RotateCcw className="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 shrink-0" />
                          <span className="text-xs font-medium truncate">{item.query}</span>
                        </div>

                        {/* Screenshot 1: Individual 'x' remove button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSearch(item.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all shrink-0 ml-2"
                          title="Remove from history"
                          aria-label={`Remove ${item.query} from history`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. STATE B: Query entered -> Matching Results */}
          {hasQuery && (
            <div>
              {searchError && (
                <div className="mx-3 mb-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}
              {results.length === 0 && !isLoading ? (
                <div className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                  <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                    <Search className="w-5 h-5 opacity-60" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    No matching records found for "{query}"
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">
                    Try searching for another keyword, company name, contact, deal or ticket ID.
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5 px-1.5">
                  {results.map((item, idx) => {
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        onClick={() => handleNavigateToResult(item.targetUrl, item.title)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`group p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 border ${
                          isSelected
                            ? 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60 shadow-2xs'
                            : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {/* Entity Type Icon */}
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${getEntityBadgeStyle(item.type)}`}>
                            {getEntityIcon(item.type)}
                          </div>

                          {/* Record Info */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-brand-blue dark:group-hover:text-cyan-400 transition-colors truncate">
                                {item.title}
                              </span>
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border ${getEntityBadgeStyle(item.type)}`}>
                                {item.typeLabel}
                              </span>
                              {item.status && (
                                <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                  {item.status}
                                </span>
                              )}
                            </div>

                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate font-medium">
                              {item.subtitle}
                            </div>

                            {item.details && (
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                {item.details}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Open Action Indicator */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNavigateToResult(item.targetUrl, item.title);
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all ${
                              isSelected
                                ? 'bg-brand-blue dark:bg-cyan-500 text-white dark:text-slate-950 shadow-2xs'
                                : 'text-slate-400 group-hover:text-brand-blue dark:group-hover:text-cyan-400'
                            }`}
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Compact Footer */}
        <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 select-none">
          <div className="flex items-center gap-2 truncate">
            {hasQuery ? (
              <span>
                Found <strong className="text-slate-800 dark:text-slate-200">{results.length}</strong> matching records
              </span>
            ) : (
              <span>Search across all CRM collections</span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px]">
              <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">↑↓</kbd>
              <span>to navigate</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px]">
              <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">↵</kbd>
              <span>to open</span>
            </span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

export default CompactGlobalSearch;
