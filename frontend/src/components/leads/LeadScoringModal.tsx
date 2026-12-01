import React, { useEffect, useState } from 'react';
import { Award, Calculator, History, Sliders, X } from 'lucide-react';
import { leadScoringApi, ScoreBreakdownItem, ScoringRule } from '../../services/phase3bApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface LeadScoringModalProps {
  leadId: string;
  leadName: string;
  onClose: () => void;
  onUpdated?: () => void;
}

export const LeadScoringModal: React.FC<LeadScoringModalProps> = ({ leadId, leadName, onClose, onUpdated }) => {
  const { currentUser } = useAuth();
  const [tab, setTab] = useState<'breakdown' | 'rules'>('breakdown');
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState(0);
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('LOW');
  const [breakdown, setBreakdown] = useState<ScoreBreakdownItem[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [rules, setRules] = useState<ScoringRule[]>([]);
  const [overrideScore, setOverrideScore] = useState(0);
  const [overrideReason, setOverrideReason] = useState('');

  const canManage = ['Platform Admin', 'Org Admin', 'Regional Manager', 'Department Head', 'Sales Manager', 'Team Lead'].includes(currentUser?.role || '');

  const loadDetail = async () => {
    setLoading(true);
    try {
      const [det, cfg] = await Promise.all([
        leadScoringApi.getLeadDetail(leadId),
        leadScoringApi.getConfig(),
      ]);
      setScore(det.data.score);
      setOverrideScore(det.data.score);
      setPriority(det.data.priority);
      setBreakdown(det.data.latestBreakdown || []);
      setHistory(det.data.history || []);
      setRules(cfg.data.rules || []);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to load lead score.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [leadId]);

  const handleRecalculate = async () => {
    try {
      const res = await leadScoringApi.calculate(leadId);
      appToast.success(`Score recalculated: ${res.data.score} (${res.data.priority})`);
      await loadDetail();
      onUpdated?.();
    } catch (err: any) {
      appToast.error(err?.message || 'Recalculation failed.');
    }
  };

  const handleOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await leadScoringApi.override(leadId, overrideScore, overrideReason);
      setOverrideReason('');
      appToast.success('Lead score manually overridden.');
      await loadDetail();
      onUpdated?.();
    } catch (err: any) {
      appToast.error(err?.message || 'Override failed.');
    }
  };

  const priorityVariant = priority === 'HIGH' ? 'success' : priority === 'MEDIUM' ? 'warning' : 'neutral';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-brand-blue" /> Deterministic Lead Score — {leadName}
            </h3>
            <p className="text-[11px] text-slate-500">Transparent rule-based qualification & priority breakdown.</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
          <div className="flex items-center gap-3">
            <div className="text-3xl font-extrabold font-heading text-brand-blue dark:text-cyan-400">{score}</div>
            <div>
              <Badge variant={priorityVariant} size="md">{priority} PRIORITY</Badge>
              <div className="text-[11px] text-slate-500 mt-1">Scale 0–100 (High &ge; 70, Medium &ge; 40)</div>
            </div>
          </div>
          <Button size="sm" variant="primary" icon={<Calculator className="w-3.5 h-3.5" />} onClick={handleRecalculate}>
            Recalculate
          </Button>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-border-dark pb-2">
          <button
            type="button"
            onClick={() => setTab('breakdown')}
            className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'breakdown' ? 'bg-brand-blue text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Score Breakdown & History
          </button>
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 ${tab === 'rules' ? 'bg-brand-blue text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            <Sliders className="w-3.5 h-3.5" /> Active Rules ({rules.length})
          </button>
        </div>

        {loading ? (
          <div className="py-6 text-center text-slate-500">Loading score details...</div>
        ) : tab === 'breakdown' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="font-bold text-slate-700 dark:text-slate-200">Matched Rules Breakdown</div>
              {breakdown.length === 0 ? (
                <div className="text-slate-500 italic">No breakdown recorded yet — click Recalculate to evaluate deterministic rules.</div>
              ) : (
                breakdown.map((b, i) => (
                  <div key={i} className="p-2.5 rounded-lg border border-slate-200 dark:border-border-dark flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{b.ruleName}</div>
                      <div className="text-[11px] text-slate-500">{b.matchedReason}</div>
                    </div>
                    <span className="font-bold text-emerald-600">+{b.points} pts</span>
                  </div>
                ))
              )}
            </div>

            {canManage && (
              <form onSubmit={handleOverride} className="p-3 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle space-y-2">
                <div className="font-bold text-slate-800 dark:text-slate-200">Manager Manual Override</div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="number" min={0} max={100} value={overrideScore} onChange={(e) => setOverrideScore(Number(e.target.value))} className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark" />
                  <input required value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Audit reason for override..." className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark" />
                  <Button type="submit" size="sm" variant="secondary">Apply Override</Button>
                </div>
              </form>
            )}

            <div className="space-y-1.5">
              <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Score History ({history.length})
              </div>
              {history.map((h) => (
                <div key={h.id} className="text-[11px] text-slate-500 flex items-center justify-between py-1 border-b border-slate-100 dark:border-border-dark">
                  <span>{h.previous_score} &rarr; <strong>{h.new_score}</strong> ({h.priority}) via {h.calculation_mode} by {h.actor_name}</span>
                  <span>{new Date(h.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-border-dark flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{r.name}</div>
                  <div className="text-[11px] text-slate-500">{r.fieldName} {r.operator} {r.matchValue || '(any)'} &bull; +{r.points} pts</div>
                </div>
                <Badge variant={r.isActive ? 'success' : 'neutral'} size="sm">{r.isActive ? 'Active' : 'Disabled'}</Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
