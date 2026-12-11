import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi, RolePermissions } from '../../services/orgAdminApi';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  RefreshCw,
  Check,
  X,
  Sliders,
  Shield,
  Save,
  AlertCircle,
  Plus
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const OrgRolesPermissionsPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [rolesMatrix, setRolesMatrix] = useState<Record<string, Record<string, RolePermissions>>>({});
  const [selectedRole, setSelectedRole] = useState<string>('Sales Executive');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState<boolean>(false);
  const [newRoleName, setNewRoleName] = useState<string>('');
  const [isAddingRole, setIsAddingRole] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  const actions: Array<keyof RolePermissions> = ['create', 'read', 'update', 'delete', 'export'];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadRoles = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getRoles(tenantId);
      if (res && res.data) {
        setRolesMatrix(res.data);
        const roleKeys = Object.keys(res.data);
        if (roleKeys.length > 0 && !roleKeys.includes(selectedRole)) {
          setSelectedRole(roleKeys[0]);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load roles and permissions matrix.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, [tenantId]);

  const isSelfRoleLocked =
    String(currentUser?.role || '') === 'Organization Admin' && selectedRole === 'Organization Admin';

  const BUILTIN_ROLES = new Set([
    'Platform Admin',
    'Organization Admin',
    'Regional Manager',
    'Department Head',
    'Sales Manager',
    'Team Lead',
    'Sales Executive',
    'Business Development Executive',
    'Customer / Client',
  ]);

  const handleDeleteCustomRole = (roleToDelete: string) => {
    if (BUILTIN_ROLES.has(roleToDelete)) {
      appToast.error('Built-in system roles cannot be deleted.');
      return;
    }
    setRolesMatrix((prev) => {
      const next = { ...prev };
      delete next[roleToDelete];
      return next;
    });
    const remaining = Object.keys(rolesMatrix).filter((r) => r !== roleToDelete);
    setSelectedRole(remaining[0] || '');
    showToast(`Custom role "${roleToDelete}" removed.`);
  };

  const handleTogglePermission = (moduleName: string, action: keyof RolePermissions) => {
    if (isSelfRoleLocked) {
      appToast.error('Organization Admins cannot modify their own role permissions.');
      return;
    }
    if (!rolesMatrix[selectedRole] || !rolesMatrix[selectedRole][moduleName]) return;
    const current = !!rolesMatrix[selectedRole][moduleName][action];
    setRolesMatrix((prev) => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [moduleName]: {
          ...prev[selectedRole][moduleName],
          [action]: !current,
        },
      },
    }));
  };

  const handleSavePermissions = async () => {
    if (!rolesMatrix[selectedRole]) return;
    setIsSaving(true);
    try {
      await orgAdminApi.updateRolePermissions(
        selectedRole,
        rolesMatrix[selectedRole],
        tenantId
      );
      showToast(`Permissions successfully persisted for role "${selectedRole}".`);
    } catch (err: any) {
      showToast(`Failed to update permissions: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    try {
      setIsAddingRole(true);
      await orgAdminApi.createRole(newRoleName.trim(), undefined, tenantId);
      showToast(`Role "${newRoleName.trim()}" successfully created.`);
      setSelectedRole(newRoleName.trim());
      setIsAddRoleModalOpen(false);
      setNewRoleName('');
      await loadRoles();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to create role');
    } finally {
      setIsAddingRole(false);
    }
  };

  const availableRoles = Object.keys(rolesMatrix);
  const currentRoleModules = rolesMatrix[selectedRole] || {};
  const moduleNames = Object.keys(currentRoleModules);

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
            <Badge variant="gold" size="sm">Organization Access Control</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            Roles &amp; Granular Permissions Matrix
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage organization-scoped authorization rules, action-level privileges, and operational roles across CRM domains.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddRoleModalOpen(true)}
            className="!bg-[#2563EB] !text-white !border-[#2563EB] hover:!bg-[#1D4ED8] focus:ring-2 focus:ring-[#2563EB]/40 shadow-sm font-semibold"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Add Role
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={loadRoles}
            disabled={isLoading}
            className="!bg-white !text-[#2563EB] !border-[#2563EB]/40 hover:!bg-[#F1F5F9] focus:ring-2 focus:ring-[#2563EB]/30 shadow-sm font-semibold"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Rules
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleSavePermissions}
            disabled={isSaving || isLoading || isSelfRoleLocked}
            className="!bg-[#2563EB] !text-white !border-[#2563EB] hover:!bg-[#1D4ED8] focus:ring-2 focus:ring-[#2563EB]/40 shadow-md font-semibold"
            icon={<Save className="w-4 h-4" />}
          >
            {isSaving ? 'Saving...' : 'Save Matrix'}
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Role Selection Tabs */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 flex items-center gap-2 overflow-x-auto scrollbar-none">
        {availableRoles.length === 0 ? (
          <span className="text-xs text-slate-400 italic">No roles configured.</span>
        ) : (
          availableRoles.map((role) => (
            <button
              key={role}
              onClick={() => setSelectedRole(role)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                selectedRole === role
                  ? 'bg-brand-blue text-white shadow-md'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {role}
            </button>
          ))
        )}
      </div>

      {/* Permissions Detail Matrix */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-blue" />
              Authorization Matrix: <span className="text-brand-blue">{selectedRole || 'Select a Role'}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Granular action privileges per CRM module. Organization Admins cannot escalate to Platform Admin.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isSelfRoleLocked && (
              <Badge variant="warning" size="sm">
                <Lock className="w-3 h-3 mr-1 inline" /> Self-Edit Locked
              </Badge>
            )}
            {selectedRole && !BUILTIN_ROLES.has(selectedRole) && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleDeleteCustomRole(selectedRole)}
                className="text-xs"
              >
                Delete Role
              </Button>
            )}
            <Badge variant="info" size="sm">Audited Server-Side</Badge>
            <Badge variant="gold" size="sm">Tenant Scoped</Badge>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">CRM Module</th>
                {actions.map((act) => (
                  <th key={act} className="py-3 px-4 text-center capitalize">
                    {act}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {moduleNames.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No module rules defined for this role.
                  </td>
                </tr>
              ) : (
                moduleNames.map((mod) => {
                  const perms = currentRoleModules[mod] || {
                    create: false,
                    read: false,
                    update: false,
                    delete: false,
                    export: false,
                  };
                  return (
                    <tr
                      key={mod}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white capitalize flex items-center gap-2">
                        <Sliders className="w-3.5 h-3.5 text-slate-400" />
                        <span>{mod.replace(/_/g, ' ')}</span>
                      </td>
                      {actions.map((act) => {
                        const isGranted = !!perms[act];
                        return (
                          <td key={act} className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleTogglePermission(mod, act)}
                              className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-all ${
                                isGranted
                                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/30'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                              title={`${isGranted ? 'Revoke' : 'Grant'} ${act} on ${mod}`}
                            >
                              {isGranted ? (
                                <Check className="w-4 h-4 font-bold" />
                              ) : (
                                <X className="w-3.5 h-3.5 opacity-50" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Role Modal */}
      {isAddRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand-blue" />
                Add Custom Role
              </h3>
              <button
                onClick={() => setIsAddRoleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Role Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Regional Support Specialist"
                  value={newRoleName}
                  onChange={e => setNewRoleName(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <p className="text-[11px] text-slate-500">
                The new role will inherit baseline CRM permissions which you can subsequently fine-tune and save in the matrix.
              </p>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={() => setIsAddRoleModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isAddingRole || !newRoleName.trim()}
                >
                  {isAddingRole ? 'Creating...' : 'Create Role'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
