import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  GitBranch,
  Users,
  ChevronDown,
  RefreshCw,
  Briefcase,
  UserCheck,
  Shield,
  Layers,
  ArrowDown,
  Edit3,
  X,
  CheckCircle2
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const DeptHierarchyPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [hierarchy, setHierarchy] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [targetTeam, setTargetTeam] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadHierarchy = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await departmentApi.getHierarchy(deptName, tenantId);
      setHierarchy(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load department hierarchy.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHierarchy();
  }, [deptName, tenantId]);

  const head = hierarchy?.head;
  const teams = hierarchy?.teams || [];

  const allMembers = teams.flatMap((t: any) => 
    (t.members || []).map((m: any) => ({ ...m, teamName: t.name }))
  );

  const handleExportExcel = () => {
    const headers = ['Level / Role', 'Name', 'Designation', 'Team / Scope', 'Email', 'Attendance / Status'];
    const rows: (string | number)[][] = [];

    if (head) {
      rows.push(['Department Head', head.name || '', head.designation || '', deptName, head.email || '', head.status || 'Active']);
    }

    teams.forEach((t: any) => {
      if (t.leader) {
        rows.push(['Team Lead', t.leader.name || '', t.leader.designation || 'Lead', t.name || '', t.leader.email || '', 'Present']);
      }
      (t.members || []).forEach((m: any) => {
        rows.push(['Team Member', m.name || '', m.designation || 'Member', t.name || '', m.email || '', m.attendanceToday || 'Active']);
      });
    });

    exportToExcel(`Department_Hierarchy_${deptName.replace(/\s+/g, '_')}.xlsx`, headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Role', 'Name', 'Designation', 'Team'];
    const rows: (string | number)[][] = [];

    if (head) {
      rows.push(['Department Head', head.name || '', head.designation || '', deptName]);
    }

    teams.forEach((t: any) => {
      if (t.leader) {
        rows.push(['Team Lead', t.leader.name || '', t.leader.designation || 'Lead', t.name || '']);
      }
      (t.members || []).forEach((m: any) => {
        rows.push(['Member', m.name || '', m.designation || 'Member', t.name || '']);
      });
    });

    exportToPdf(
      'Department Hierarchy & Reporting Tree',
      `Department: ${deptName} | Total Teams: ${teams.length}`,
      headers,
      rows,
      'Department_Hierarchy.pdf'
    );
  };

  const handleOpenEditModal = () => {
    if (allMembers.length > 0) {
      setSelectedMemberId(allMembers[0].id);
      setTargetTeam(teams[0]?.name || 'Enterprise Commercial Accounts');
    }
    setIsEditModalOpen(true);
  };

  const handleSaveHierarchy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId || !targetTeam) return;
    try {
      setIsSaving(true);
      await departmentApi.updateHierarchy([{ employeeId: selectedMemberId, team: targetTeam }], deptName, tenantId);
      showToast('Department reporting structure updated.');
      setIsEditModalOpen(false);
      await loadHierarchy();
    } catch (err: any) {
      showToast(err.message || 'Failed to update hierarchy');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Organizational Structure</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-cyan-400" />
            Team Hierarchy &amp; Reporting Lines
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Visual department chart detailing executive ownership, divisional leadership, and individual team membership.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleOpenEditModal}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<Edit3 className="w-3.5 h-3.5" />}
          >
            Edit Hierarchy
          </Button>

          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />

          <Button
            variant="ghost"
            size="sm"
            onClick={loadHierarchy}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Chart
          </Button>
        </div>
      </div>

      {/* Visual Hierarchy Diagram */}
      <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs flex flex-col items-center space-y-8">
        {/* Tier 1: Department Head */}
        {head && (
          <div className="flex flex-col items-center">
            <div className="w-80 p-5 rounded-2xl bg-gradient-to-br from-[#0E284F] to-[#0B1F3A] text-white border border-blue-500/30 shadow-lg text-center space-y-2 relative">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-cyan-500 text-slate-900 text-[10px] font-extrabold tracking-wider uppercase shadow-xs">
                Department Head
              </span>
              <h3 className="text-base font-bold font-heading pt-1">{head?.name || 'Unknown'}</h3>
              <p className="text-xs text-slate-300">{head?.designation || 'Department Head'}</p>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>{head?.email || 'N/A'}</span>
                <span className="text-emerald-400 font-bold">{head?.status || 'Active'}</span>
              </div>
            </div>

            <div className="w-0.5 h-8 bg-slate-300 dark:bg-slate-700 my-1" />
            <div className="w-48 h-0.5 bg-slate-300 dark:bg-slate-700" />
          </div>
        )}

        {/* Tier 2: Functional Teams & Leads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
          {teams.map((team: any, idx: number) => (
            <div key={idx} className="flex flex-col items-center space-y-4">
              <div className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shadow-xs space-y-2 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-blue">
                  Divisional Unit
                </span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{team?.name || 'Unnamed Team'}</h4>
                {team?.leader && (
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Team Leader:</span>
                    <p className="font-bold text-slate-900 dark:text-white">{team?.leader?.name || 'Unknown'}</p>
                    <span className="text-[11px] text-slate-500">{team?.leader?.designation || 'Lead'}</span>
                  </div>
                )}
              </div>

              <div className="w-0.5 h-6 bg-slate-200 dark:bg-slate-800" />

              {/* Tier 3: Team Members */}
              <div className="w-full space-y-2.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider text-center block">
                  Assigned Team Members ({team?.members?.length || 0})
                </span>
                {(team?.members || []).map((member: any) => (
                  <div
                    key={member.id}
                    className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0B1628] flex items-center justify-between shadow-2xs text-xs hover:border-brand-blue/50 transition-colors"
                  >
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{member?.name || 'Unknown'}</p>
                      <span className="text-[11px] text-slate-400">{member?.designation || 'Member'}</span>
                    </div>
                    <Badge variant={member?.attendanceToday === 'Present' ? 'success' : 'warning'} size="sm">
                      {member?.attendanceToday || 'Unknown'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Hierarchy Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-brand-blue" />
                Reassign Reporting Hierarchy
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHierarchy} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Team Member to Reassign *
                </label>
                <select
                  value={selectedMemberId}
                  onChange={e => setSelectedMemberId(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {allMembers.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.teamName || 'Unassigned'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Target Team / Reporting Group *
                </label>
                <select
                  value={targetTeam}
                  onChange={e => setTargetTeam(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {teams.map((t: any) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={() => setIsEditModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSaving || !selectedMemberId}
                >
                  {isSaving ? 'Reassigning...' : 'Save Reassignment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
