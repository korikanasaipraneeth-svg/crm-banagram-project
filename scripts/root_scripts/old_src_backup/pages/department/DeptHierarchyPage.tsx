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
  ArrowDown
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const DeptHierarchyPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [hierarchy, setHierarchy] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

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

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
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
            onClick={() => alert('Edit Hierarchy modal triggered')}
            className="text-white hover:bg-white/10 border border-white/20"
          >
            Edit Hierarchy
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => alert('Exporting Hierarchy...')}
            className="text-white hover:bg-white/10 border border-white/20"
          >
            Export
          </Button>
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
    </div>
  );
};
