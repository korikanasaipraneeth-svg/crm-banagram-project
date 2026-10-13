import React, { useState, useEffect } from 'react';
import { platformAdminApi, DEFAULT_ROLE_PERMISSIONS } from '../../services/platformAdminApi';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  UserCheck,
  RefreshCw,
  Info,
  Check,
  X,
  AlertTriangle,
  RotateCcw,
  CheckSquare,
  MinusSquare,
  Sparkles,
  Save
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { TwoStepVerificationModal } from '../../components/common/TwoStepVerificationModal';

export const PermissionsPage: React.FC = () => {
  const [matrix, setMatrix] = useState<Record<string, Record<string, string[]>>>(DEFAULT_ROLE_PERMISSIONS);
  const [roles, setRoles] = useState<string[]>(Object.keys(DEFAULT_ROLE_PERMISSIONS));
  const [selectedRole, setSelectedRole] = useState<string>('Platform Admin');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [searchModule, setSearchModule] = useState<string>('');

  // Two-Step Verification States
  const [isSaveModalOpen, setIsSaveModalOpen] = useState<boolean>(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [isExecutingAction, setIsExecutingAction] = useState<boolean>(false);

  const handleSaveRoles = () => {
    setIsSaveModalOpen(true);
  };

  const handleResetRoleDefaultsClick = () => {
    setIsResetModalOpen(true);
  };

  const allActions = ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleConfirmSaveRoles = async () => {
    setIsExecutingAction(true);
    try {
      const res = await platformAdminApi.saveAllRolePermissions(selectedRole, matrix[selectedRole] || {});
      showToast(res.message || `Permissions policy for role ${selectedRole} committed successfully.`);
      setIsSaveModalOpen(false);
      loadPermissions();
    } catch (err: any) {
      showToast(`Error saving permissions: ${err.message}`);
    } finally {
      setIsExecutingAction(false);
    }
  };

  const handleConfirmResetDefaults = async () => {
    setIsExecutingAction(true);
    try {
      const res = await platformAdminApi.resetRolePermissionsToDefault(selectedRole);
      showToast(res.message || `Reset ${selectedRole} permissions to platform system defaults.`);
      setIsResetModalOpen(false);
      loadPermissions();
    } catch (err: any) {
      showToast(`Error resetting defaults: ${err.message}`);
    } finally {
      setIsExecutingAction(false);
    }
  };

  const loadPermissions = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await platformAdminApi.getPermissionsMatrix();
      if (data && data.matrix && Object.keys(data.matrix).length > 0) {
        setMatrix(data.matrix);
        const fetchedRoles = data.roles || Object.keys(data.matrix);
        setRoles(fetchedRoles);
        if (fetchedRoles.length > 0 && (!selectedRole || !fetchedRoles.includes(selectedRole))) {
          setSelectedRole(fetchedRoles[0]);
        }
      } else {
        setMatrix(DEFAULT_ROLE_PERMISSIONS);
        setRoles(Object.keys(DEFAULT_ROLE_PERMISSIONS));
      }
    } catch (err: any) {
      console.warn('[PermissionsPage] Error loading permissions:', err);
      setErrorMsg(err.message || 'Failed to sync live matrix with backend server. Operating with local RBAC cache.');
      // Keep default or current matrix so UI remains interactive
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();

    const unsubscribe = platformAdminApi.subscribeRealTimeEvents((event) => {
      if (event.type === 'PERMISSIONS_UPDATED') {
        showToast(`Real-Time RBAC Policy Sync: ${event.data?.role || 'Matrix'} updated.`);
        loadPermissions();
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleToggleAction = async (module: string, action: string) => {
    const currentActions = matrix[selectedRole]?.[module] || [];
    const hasAction = currentActions.includes(action);
    const nextActions = hasAction ? currentActions.filter(a => a !== action) : [...currentActions, action];

    // Optimistically update local state
    setMatrix(prev => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [module]: nextActions,
      }
    }));

    try {
      await platformAdminApi.updatePermissionsMatrix(selectedRole, module, nextActions);
      showToast(`Permission ${action} ${hasAction ? 'revoked from' : 'granted to'} ${selectedRole}.`);
    } catch (err: any) {
      showToast(`Update saved locally: ${err.message}`);
    }
  };

  const handleGrantAllInModule = async (module: string) => {
    setMatrix(prev => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [module]: [...allActions],
      }
    }));

    try {
      await platformAdminApi.updatePermissionsMatrix(selectedRole, module, [...allActions]);
      showToast(`Granted all permissions on ${module} to ${selectedRole}.`);
    } catch (err: any) {
      showToast(`Granted locally: ${err.message}`);
    }
  };

  const handleRevokeAllInModule = async (module: string) => {
    setMatrix(prev => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [module]: [],
      }
    }));

    try {
      await platformAdminApi.updatePermissionsMatrix(selectedRole, module, []);
      showToast(`Revoked all permissions on ${module} from ${selectedRole}.`);
    } catch (err: any) {
      showToast(`Revoked locally: ${err.message}`);
    }
  };

  const handleResetRoleDefaults = async () => {
    const defaultForRole = DEFAULT_ROLE_PERMISSIONS[selectedRole];
    if (!defaultForRole) return;

    setMatrix(prev => ({
      ...prev,
      [selectedRole]: { ...defaultForRole },
    }));

    for (const [mod, acts] of Object.entries(defaultForRole)) {
      try {
        await platformAdminApi.updatePermissionsMatrix(selectedRole, mod, acts);
      } catch (_) {}
    }
    showToast(`Reset ${selectedRole} permissions to platform system defaults.`);
  };

  const currentRoleModules = matrix[selectedRole] || {};
  const moduleKeys = Object.keys(currentRoleModules).filter(m =>
    m.toLowerCase().includes(searchModule.toLowerCase().trim())
  );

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
            <Badge variant="gold" size="sm">Access Control &amp; RBAC</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Principle of Least Privilege</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            Global Permissions &amp; Access Policy Matrix
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage granular privileges across administrative scopes, management tiers, and operational CRM modules.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetRoleDefaultsClick}
            disabled={isLoading}
            className="text-slate-300 hover:text-white hover:bg-white/10 border border-white/15"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Reset Defaults
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSaveRoles}
            disabled={isLoading}
            icon={<Save className="w-3.5 h-3.5" />}
          >
            Save Roles
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadPermissions}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Matrix
          </Button>
        </div>
      </div>

      {/* Error / Fallback Banner if server sync issue occurred */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>Note:</strong> {errorMsg}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadPermissions}
            className="text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 text-xs shrink-0"
          >
            Retry Sync
          </Button>
        </div>
      )}

      {/* Role Selection Tabs */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 flex items-center gap-2 overflow-x-auto scrollbar-none shadow-xs">
        {roles.map(r => (
          <button
            key={r}
            onClick={() => setSelectedRole(r)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              selectedRole === r
                ? 'bg-brand-blue text-white shadow-md'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Granular Scopes for <span className="text-brand-blue dark:text-cyan-400">{selectedRole}</span>
              <Badge variant="blue" size="sm">{moduleKeys.length} Resources</Badge>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Click any cell to toggle authorization. Module actions grant or revoke all privileges.</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Filter resources..."
              value={searchModule}
              onChange={e => setSearchModule(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-brand-blue"
            />
            <Badge variant="gold" size="sm">Server Enforced</Badge>
          </div>
        </div>

        {isLoading && Object.keys(currentRoleModules).length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-brand-blue animate-spin mx-auto" />
            <p className="text-xs text-slate-500">Loading policy definitions and role scopes...</p>
          </div>
        ) : moduleKeys.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Info className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">
              {searchModule ? `No platform resources matched "${searchModule}".` : `No resources configured for ${selectedRole}.`}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetRoleDefaults}
              className="text-xs"
              icon={<Sparkles className="w-3.5 h-3.5" />}
            >
              Populate Defaults
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs mt-4">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase text-slate-400">
                  <th className="pb-3 min-w-[170px]">Platform Resource</th>
                  {allActions.map(action => (
                    <th key={action} className="pb-3 text-center px-1 font-mono">{action}</th>
                  ))}
                  <th className="pb-3 text-right pr-2 min-w-[90px]">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                {moduleKeys.map(module => {
                  const assignedActions = currentRoleModules[module] || [];
                  const isAllGranted = allActions.every(a => assignedActions.includes(a));
                  const isNoneGranted = assignedActions.length === 0;

                  return (
                    <tr key={module} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                      <td className="py-3.5 font-bold font-sans text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-blue shrink-0"></span>
                          <span>{module}</span>
                        </div>
                      </td>
                      {allActions.map(action => {
                        const isGranted = assignedActions.includes(action);
                        return (
                          <td key={action} className="py-3.5 text-center px-1">
                            <button
                              onClick={() => handleToggleAction(module, action)}
                              className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-all cursor-pointer ${
                                isGranted
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs'
                                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 border border-transparent'
                              }`}
                              title={`${isGranted ? 'Revoke' : 'Grant'} ${action} on ${module}`}
                            >
                              {isGranted ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <X className="w-3 h-3 opacity-30" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3.5 text-right pr-2">
                        <div className="inline-flex items-center gap-1 font-sans">
                          <button
                            onClick={() => handleGrantAllInModule(module)}
                            disabled={isAllGranted}
                            className={`p-1 rounded-md text-[10px] font-bold ${
                              isAllGranted
                                ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                            title="Grant all actions in this resource"
                          >
                            All
                          </button>
                          <span className="text-slate-300 dark:text-slate-700">|</span>
                          <button
                            onClick={() => handleRevokeAllInModule(module)}
                            disabled={isNoneGranted}
                            className={`p-1 rounded-md text-[10px] font-bold ${
                              isNoneGranted
                                ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                            }`}
                            title="Revoke all actions in this resource"
                          >
                            None
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Two-Step Verification Modal: Save Role Permissions Matrix */}
      {isSaveModalOpen && (
        <TwoStepVerificationModal
          isOpen={isSaveModalOpen}
          title={`Enforce Role Permissions Matrix: ${selectedRole}`}
          subtitle="Two-Step Verification Protocol - Granular Scope & Least Privilege Enforcement"
          targetName={selectedRole}
          targetType="RBAC Role Policy"
          actionType="deploy"
          variant="primary"
          confirmButtonText="Save & Enforce Role Policy"
          isLoading={isExecutingAction}
          impactDescription={`Committing the permissions policy matrix for "${selectedRole}" immediately enforces module-level access rules across all assigned users and operational workloads.`}
          details={[
            { label: 'Target Role', value: selectedRole, highlight: true },
            { label: 'Active Granular Modules', value: `${Object.keys(matrix[selectedRole] || {}).length} configured resources` },
            { label: 'Security Standard', value: 'Principle of Least Privilege (PoLP)' },
            { label: 'Enforcement Mechanism', value: 'Real-time Server Enforced RBAC / ABAC' },
          ]}
          consequences={[
            `Immediately updates the authorized permissions for all users assigned to ${selectedRole}.`,
            'Broadcasts a real-time PERMISSIONS_UPDATED event over the Platform SSE pipeline.',
            'Generates an immutable cryptographic audit record tracking actor identity and modified scopes.',
          ]}
          onConfirm={handleConfirmSaveRoles}
          onCancel={() => setIsSaveModalOpen(false)}
        />
      )}

      {/* Two-Step Verification Modal: Reset Role Permissions to Default */}
      {isResetModalOpen && (
        <TwoStepVerificationModal
          isOpen={isResetModalOpen}
          title={`Reset Role Permissions to Factory Defaults: ${selectedRole}`}
          subtitle="Two-Step Verification Protocol - Revert Granular Access Scopes"
          targetName={selectedRole}
          targetType="RBAC Role Matrix"
          actionType="config"
          variant="warning"
          confirmButtonText="Revert to Factory Defaults"
          isLoading={isExecutingAction}
          impactDescription={`Resetting "${selectedRole}" will discard all custom module authorizations and restore default platform access privileges.`}
          details={[
            { label: 'Target Role', value: selectedRole, highlight: true },
            { label: 'Action Type', value: 'Factory Baseline Reset' },
            { label: 'Scope Affected', value: 'All CRM, Governance, and AI modules' },
          ]}
          consequences={[
            `All custom granted or revoked privileges for ${selectedRole} will be overwritten.`,
            'Restores original least-privilege matrix shipped with the platform.',
            'Logs a compliance audit event for role baseline reset.',
          ]}
          onConfirm={handleConfirmResetDefaults}
          onCancel={() => setIsResetModalOpen(false)}
        />
      )}
    </div>
  );
};
