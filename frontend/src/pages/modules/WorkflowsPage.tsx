import React, { useEffect, useState } from 'react';
import { GitBranch, Play, Zap, Shield, Plus, RefreshCw, History, RotateCcw, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { useCRMEventListener } from '../../services/realtimeClient';
import { automationApi } from '../../services/phase3cApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

const EVENT_TRIGGER_OPTIONS = [
  'LEAD_CREATED',
  'LEAD_UPDATED',
  'LEAD_ASSIGNED',
  'DEAL_STAGE_CHANGED',
  'ACTIVITY_CREATED',
  'ACTIVITY_OVERDUE',
  'QUOTATION_CREATED',
  'QUOTATION_STATUS_CHANGED',
  'INBOUND_EMAIL_PROCESSED',
];

const TIME_TRIGGER_OPTIONS = [
  'ON_TIME_DEAL_STALE',
  'ON_TIME_LEAD_STALE',
  'ON_TIME_ACTIVITY_OVERDUE',
];

const isTimeTrigger = (trigger: string) => TIME_TRIGGER_OPTIONS.includes(trigger);

const formatCondition = (c: any) =>
  c.field === 'delayHours' ? `Delay >= ${c.value}h` : `${c.field} ${c.operator} ${c.value}`;

export const WorkflowsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [tab, setTab] = useState<'rules' | 'executions' | 'audit'>('rules');
  const [rules, setRules] = useState<any[]>([]);
  const [executions, setExecutions] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState('');
  const [triggerEvent, setTriggerEvent] = useState('LEAD_CREATED');
  const [delayHours, setDelayHours] = useState(48);
  const [condField, setCondField] = useState('source');
  const [condValue, setCondValue] = useState('Web');
  const [actionType, setActionType] = useState('create_activity');
  const [actionSummary, setActionSummary] = useState('Automated follow-up task');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  const canManage = ['Platform Admin', 'Organization Admin', 'Org Admin', 'Regional Manager', 'Department Head', 'Sales Manager', 'Team Lead'].includes(currentUser?.role || '');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rRes, eRes, aRes] = await Promise.all([
        automationApi.listRules(),
        automationApi.listExecutions(),
        automationApi.listAudit(),
      ]);
      setRules(rRes.data || []);
      setExecutions(eRes.data || []);
      setAudit(aRes.data || []);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to load automation engine.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useCRMEventListener(['LEAD_CREATED', 'LEAD_UPDATED', 'DEAL_STAGE_CHANGED', 'ACTIVITY_CREATED', 'APPROVAL_ACTIONED', '*'], () => {
    loadAll();
  });

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const conditions: { field: string; operator: string; value: string | number }[] = [];
      if (isTimeTrigger(triggerEvent)) {
        const clampedHours = Math.max(1, Math.min(8760, Math.round(Number(delayHours) || 48)));
        conditions.push({ field: 'delayHours', operator: 'gte', value: clampedHours });
      }
      if (condField.trim() && condValue.trim()) {
        conditions.push({ field: condField.trim(), operator: 'equals', value: condValue.trim() });
      }
      await automationApi.createRule({
        name,
        triggerEvent,
        conditions,
        actions: [{ type: actionType, params: { summary: actionSummary, message: actionSummary } }],
        requiresHumanApproval: requiresApproval,
      });
      setShowModal(false);
      setName('');
      appToast.success('Automation rule created.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create rule.');
    }
  };

  const handleRunSweep = async () => {
    setSweeping(true);
    try {
      const res = await automationApi.runScheduledSweep();
      const evaluated = res.data?.evaluatedRules ?? 0;
      const triggered = res.data?.triggeredExecutions ?? 0;
      appToast.success(`Scheduled sweep complete: ${evaluated} rule(s) evaluated, ${triggered} triggered.`);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Scheduled sweep failed.');
    } finally {
      setSweeping(false);
    }
  };

  const handleToggle = async (rule: any) => {
    try {
      await automationApi.updateRule(rule.id, { isActive: !rule.is_active });
      appToast.success(`Rule ${!rule.is_active ? 'enabled' : 'paused'}.`);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Toggle failed.');
    }
  };

  const handleDryRun = async (rule: any) => {
    try {
      const sample: Record<string, any> = {};
      for (const c of rule.conditions || []) sample[c.field] = c.value;
      const res = await automationApi.dryRun(rule.id, sample);
      appToast.success(`Dry-Run: matched=${res.data.conditionsMatched}, actions=${res.data.plannedActions.length}`);
    } catch (err: any) {
      appToast.error(err?.message || 'Dry-run failed.');
    }
  };

  const handleRetry = async (execId: string) => {
    try {
      await automationApi.retryExecution(execId);
      appToast.success('Automation execution retried.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Retry failed.');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Business Workflow Automation Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Event-driven triggers, deterministic conditions, loop prevention, idempotency, and audit-logged executions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-border-dark bg-slate-100 dark:bg-surface-dark-subtle p-1 text-xs">
            <button type="button" onClick={() => setTab('rules')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'rules' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>
              Rules ({rules.length})
            </button>
            <button type="button" onClick={() => setTab('executions')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'executions' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>
              Executions ({executions.length})
            </button>
            <button type="button" onClick={() => setTab('audit')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'audit' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>
              Audit ({audit.length})
            </button>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadAll}>Refresh</Button>
          {canManage && (
            <>
              <Button variant="secondary" size="sm" icon={<Clock className="w-3.5 h-3.5" />} onClick={handleRunSweep} disabled={sweeping}>
                {sweeping ? 'Sweeping...' : 'Run Sweep'}
              </Button>
              <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowModal(true)}>
                New Rule
              </Button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-6 text-xs text-slate-500">Loading automation rules...</div>
      ) : tab === 'rules' ? (
        <div className="space-y-4 text-xs">
          {rules.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-border-dark text-slate-500">
              No automation rules configured yet. Create a rule to automate follow-ups, notifications, or field updates.
            </div>
          ) : (
            rules.map((wf) => (
              <div key={wf.id} className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-brand-blue" />
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{wf.name}</span>
                    <Badge variant={wf.is_active ? 'success' : 'neutral'} size="sm">{wf.is_active ? 'ACTIVE' : 'PAUSED'}</Badge>
                    {isTimeTrigger(wf.trigger_event) && (
                      <Badge variant="info" size="sm">
                        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Scheduled</span>
                      </Badge>
                    )}
                    {wf.requires_human_approval && <Badge variant="warning" size="sm">HITL Gate</Badge>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="secondary" icon={<Play className="w-3 h-3" />} onClick={() => handleDryRun(wf)}>Dry Run</Button>
                    {canManage && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const nextName = window.prompt('Rename automation rule:', wf.name);
                            if (!nextName || !nextName.trim()) return;
                            try {
                              await automationApi.updateRule(wf.id, { name: nextName.trim() });
                              appToast.success('Rule renamed.');
                              loadAll();
                            } catch (err: any) {
                              appToast.error(err?.message || 'Rename failed.');
                            }
                          }}
                        >
                          Rename
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleToggle(wf)}>
                          {wf.is_active ? 'Pause' : 'Enable'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="font-bold text-slate-400 block">TRIGGER</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">{wf.trigger_event}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="font-bold text-slate-400 block">CONDITIONS</span>
                    <span>{(wf.conditions || []).map(formatCondition).join(' AND ') || 'All events'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="font-bold text-slate-400 block">ACTIONS</span>
                    <span>{(wf.actions || []).map((a: any) => a.type).join(', ')}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'executions' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-2 text-xs">
          {executions.length === 0 ? (
            <div className="text-slate-500 py-4 text-center">No automation executions recorded yet.</div>
          ) : (
            executions.map((ex) => (
              <div key={ex.id} className="p-3 rounded-xl border border-slate-200 dark:border-border-dark flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{ex.rule_name} &bull; {ex.trigger_event}</div>
                  <div className="text-[11px] text-slate-500">
                    Entity: {ex.entity_type || '-'} ({ex.entity_id || '-'}) &bull; {new Date(ex.executed_at).toLocaleString()}
                    {ex.error_message && <span className="text-rose-500 ml-2">{ex.error_message}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={ex.status === 'SUCCESS' ? 'success' : ex.status === 'FAILED' ? 'danger' : 'warning'} size="sm">{ex.status}</Badge>
                  {ex.status === 'FAILED' && canManage && (
                    <Button size="sm" variant="secondary" icon={<RotateCcw className="w-3 h-3" />} onClick={() => handleRetry(ex.id)}>Retry</Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-2 text-xs">
          {audit.map((a) => (
            <div key={a.id} className="py-2 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
              <span className="flex items-center gap-1.5"><History className="w-3.5 h-3.5 text-brand-blue" /> <strong>{a.action}</strong> rule {a.rule_id} by {a.actor_name}</span>
              <span className="text-slate-400">{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-brand-blue" /> Create Automation Rule
            </h3>
            <form onSubmit={handleCreateRule} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Rule Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Web Lead Follow-up" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Trigger Event</label>
                <select
                  value={triggerEvent}
                  onChange={(e) => {
                    const next = e.target.value;
                    setTriggerEvent(next);
                    if (isTimeTrigger(next) && condField === 'source' && condValue === 'Web') {
                      setCondField('');
                      setCondValue('');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                >
                  <optgroup label="Event-Driven">
                    {EVENT_TRIGGER_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </optgroup>
                  <optgroup label="Time-Based (on_time)">
                    {TIME_TRIGGER_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </optgroup>
                </select>
              </div>
              {isTimeTrigger(triggerEvent) && (
                <div>
                  <label className="block font-semibold mb-1">Stale / Overdue Threshold (hours, 1–8760)</label>
                  <input
                    type="number"
                    min={1}
                    max={8760}
                    required
                    value={delayHours}
                    onChange={(e) => setDelayHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Condition Field</label>
                  <input value={condField} onChange={(e) => setCondField(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Equals Value</label>
                  <input value={condValue} onChange={(e) => setCondValue(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Action</label>
                <select value={actionType} onChange={(e) => setActionType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle">
                  <option value="create_activity">Create Follow-up Activity</option>
                  <option value="send_notification">Send SSE Notification</option>
                  <option value="update_field">Update Record Field</option>
                  <option value="send_webhook">Trigger Outbound Webhook</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Action Summary / Message</label>
                <input value={actionSummary} onChange={(e) => setActionSummary(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={requiresApproval} onChange={(e) => setRequiresApproval(e.target.checked)} />
                <Shield className="w-3.5 h-3.5 text-amber-500" /> Require Human Approval (HITL) before executing
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Rule</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
