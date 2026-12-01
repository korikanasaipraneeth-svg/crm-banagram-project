import React, { useEffect, useState } from 'react';
import { Users, Plus, UserPlus, GitBranch, Zap, Trash2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { salesTeamsApi, SalesTeam, AssignmentRule } from '../../services/phase3bApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export const SalesTeamsManagementPanel: React.FC = () => {
  const { currentUser } = useAuth();
  const [teams, setTeams] = useState<SalesTeam[]>([]);
  const [rules, setRules] = useState<AssignmentRule[]>([]);
  const [unassigned, setUnassigned] = useState<any[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string; email: string; role: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [showTeamModal, setShowTeamModal] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamMode, setTeamMode] = useState<'round_robin' | 'workload' | 'manual'>('round_robin');

  const [addMemberTeamId, setAddMemberTeamId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [maxLeads, setMaxLeads] = useState(25);

  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [ruleTeamId, setRuleTeamId] = useState('');
  const [ruleSource, setRuleSource] = useState('');
  const [ruleMode, setRuleMode] = useState<'round_robin' | 'workload'>('round_robin');

  const canManage = ['Platform Admin', 'Org Admin', 'Regional Manager', 'Department Head', 'Sales Manager', 'Team Lead'].includes(currentUser?.role || '');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tRes, rRes, uRes, usrRes] = await Promise.all([
        salesTeamsApi.listTeams(),
        salesTeamsApi.listRules(),
        salesTeamsApi.listUnassignedLeads(),
        salesTeamsApi.listUsers(),
      ]);
      setTeams(tRes.data || []);
      setRules(rRes.data || []);
      setUnassigned(uRes.data || []);
      setUsers(usrRes.data || []);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to load sales teams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await salesTeamsApi.createTeam({ name: teamName, assignmentMode: teamMode });
      setShowTeamModal(false);
      setTeamName('');
      appToast.success('Sales team created.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create team.');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addMemberTeamId || !selectedUserId) return;
    const u = users.find((x) => x.id === selectedUserId);
    if (!u) return;
    try {
      await salesTeamsApi.addMember(addMemberTeamId, {
        userId: u.id,
        userName: u.name,
        userEmail: u.email,
        maxActiveLeads: maxLeads,
      });
      setAddMemberTeamId(null);
      setSelectedUserId('');
      appToast.success(`${u.name} added to team.`);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to add member.');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await salesTeamsApi.createRule({
        name: ruleName,
        teamId: ruleTeamId,
        matchSource: ruleSource || undefined,
        assignmentMode: ruleMode,
      });
      setShowRuleModal(false);
      setRuleName('');
      setRuleSource('');
      appToast.success('Assignment rule saved.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create rule.');
    }
  };

  const handleAutoAssign = async (leadId: string, mode: 'rule_auto' | 'round_robin' | 'workload', teamId?: string) => {
    try {
      const res = await salesTeamsApi.assignLead(leadId, { mode, teamId });
      appToast.success(`Assigned to ${res.data.newOwnerName} (${res.data.assignmentMethod})`);
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Assignment failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sales Teams Grid */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Sales Teams & Capacity ({teams.length})
            </h3>
            <p className="text-xs text-slate-500">Round-robin & workload routing with transactional concurrency safety.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadAll}>
              Refresh
            </Button>
            {canManage && (
              <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowTeamModal(true)}>
                New Team
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-xs text-slate-500 py-4">Loading sales teams...</div>
        ) : teams.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No sales teams configured yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {teams.map((t) => (
              <div key={t.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-brand-blue" /> {t.name}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info" size="sm">{t.assignmentMode.replace('_', ' ').toUpperCase()}</Badge>
                    {canManage && (
                      <Button size="sm" variant="secondary" icon={<UserPlus className="w-3 h-3" />} onClick={() => setAddMemberTeamId(t.id)}>
                        Add Rep
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-white dark:bg-surface-dark p-2.5 rounded-lg border border-slate-200 dark:border-border-dark">
                  <div>
                    <div className="text-[10px] text-slate-400">Team Leads</div>
                    <div className="font-bold text-slate-900 dark:text-white">{t.performance.totalLeads}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Converted</div>
                    <div className="font-bold text-emerald-600">{t.performance.convertedLeads}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Win Rate</div>
                    <div className="font-bold text-brand-blue">{t.performance.conversionRatePct}%</div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {t.members.length === 0 ? (
                    <div className="text-[11px] text-slate-400 italic">No members assigned to this team.</div>
                  ) : (
                    t.members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white dark:bg-surface-dark border border-slate-100 dark:border-border-dark">
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{m.userName}</span>
                          <span className="text-[10px] text-slate-400 ml-2">Active: {m.activeLeadCount}/{m.maxActiveLeads}</span>
                        </div>
                        <Badge variant={m.isAvailable ? 'success' : 'neutral'} size="sm">
                          {m.isAvailable ? 'Available' : 'Paused'}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assignment Rules */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-brand-blue" /> Lead Assignment Rules ({rules.length})
          </h3>
          {canManage && teams.length > 0 && (
            <Button size="sm" variant="secondary" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => { setRuleTeamId(teams[0].id); setShowRuleModal(true); }}>
              Add Rule
            </Button>
          )}
        </div>
        {rules.length === 0 ? (
          <div className="text-xs text-slate-500">No automatic routing rules configured.</div>
        ) : (
          <div className="space-y-2 text-xs">
            {rules.map((r) => (
              <div key={r.id} className="p-3 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">{r.name}</span>
                  <span className="text-slate-500 ml-2">
                    Priority {r.priority} &rarr; <strong>{r.teamName}</strong> ({r.assignmentMode})
                    {r.matchSource ? ` • Source=${r.matchSource}` : ''}
                  </span>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={async () => { await salesTeamsApi.deleteRule(r.id); loadAll(); }}
                    className="text-rose-500 hover:text-rose-700 p-1"
                    title="Delete rule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unassigned Leads Dashboard */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-5 space-y-3">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" /> Unassigned Leads Queue ({unassigned.length})
        </h3>
        {unassigned.length === 0 ? (
          <div className="text-xs text-emerald-600 flex items-center gap-1.5 py-3">
            <CheckCircle2 className="w-4 h-4" /> All active leads are currently assigned.
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            {unassigned.map((lead) => (
              <div key={lead.id} className="p-3 rounded-xl border border-slate-200 dark:border-border-dark flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{lead.name} <span className="text-slate-400 font-normal">({lead.company || 'No company'})</span></div>
                  <div className="text-[11px] text-slate-500">Source: {lead.source || 'Direct'} &bull; Score: <strong>{lead.score || 0}</strong></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canManage && rules.length > 0 && (
                    <Button size="sm" variant="primary" onClick={() => handleAutoAssign(lead.id, 'rule_auto')}>
                      Auto-Route
                    </Button>
                  )}
                  {canManage && teams.length > 0 && (
                    <Button size="sm" variant="secondary" onClick={() => handleAutoAssign(lead.id, 'round_robin', teams[0].id)}>
                      Round-Robin ({teams[0].name})
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Team Modal */}
      {showTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Create Sales Team</h3>
            <form onSubmit={handleCreateTeam} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Team Name *</label>
                <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g., North America Enterprise" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Default Assignment Mode</label>
                <select value={teamMode} onChange={(e) => setTeamMode(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle">
                  <option value="round_robin">Round-Robin</option>
                  <option value="workload">Workload Balanced</option>
                  <option value="manual">Manual Assignment</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowTeamModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Team</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {addMemberTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Add Team Member</h3>
            <form onSubmit={handleAddMember} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Sales Representative *</label>
                <select required value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle">
                  <option value="">-- Select User --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Max Active Leads Capacity</label>
                <input type="number" min={1} max={500} value={maxLeads} onChange={(e) => setMaxLeads(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddMemberTeamId(null)}>Cancel</Button>
                <Button type="submit" variant="primary">Add Member</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Rule Modal */}
      {showRuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Create Assignment Rule</h3>
            <form onSubmit={handleCreateRule} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Rule Name *</label>
                <input required value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="e.g., Inbound Email Routing" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Target Team *</label>
                <select required value={ruleTeamId} onChange={(e) => setRuleTeamId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle">
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Match Lead Source (optional)</label>
                <input value={ruleSource} onChange={(e) => setRuleSource(e.target.value)} placeholder="e.g., Inbound Email or Web" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Routing Method</label>
                <select value={ruleMode} onChange={(e) => setRuleMode(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle">
                  <option value="round_robin">Round-Robin</option>
                  <option value="workload">Workload Balanced</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowRuleModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Save Rule</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
