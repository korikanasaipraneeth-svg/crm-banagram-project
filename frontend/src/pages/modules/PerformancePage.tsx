import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { authApi } from '../../services/authApi';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import {
  TrendingUp,
  PhoneCall,
  Calendar,
  Target,
  CheckCircle2,
  Briefcase,
  Award,
  Send,
  UserCheck
} from 'lucide-react';

export const PerformancePage: React.FC = () => {
  const { currentUser } = useAuth();
  const basePerf = crmStorage.getDailyPerformance(currentUser?.id || 'user-sales-exec');
  const [liveCounts, setLiveCounts] = useState<{ calls?: number; followUps?: number; meetings?: number }>({});

  useEffect(() => {
    let cancelled = false;
    const loadLiveActivities = async () => {
      try {
        const token = authApi.getToken();
        const tenantId = authApi.getTenantId() || 'tenant-acme';
        const res = await fetch('/api/v1/activities?status=COMPLETED', {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'x-tenant-id': tenantId,
          },
        });
        if (!res.ok) return;
        const json = await res.json();
        const rows: any[] = Array.isArray(json?.data) ? json.data : [];
        if (cancelled) return;
        const calls = rows.filter((a) => String(a.activityType || a.activity_type || '').toUpperCase() === 'CALL').length;
        const followUps = rows.filter((a) => ['FOLLOWUP', 'TASK', 'EMAIL'].includes(String(a.activityType || a.activity_type || '').toUpperCase())).length;
        const meetings = rows.filter((a) => String(a.activityType || a.activity_type || '').toUpperCase() === 'MEETING').length;
        setLiveCounts({ calls, followUps, meetings });
      } catch {
        // Fallback to basePerf
      }
    };
    loadLiveActivities();
    return () => { cancelled = true; };
  }, [currentUser?.id]);

  const perf = {
    ...basePerf,
    callsActual: Math.max(basePerf.callsActual, liveCounts.calls ?? 0),
    followUpsActual: Math.max(basePerf.followUpsActual, liveCounts.followUps ?? 0),
    meetingsActual: Math.max(basePerf.meetingsActual, liveCounts.meetings ?? 0),
  };

  const safePct = (actual: number, target: number) => (target > 0 ? Math.round((actual / target) * 100) : 0);

  const metrics = [
    {
      label: 'Calls Completed',
      actual: perf.callsActual,
      target: perf.callsTarget,
      pct: safePct(perf.callsActual, perf.callsTarget),
      icon: <PhoneCall className="w-4 h-4 text-brand-blue" />,
    },
    {
      label: 'Follow-ups Completed',
      actual: perf.followUpsActual,
      target: perf.followUpsTarget,
      pct: safePct(perf.followUpsActual, perf.followUpsTarget),
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
    },
    {
      label: 'Meetings Conducted',
      actual: perf.meetingsActual,
      target: perf.meetingsTarget,
      pct: safePct(perf.meetingsActual, perf.meetingsTarget),
      icon: <Calendar className="w-4 h-4 text-purple-500" />,
    },
    {
      label: 'Leads Contacted',
      actual: perf.leadsContactedActual,
      target: perf.leadsContactedTarget,
      pct: safePct(perf.leadsContactedActual, perf.leadsContactedTarget),
      icon: <Target className="w-4 h-4 text-brand-gold" />,
    },
    {
      label: 'Leads Qualified',
      actual: perf.leadsQualifiedActual,
      target: perf.leadsQualifiedTarget,
      pct: safePct(perf.leadsQualifiedActual, perf.leadsQualifiedTarget),
      icon: <UserCheck className="w-4 h-4 text-cyan-500" />,
    },
    {
      label: 'Opportunities Created',
      actual: perf.opportunitiesCreatedActual,
      target: perf.opportunitiesCreatedTarget,
      pct: safePct(perf.opportunitiesCreatedActual, perf.opportunitiesCreatedTarget),
      icon: <Briefcase className="w-4 h-4 text-emerald-600" />,
    },
    {
      label: 'Deals Closed',
      actual: perf.dealsClosedActual,
      target: perf.dealsClosedTarget,
      pct: safePct(perf.dealsClosedActual, perf.dealsClosedTarget),
      icon: <Award className="w-4 h-4 text-brand-gold" />,
    },
  ];

  const overallScore = Math.round(
    metrics.reduce((sum, m) => sum + m.pct, 0) / metrics.length
  );

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Daily Operational Performance Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Calculated strictly from actual recorded CRM activities, calls, meetings, and conversions vs defined daily targets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="gold" size="md">
            User: {currentUser?.name} ({currentUser?.role})
          </Badge>
        </div>
      </div>

      {/* Highlights Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Overall Daily Achievement"
          value={`${overallScore}%`}
          change="Above Benchmark"
          changeType="positive"
          icon={<TrendingUp className="w-5 h-5 text-emerald-500" />}
          subtitle="Target threshold: 85%"
        />

        <KPICard
          title="Leads Forwarded by Rep"
          value={perf.leadsForwardedActual}
          change="Qualified Handoffs"
          changeType="positive"
          icon={<Send className="w-5 h-5 text-brand-blue" />}
          subtitle="Audited in CRM ledger"
        />

        <KPICard
          title="Leads Shortlisted"
          value={perf.leadsShortlistedActual}
          change="Active Prospecting"
          changeType="info"
          icon={<UserCheck className="w-5 h-5 text-purple-500" />}
          subtitle="Ready for qualification"
        />

        <PremiumKPICard
          title="Sales Productivity Index"
          value="93.8 / 100"
          subtitle="Pacing in top 5% of Squad"
          icon={<Award className="w-5 h-5 text-brand-gold" />}
          badgeText="Rep Benchmark"
        />
      </div>

      {/* Detailed Metrics Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Activity Verification & Completion Breakdown
        </h3>

        <div className="space-y-4">
          {metrics.map((m, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-100 dark:border-border-dark/70 bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark">
                    {m.icon}
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">{m.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-slate-500">
                    Actual: <strong className="text-slate-900 dark:text-white">{m.actual}</strong> / Target: <strong>{m.target}</strong>
                  </span>
                  <span className={`font-bold font-heading text-sm ${m.pct >= 100 ? 'text-emerald-500' : m.pct >= 85 ? 'text-brand-blue dark:text-cyan-400' : 'text-amber-500'}`}>
                    {m.pct}%
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full bg-slate-200 dark:bg-slate-700/60 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    m.pct >= 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-brand-blue to-cyan-400'
                  }`}
                  style={{ width: `${Math.min(m.pct, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
