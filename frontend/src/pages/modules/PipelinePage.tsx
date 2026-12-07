import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  CheckCircle2,
  Loader2,
  Search,
  RefreshCw,
  X,
  AlertCircle,
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { LiveUpdateBadge } from '../../components/common/LiveUpdateBadge';
import { RecordChatter } from '../../components/chatter/RecordChatter';
import { ActivityPanel } from '../../components/activities/ActivityPanel';
import { DynamicCustomFieldsSection } from '../../components/customFields/DynamicCustomFieldsSection';
import { SavedViewsToolbar } from '../../components/customFields/SavedViewsToolbar';
import { DealIntelligencePanel } from '../../components/sales/DealIntelligencePanel';
import { realtimeClient } from '../../services/realtimeClient';
import {
  pipelineApi,
  PipelineKanbanCard,
  PipelineKanbanColumn,
  PipelineKanbanResponse,
} from '../../services/phase2Api';

export const PipelinePage: React.FC = () => {
  const [kanban, setKanban] = useState<PipelineKanbanResponse | null>(null);
  const [lostReasons, setLostReasons] = useState<{ id: string; reason: string; category: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [draggedCard, setDraggedCard] = useState<PipelineKanbanCard | null>(null);

  // Lost Reason modal state
  const [lostModalCard, setLostModalCard] = useState<{ card: PipelineKanbanCard; targetStage: string } | null>(null);
  const [selectedLostReasonId, setSelectedLostReasonId] = useState('');
  const [lostReasonText, setLostReasonText] = useState('');
  const [movingDealId, setMovingDealId] = useState<string | null>(null);

  // Selected card for Chatter & Activities drawer
  const [activeCard, setActiveCard] = useState<PipelineKanbanCard | null>(null);
  const [dealCustomFields, setDealCustomFields] = useState<Record<string, any>>({});
  const [savedViewNote, setSavedViewNote] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [boardRes, reasonsRes] = await Promise.all([
        pipelineApi.getKanban(search.trim() ? { search: search.trim() } : {}),
        pipelineApi.getLostReasons(),
      ]);
      setKanban(boardRes.data);
      setLostReasons(reasonsRes.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load pipeline board.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    const unsub = realtimeClient.on('DEAL_STAGE_UPDATED', () => {
      loadBoard();
    });
    return () => unsub();
  }, [loadBoard]);

  const executeMove = async (
    card: PipelineKanbanCard,
    targetStage: string,
    extra: { lostReasonId?: string; lostReasonText?: string } = {}
  ) => {
    if (card.stage === targetStage || movingDealId === card.id) return;
    setMovingDealId(card.id);
    setError(null);
    setConflictBanner(null);
    try {
      await pipelineApi.moveDeal(card.id, {
        targetStage,
        expectedVersion: card.version,
        ...extra,
      });
      await loadBoard();
    } catch (err: any) {
      if (err?.status === 409) {
        setConflictBanner(
          err?.message ||
            'Concurrent modification detected (HTTP 409). The pipeline board has been refreshed with the latest server state.'
        );
        await loadBoard();
      } else {
        setError(err?.message || 'Failed to move deal stage.');
      }
    } finally {
      setMovingDealId(null);
    }
  };

  const handleStageTarget = (card: PipelineKanbanCard, targetCol: PipelineKanbanColumn) => {
    if (card.stage === targetCol.stage) return;
    if (targetCol.isLost) {
      setLostModalCard({ card, targetStage: targetCol.stage });
      setSelectedLostReasonId(lostReasons[0]?.id || '');
      setLostReasonText('');
      return;
    }
    executeMove(card, targetCol.stage);
  };

  const columns = kanban?.columns || [];
  const allCards = columns.flatMap((c) => c.cards);
  const summary = kanban?.summary || {
    totalDeals: 0,
    totalExpectedRevenue: 0,
    totalWeightedRevenue: 0,
    wonRevenue: 0,
  };

  const dealExportHeaders = ['Deal', 'Customer', 'Stage', 'Expected ($)', 'Probability (%)', 'Weighted ($)', 'Owner'];
  const dealExportRows = allCards.map((d) => [
    d.title,
    d.customerName,
    d.stage,
    d.expectedRevenue,
    `${d.probability}%`,
    d.weightedRevenue,
    d.ownerName || 'Unassigned',
  ]);

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Sales Pipeline &amp; Weighted Forecasting
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Drag and drop deals across stages with live weighted revenue, activity indicators, and optimistic locking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LiveUpdateBadge isLiveUpdated={true} timeAgoText="Live" onRefresh={loadBoard} />
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1628] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1 rounded-md font-semibold ${
                viewMode === 'kanban' ? 'bg-brand-blue text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Card View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded-md font-semibold ${
                viewMode === 'list' ? 'bg-brand-blue text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              List
            </button>
          </div>
          <ExportButtons
            title="Sales Pipeline & Weighted Forecasting"
            filename="arsp_pipeline"
            headers={dealExportHeaders}
            rows={dealExportRows}
          />
        </div>
      </div>

      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-4">
          <div className="text-xs text-slate-500">Total Deals</div>
          <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            {summary.totalDeals}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-4">
          <div className="text-xs text-slate-500">Expected Revenue</div>
          <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            ${summary.totalExpectedRevenue.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-4">
          <div className="text-xs text-slate-500">Weighted Forecast</div>
          <div className="text-xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 mt-1">
            ${summary.totalWeightedRevenue.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-4">
          <div className="text-xs text-slate-500">Won Revenue</div>
          <div className="text-xl font-extrabold font-heading text-emerald-600 dark:text-emerald-400 mt-1">
            ${summary.wonRevenue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filter & Refresh */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <label htmlFor="pipeline-search" className="sr-only">Search deals</label>
          <input
            id="pipeline-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter deals by title or customer..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1628] text-xs text-slate-900 dark:text-white"
          />
        </div>
        <button
          type="button"
          onClick={loadBoard}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1628] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>
      <SavedViewsToolbar
        entityType="deal"
        standardFields={[
          { key: 'title', label: 'Deal Title' },
          { key: 'customer_name', label: 'Customer' },
          { key: 'value', label: 'Value' },
          { key: 'stage', label: 'Stage' },
          { key: 'status', label: 'Status' },
          { key: 'owner_name', label: 'Owner' },
        ]}
        onApplyResults={(rows, viewName) => {
          if (!rows) {
            setSavedViewNote(null);
            if (search) {
              setSearch('');
            } else {
              loadBoard();
            }
            return;
          }
          const matchedIds = new Set(rows.map((r: any) => r.id));
          setSavedViewNote(`${viewName || 'Saved View'}: ${rows.length} matching deal(s)`);
          setKanban((prev) =>
            prev
              ? {
                  ...prev,
                  columns: prev.columns.map((col) => ({
                    ...col,
                    cards: col.cards.filter((d) => matchedIds.has(d.id)),
                  })),
                }
              : prev
          );
        }}
      />
      {savedViewNote && (
        <div className="text-xs text-cyan-600 dark:text-cyan-400 font-medium">{savedViewNote}</div>
      )}

      {conflictBanner && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{conflictBanner}</span>
          </div>
          <button type="button" onClick={() => setConflictBanner(null)} aria-label="Dismiss conflict notice">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !kanban ? (
        <div className="flex items-center justify-center py-16 text-xs text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading pipeline board...</span>
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-4">
            {columns.map((col, colIdx) => (
              <div
                key={col.stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedCard) {
                    handleStageTarget(draggedCard, col);
                    setDraggedCard(null);
                  }
                }}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1C2E]/60 p-3.5 flex flex-col min-h-[480px]"
              >
                <div className="pb-2.5 mb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white font-heading flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: col.color }} />
                      {col.stage}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-bold">
                      {col.count}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>${col.totalExpectedRevenue.toLocaleString()}</span>
                    <span className="text-brand-blue dark:text-cyan-400 font-semibold">
                      W: ${col.totalWeightedRevenue.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 flex-1">
                  {col.cards.length === 0 ? (
                    <div className="text-center py-8 text-[11px] text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                      Drop deal here
                    </div>
                  ) : (
                    col.cards.map((card) => {
                      const nextCol = colIdx + 1 < columns.length ? columns[colIdx + 1] : null;
                      return (
                        <div
                          key={card.id}
                          draggable
                          onDragStart={() => setDraggedCard(card)}
                          onDragEnd={() => setDraggedCard(null)}
                          className={`p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-sm space-y-2 text-xs cursor-grab active:cursor-grabbing hover:border-brand-blue/50 transition-all ${
                            movingDealId === card.id ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveCard(card)}
                              className="font-bold text-left text-slate-900 dark:text-white hover:text-brand-blue transition-colors"
                            >
                              {card.title}
                            </button>
                            <span className="text-[10px] text-slate-400 shrink-0">v{card.version}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{card.customerName}</div>

                          <div className="flex items-center justify-between pt-1">
                            <div>
                              <div className="font-bold font-heading text-sm text-brand-blue dark:text-cyan-400">
                                ${card.expectedRevenue.toLocaleString()}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Weighted: ${card.weightedRevenue.toLocaleString()} ({card.probability}%)
                              </div>
                              {((card.mrr ?? 0) > 0 || card.utmCampaign) && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {(card.mrr ?? 0) > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                                      MRR: ${(card.mrr ?? 0).toLocaleString()}/mo
                                    </span>
                                  )}
                                  {card.utmCampaign && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px]">
                                      {card.utmCampaign}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Activity Indicators */}
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            {card.activityIndicators.overdueCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 text-[10px] font-semibold">
                                <AlertTriangle className="w-3 h-3" /> {card.activityIndicators.overdueCount} Overdue
                              </span>
                            )}
                            {card.activityIndicators.todayCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-semibold">
                                <Clock className="w-3 h-3" /> {card.activityIndicators.todayCount} Today
                              </span>
                            )}
                            {card.activityIndicators.plannedCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-[10px] font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> {card.activityIndicators.plannedCount} Planned
                              </span>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveCard(card)}
                              className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-blue"
                            >
                              Chatter &amp; Tasks
                            </button>
                            {nextCol && !col.isWon && !col.isLost && (
                              <button
                                type="button"
                                onClick={() => handleStageTarget(card, nextCol)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-blue/10 hover:bg-brand-blue hover:text-white text-brand-blue text-[11px] font-semibold transition-colors"
                              >
                                <span>{nextCol.stage}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#0F1C2E] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3 font-bold">Deal</th>
                <th className="p-3 font-bold">Customer</th>
                <th className="p-3 font-bold">Stage</th>
                <th className="p-3 font-bold">Expected</th>
                <th className="p-3 font-bold">Prob</th>
                <th className="p-3 font-bold">Weighted</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {allCards.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-[#0F1C2E]/60">
                  <td className="p-3 font-semibold">{c.title}</td>
                  <td className="p-3 text-slate-500">{c.customerName}</td>
                  <td className="p-3">
                    <select
                      aria-label={`Change stage for ${c.title}`}
                      value={c.stage}
                      onChange={(e) => {
                        const targetCol = columns.find((col) => col.stage === e.target.value);
                        if (targetCol) handleStageTarget(c, targetCol);
                      }}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F1C2E] text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-blue"
                    >
                      {columns.map((col) => (
                        <option key={col.stage} value={col.stage}>
                          {col.stage}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 font-mono">${c.expectedRevenue.toLocaleString()}</td>
                  <td className="p-3">{c.probability}%</td>
                  <td className="p-3 font-mono text-brand-blue dark:text-cyan-400">${c.weightedRevenue.toLocaleString()}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => setActiveCard(c)}
                      className="text-brand-blue font-semibold hover:underline"
                    >
                      Open Chatter
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lost Reason Modal */}
      {lostModalCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lost-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="lost-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                Mark Deal as Closed Lost
              </h2>
              <button type="button" onClick={() => setLostModalCard(null)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Select a lost reason for <strong>{lostModalCard.card.title}</strong>.
            </p>
            <div className="space-y-3">
              <div>
                <label htmlFor="lost-reason-select" className="block text-xs font-semibold mb-1">Lost Reason</label>
                <select
                  id="lost-reason-select"
                  value={selectedLostReasonId}
                  onChange={(e) => setSelectedLostReasonId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-3 py-2 text-xs"
                >
                  {lostReasons.map((r) => (
                    <option key={r.id} value={r.id}>{r.reason} ({r.category})</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lost-reason-notes" className="block text-xs font-semibold mb-1">Notes</label>
                <textarea
                  id="lost-reason-notes"
                  rows={2}
                  value={lostReasonText}
                  onChange={(e) => setLostReasonText(e.target.value)}
                  placeholder="Optional competitive or commercial context..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLostModalCard(null)} className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = lostModalCard;
                  setLostModalCard(null);
                  await executeMove(target.card, target.targetStage, {
                    lostReasonId: selectedLostReasonId || undefined,
                    lostReasonText: lostReasonText.trim() || undefined,
                  });
                }}
                className="px-4 py-1.5 text-xs rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
              >
                Confirm Closed Lost
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deal Detail Drawer with RecordChatter & ActivityPanel */}
      {activeCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="deal-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50"
        >
          <div className="w-full max-w-2xl h-full overflow-y-auto bg-[#F8FAFC] dark:bg-[#07111F] border-l border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 id="deal-drawer-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  {activeCard.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeCard.customerName} • {activeCard.stage} • ${activeCard.expectedRevenue.toLocaleString()} ({activeCard.probability}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCard(null)}
                aria-label="Close deal drawer"
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <DynamicCustomFieldsSection
              entityType="deal"
              entityId={activeCard.id}
              values={dealCustomFields}
              onChange={setDealCustomFields}
              showSaveButton
            />
            <DealIntelligencePanel dealId={activeCard.id} />
            <ActivityPanel entityType="deal" entityId={activeCard.id} title="Deal Activities" />
            <RecordChatter entityType="deal" entityId={activeCard.id} title="Deal Chatter" />
          </div>
        </div>
      )}
    </div>
  );
};
