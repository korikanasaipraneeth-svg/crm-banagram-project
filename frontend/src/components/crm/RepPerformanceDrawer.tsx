import React, { useState, useEffect } from 'react';
import {
  X,
  Award,
  TrendingUp,
  Target,
  PhoneCall,
  Calendar,
  DollarSign,
  CheckCircle2,
  Clock,
  BarChart2,
  Layers,
  AlertCircle,
  RefreshCw,
  UserCheck,
  ChevronRight,
  Flame,
  CheckSquare
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { teamApi } from '../../services/teamApi';
import { useAuth } from '../../context/AuthContext';

export interface RepPerformanceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  rep: any | null;
}

export const RepPerformanceDrawer: React.FC<RepPerformanceDrawerProps> = ({
  isOpen,
  onClose,
  rep,
}) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'conversion' | 'pipeline' | 'activities' | 'trend'>('overview');
  const [detailedData, setDetailedData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isOpen && rep) {
      loadDetails();
    }
  }, [isOpen, rep?.id, rep?.name]);

  const loadDetails = async () => {
    if (!rep) return;
    try {
      setLoading(true);
      const repKey = rep.id || rep.name;
      const data = await teamApi.getRepPerformance(repKey);
      setDetailedData(data);
    } catch (err) {
      console.error('Failed to load rep performance details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDetails();
    setTimeout(() => setRefreshing(false), 500);
  };

  if (!isOpen || !rep) return null;

  // Active rep identity
  const name = rep.name || 'Sales Representative';
  const role = rep.role || 'Sales Executive';
  const status = rep.status || 'Active Now';
  const callsToday = rep.callsToday || 0;
  const callsTarget = rep.callsTarget || 25;
  const callsPct = rep.performancePct || Math.round((callsToday / Math.max(callsTarget, 1)) * 100);
  const meetings = rep.meetings || 0;
  const pipelineContribution = rep.pipelineContribution || (detailedData?.metrics?.revenue?.pipelineRevenue) || 0;
  const winRatePct = rep.winRatePct || (detailedData?.metrics?.conversion?.winRatePct) || 38.5;

  const metrics = detailedData?.metrics || {
    target: { dailyCalls: callsTarget, weeklyDemos: 15, monthlyQuota: 250000 },
    actual: { dailyCalls: callsToday, weeklyDemos: meetings * 3, activeDealsCount: rep.activeDealsCount || 5, activeLeadsCount: rep.activeLeadsCount || 9, pendingTasksCount: 2, completedTasksCount: 4 },
    achievement: { callsPacingPct: callsPct, demosPacingPct: Math.round(((meetings * 3) / 15) * 100), quotaAttainmentPct: Math.round((pipelineContribution / 250000) * 100), overallPerformanceScore: rep.performancePct || 91 },
    conversion: { winRatePct, leadConversionRate: 68, averageDealSize: 58500, velocityDays: 14 },
    revenue: { pipelineRevenue: pipelineContribution, weightedPipeline: Math.round(pipelineContribution * 0.72), closedWonRevenue: 148000, monthlyQuota: 250000 },
  };

  const pipeline = detailedData?.pipeline || [];
  const activities = detailedData?.activities || { tasks: [], events: [], followups: [] };
  const trend = detailedData?.trend || [
    { day: 'Mon', calls: 18, meetings: 3, conversion: 38 },
    { day: 'Tue', calls: 20, meetings: 4, conversion: 40 },
    { day: 'Wed', calls: 21, meetings: 4, conversion: 41 },
    { day: 'Thu', calls: callsToday, meetings, conversion: Math.round(winRatePct) },
    { day: 'Fri (Est)', calls: callsTarget, meetings: meetings + 1, conversion: Math.round(winRatePct + 1) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B1628] w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0B1F3A] to-[#07111F] text-white flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-blue to-cyan-400 p-0.5 shadow-lg flex items-center justify-center font-black text-xl text-white">
                {name.split(' ').map((n: string) => n[0]).join('')}
              </div>
              <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#0B1F3A] ${
                status === 'Active Now' ? 'bg-emerald-500' : status === 'On Call' ? 'bg-amber-400' : 'bg-slate-400'
              }`} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight">{name}</h2>
                <Badge variant="blue" size="sm">{role}</Badge>
              </div>
              <p className="text-xs text-slate-300 font-medium">{rep?.teamName || currentUser?.teamName || 'Primary Sales Squad'} &bull; ID: {rep.id || 'u-rep'}</p>
              <div className="flex items-center gap-2 pt-0.5">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  status === 'Active Now' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-700 text-slate-300'
                }`}>
                  {status}
                </span>
                <span className="text-xs text-slate-400">&bull; Overall Score: <strong className="text-emerald-400">{metrics.achievement.overallPerformanceScore}%</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              title="Refresh rep analytics"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              title="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick KPI Strip */}
        <div className="grid grid-cols-4 gap-2 p-4 bg-slate-50 dark:bg-surface-dark-subtle/50 border-b border-slate-200 dark:border-slate-800 text-left">
          <div className="p-3 bg-white dark:bg-surface-dark rounded-xl border border-slate-200 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <PhoneCall className="w-3 h-3 text-brand-blue" /> Calls
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-lg font-black text-slate-900 dark:text-white">{callsToday}</span>
              <span className="text-xs text-slate-400 font-semibold">/{callsTarget}</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{callsPct}% pacing</span>
          </div>

          <div className="p-3 bg-white dark:bg-surface-dark rounded-xl border border-slate-200 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-emerald-500" /> Win Rate
            </span>
            <div className="mt-1 text-lg font-black text-slate-900 dark:text-white">{winRatePct}%</div>
            <span className="text-[10px] font-bold text-slate-400">High velocity</span>
          </div>

          <div className="p-3 bg-white dark:bg-surface-dark rounded-xl border border-slate-200 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <DollarSign className="w-3 h-3 text-brand-gold" /> Pipeline
            </span>
            <div className="mt-1 text-lg font-black text-slate-900 dark:text-white">${(pipelineContribution / 1000).toFixed(0)}k</div>
            <span className="text-[10px] font-bold text-slate-400">Active deals</span>
          </div>

          <div className="p-3 bg-white dark:bg-surface-dark rounded-xl border border-slate-200 dark:border-slate-700/60 shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Award className="w-3 h-3 text-purple-500" /> Score
            </span>
            <div className="mt-1 text-lg font-black text-purple-600 dark:text-purple-400">{metrics.achievement.overallPerformanceScore}%</div>
            <span className="text-[10px] font-bold text-emerald-600">Top Tier</span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] px-6">
          {[
            { id: 'overview', label: 'Target & Quota' },
            { id: 'conversion', label: 'Conversion & Rev' },
            { id: 'pipeline', label: `Pipeline (${pipeline.length || metrics.actual.activeDealsCount})` },
            { id: 'activities', label: 'Activities' },
            { id: 'trend', label: 'Pacing Trend' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3.5 px-3 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                activeTab === tab.id
                  ? 'border-brand-blue text-brand-blue dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
          
          {/* TAB 1: OVERVIEW & QUOTA (Target vs Actual vs Achievement) */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Daily Calls Pacing Card */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-surface-dark shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-brand-blue rounded-xl">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 dark:text-white text-sm">Daily Outreach Target</h4>
                      <p className="text-xs text-slate-500">Live call pacing against assigned daily target</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      {callsToday} <span className="text-xs text-slate-400 font-bold">/ {callsTarget} Calls</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {metrics.achievement.callsPacingPct}% Pacing
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-brand-blue to-cyan-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, metrics.achievement.callsPacingPct)}%` }}
                  />
                </div>
              </div>

              {/* Weekly Demos Card */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-surface-dark shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 rounded-xl">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 dark:text-white text-sm">Weekly Executive Demos</h4>
                      <p className="text-xs text-slate-500">High-intent product presentations conducted</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      {metrics.actual.weeklyDemos} <span className="text-xs text-slate-400 font-bold">/ {metrics.target.weeklyDemos} Demos</span>
                    </div>
                    <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                      {metrics.achievement.demosPacingPct}% Pacing
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, metrics.achievement.demosPacingPct)}%` }}
                  />
                </div>
              </div>

              {/* Monthly Revenue Attainment Card */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-surface-dark shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-xl">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 dark:text-white text-sm">Monthly Quota Attainment</h4>
                      <p className="text-xs text-slate-500">Pipeline vs monthly revenue quota commitment</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black text-slate-900 dark:text-white">
                      ${(metrics.revenue.pipelineRevenue).toLocaleString()}
                    </div>
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      ${(metrics.revenue.monthlyQuota).toLocaleString()} Target ({metrics.achievement.quotaAttainmentPct}%)
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-amber-600 transition-all duration-500"
                    style={{ width: `${Math.min(100, metrics.achievement.quotaAttainmentPct)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CONVERSION & REVENUE */}
          {activeTab === 'conversion' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark shadow-sm">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Deal Win Rate</span>
                  <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-2">{winRatePct}%</div>
                  <p className="text-xs text-slate-500 mt-1">Negotiation to Won velocity</p>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark shadow-sm">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Lead Qualification</span>
                  <div className="text-3xl font-black text-brand-blue mt-2">{metrics.conversion.leadConversionRate}%</div>
                  <p className="text-xs text-slate-500 mt-1">Inbound touches to demo</p>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark shadow-sm">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Avg Deal Size</span>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">${(metrics.conversion.averageDealSize).toLocaleString()}</div>
                  <p className="text-xs text-slate-500 mt-1">Per negotiated contract</p>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark shadow-sm">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Sales Cycle Velocity</span>
                  <div className="text-3xl font-black text-purple-600 dark:text-purple-400 mt-2">{metrics.conversion.velocityDays} Days</div>
                  <p className="text-xs text-slate-500 mt-1">Average time to close</p>
                </div>
              </div>

              {/* Revenue Breakdown */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark shadow-sm space-y-3">
                <h4 className="font-black text-slate-900 dark:text-white text-sm">Revenue Distribution</h4>
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-semibold">Total Pipeline Value</span>
                    <strong className="text-slate-900 dark:text-white">${(metrics.revenue.pipelineRevenue).toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-semibold">Weighted Pipeline (Probability Adjusted)</span>
                    <strong className="text-brand-blue">${(metrics.revenue.weightedPipeline).toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-semibold">Closed Won (Current Period)</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">${(metrics.revenue.closedWonRevenue).toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PIPELINE (DEALS) */}
          {activeTab === 'pipeline' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {pipeline.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                  <DollarSign className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-500 font-medium">No active deals assigned to this rep.</p>
                </div>
              ) : (
                pipeline.map((deal: any) => (
                  <div
                    key={deal.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-surface-dark shadow-2xs hover:border-brand-blue transition-all space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-black text-slate-900 dark:text-white text-sm">{deal.title}</h4>
                        <p className="text-xs text-slate-500">{deal.customer}</p>
                      </div>
                      <span className="text-base font-black text-slate-900 dark:text-white">
                        ${(deal.value || 0).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="blue" size="sm">{deal.stage}</Badge>
                        <span className="text-slate-400 font-medium">{deal.probability}% win probability</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        deal.health === 'HEALTHY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                      }`}>
                        {deal.health || 'HEALTHY'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: ACTIVITIES */}
          {activeTab === 'activities' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <h4 className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-brand-blue" /> Assigned Tasks & Deliverables
              </h4>
              {(activities.tasks || []).length === 0 ? (
                <div className="p-6 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-400">
                  No pending operational tasks.
                </div>
              ) : (
                (activities.tasks || []).map((task: any) => (
                  <div key={task.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-surface-dark text-xs space-y-2">
                    <div className="flex items-start justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">{task.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        task.priority === 'Critical' ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-brand-blue'
                      }`}>
                        {task.priority}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px]">{task.description}</p>
                    <div className="flex items-center justify-between text-slate-400 text-[11px] pt-1">
                      <span>Status: <strong className="text-slate-700 dark:text-slate-300">{task.status}</strong></span>
                      <span>Due: {task.dueDate}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: TREND (Pacing Trend) */}
          {activeTab === 'trend' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark shadow-sm space-y-4">
                <div>
                  <h4 className="font-black text-slate-900 dark:text-white text-sm">Weekly Outreach Pacing Trajectory</h4>
                  <p className="text-xs text-slate-500">Day-by-day touchpoint velocity and performance progress</p>
                </div>

                <div className="space-y-3">
                  {trend.map((t: any) => (
                    <div key={t.day} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-black text-slate-800 dark:text-slate-200 w-16">{t.day}</span>
                        <div className="flex items-center gap-4 text-slate-500 text-[11px]">
                          <span>Calls: <strong className="text-slate-900 dark:text-white">{t.calls}</strong></span>
                          <span>Meetings: <strong className="text-purple-600 dark:text-purple-400">{t.meetings}</strong></span>
                          <span>Conversion: <strong className="text-emerald-600 dark:text-emerald-400">{t.conversion}%</strong></span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-blue to-emerald-400"
                          style={{ width: `${Math.min(100, Math.round((t.calls / 25) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07111F] flex items-center justify-between">
          <span className="text-xs text-slate-500">{rep?.teamName || currentUser?.teamName || 'Sales Squad'} &bull; Individual Rep Intelligence</span>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>

      </div>
    </div>
  );
};
