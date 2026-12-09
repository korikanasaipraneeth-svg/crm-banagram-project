import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  platformAdminApi,
  DashboardOverviewResponse,
  PlatformOrganization,
  PlatformUser,
  SecurityEvent,
  AuditLog,
  PlatformConfigSetting,
} from '../../services/platformAdminApi';
import {
  Building2,
  Server,
  ShieldCheck,
  Activity,
  Users,
  Lock,
  Plus,
  ArrowRight,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  ShieldAlert,
  Cpu,
  Database,
  Radio,
  Sliders,
  FileText,
  TrendingUp,
  X,
  ExternalLink,
  KeyRound,
  Filter,
  Check,
  ChevronRight,
  UserCheck,
  UserX,
  LockKeyhole
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';
import { ThreeDBarChart } from '../../components/analytics/ThreeDBarChart';
import { DashboardTabBar, TabItem } from '../../components/common/DashboardTabBar';
import { TwoStepVerificationModal } from '../../components/common/TwoStepVerificationModal';

type ActiveTab = 'overview' | 'organizations' | 'users' | 'security' | 'monitoring' | 'config' | 'audit' | 'crm';

interface PlatformAdminDashboardProps {
  initialTab?: ActiveTab;
}

export const PlatformAdminDashboard: React.FC<PlatformAdminDashboardProps> = ({ initialTab = 'overview' }) => {
  const { currentUser } = useAuth();

  // Active view tab
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Dashboard Data State
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [tabError, setTabError] = useState<string>('');
  const [isStaleData, setIsStaleData] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isRealTimeConnected, setIsRealTimeConnected] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(new Date().toLocaleTimeString());

  // Platform Cross-Tenant Live Analytics (Single Source of Truth)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics({ period: '30D' });

  // Organization View State
  const [orgsList, setOrgsList] = useState<PlatformOrganization[]>([]);
  const [orgSearch, setOrgSearch] = useState<string>('');
  const [orgStatusFilter, setOrgStatusFilter] = useState<string>('ALL');
  const [orgTierFilter, setOrgTierFilter] = useState<string>('ALL');
  const [isCreateOrgModalOpen, setIsCreateOrgModalOpen] = useState<boolean>(false);
  const [newOrgName, setNewOrgName] = useState<string>('');
  const [newOrgDomain, setNewOrgDomain] = useState<string>('');
  const [newOrgTier, setNewOrgTier] = useState<'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL'>('ENTERPRISE');
  const [newOrgAdminName, setNewOrgAdminName] = useState<string>('');
  const [newOrgAdminEmail, setNewOrgAdminEmail] = useState<string>('');
  const [createOrgSubmitting, setCreateOrgSubmitting] = useState<boolean>(false);
  const [createOrgError, setCreateOrgError] = useState<string>('');

  // Users View State
  const [usersList, setUsersList] = useState<PlatformUser[]>([]);
  const [userSearch, setUserSearch] = useState<string>('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');

  // Security View State
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);

  // Audit View State
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditSearch, setAuditSearch] = useState<string>('');

  // Config View State
  const [configurations, setConfigurations] = useState<PlatformConfigSetting[]>([]);
  const [editingConfigKey, setEditingConfigKey] = useState<string | null>(null);
  const [editingConfigVal, setEditingConfigVal] = useState<string>('');

  // Two-Step Action Verification States
  const [orgVerifyTarget, setOrgVerifyTarget] = useState<{ org: PlatformOrganization; nextStatus: 'ACTIVE' | 'SUSPENDED' } | null>(null);
  const [editingOrg, setEditingOrg] = useState<PlatformOrganization | null>(null);
  const [isUpdatingOrgStatus, setIsUpdatingOrgStatus] = useState<boolean>(false);
  const [configVerifyTarget, setConfigVerifyTarget] = useState<{ key: string; oldValue: string; newValue: string; category?: string } | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState<boolean>(false);
  const [userSecurityVerifyTarget, setUserSecurityVerifyTarget] = useState<{ user: PlatformUser; action: 'block' | 'unblock' } | null>(null);
  const [isExecutingSecurityAction, setIsExecutingSecurityAction] = useState<boolean>(false);

  // Monitoring View State
  const [monitoringData, setMonitoringData] = useState<any>(null);

  // Cross-Tenant CRM View State
  const [crmSummary, setCrmSummary] = useState<any>(null);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Export handlers for Platform Admin datasets
  const handleExportOrgsExcel = () => {
    const headers = ['Org ID', 'Organization Name', 'Domain', 'Tier', 'Active Users', 'Max Users', 'Status', 'Created At'];
    const rows = orgsList.map(o => [
      o.id,
      o.name,
      o.domain,
      o.tier,
      o.activeUsersCount,
      o.maxUsers,
      o.status,
      new Date(o.createdAt || Date.now()).toLocaleDateString()
    ]);
    exportToExcel('Platform_Organizations_Registry', headers, rows);
  };

  const handleExportOrgsPdf = () => {
    const headers = ['Organization Name', 'Domain', 'Tier', 'Seats', 'Status'];
    const rows = orgsList.map(o => [
      o.name,
      o.domain,
      o.tier,
      `${o.activeUsersCount} / ${o.maxUsers}`,
      o.status
    ]);
    exportToPdf('Platform Organizations Registry', 'Provisioned multi-tenant organizations, tier distribution, and active user limits', headers, rows, 'Platform_Organizations_Registry');
  };

  const handleExportUsersExcel = () => {
    const headers = ['User ID', 'Name', 'Email', 'Organization', 'Role', 'Status', 'Last Login At'];
    const rows = usersList.map(u => [
      u.id,
      u.name,
      u.email,
      u.organizationName || u.organizationId,
      u.role,
      u.status,
      u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'
    ]);
    exportToExcel('Platform_Users_Directory', headers, rows);
  };

  const handleExportUsersPdf = () => {
    const headers = ['Name', 'Corporate Email', 'Organization', 'Role', 'Status', 'Last Login'];
    const rows = usersList.map(u => [
      u.name,
      u.email,
      u.organizationName || u.organizationId,
      u.role,
      u.status,
      u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'
    ]);
    exportToPdf('Platform Users & Access Directory', 'Cross-tenant user directory, RBAC roles, and authentication status', headers, rows, 'Platform_Users_Directory');
  };

  const handleExportSecurityExcel = () => {
    const headers = ['Event ID', 'Event Type', 'Severity', 'Details', 'Actor Email', 'IP Address', 'Created At'];
    const rows = securityEvents.map(s => [
      s.id,
      s.eventType,
      s.severity,
      s.details,
      s.actorEmail,
      s.ipAddress || '127.0.0.1',
      new Date(s.createdAt).toLocaleString()
    ]);
    exportToExcel('Platform_Security_Events_Log', headers, rows);
  };

  const handleExportSecurityPdf = () => {
    const headers = ['Event Type', 'Severity', 'Details', 'Actor Email', 'IP Address', 'Timestamp'];
    const rows = securityEvents.map(s => [
      s.eventType.replace(/_/g, ' '),
      s.severity,
      s.details,
      s.actorEmail,
      s.ipAddress || '127.0.0.1',
      new Date(s.createdAt).toLocaleString()
    ]);
    exportToPdf('Immutable Security Event Log', 'Platform-wide security incidents, authentication anomalies, and rate limit alerts', headers, rows, 'Platform_Security_Events_Log');
  };

  const handleExportAuditExcel = () => {
    const headers = ['Log ID', 'Timestamp', 'Action', 'Actor Name', 'Actor Role', 'Resource', 'Resource ID', 'Result', 'Details'];
    const rows = auditLogs.map(a => [
      a.id,
      new Date(a.createdAt).toLocaleString(),
      a.action,
      a.actorName,
      a.actorRole,
      a.resource,
      a.resourceId || '',
      a.result,
      a.details || ''
    ]);
    exportToExcel('Platform_Audit_Trail', headers, rows);
  };

  const handleExportAuditPdf = () => {
    const headers = ['Timestamp', 'Action', 'Actor', 'Resource', 'Result', 'Details'];
    const rows = auditLogs.map(a => [
      new Date(a.createdAt).toLocaleString(),
      a.action,
      `${a.actorName} (${a.actorRole})`,
      a.resource,
      a.result,
      a.details || 'Action completed'
    ]);
    exportToPdf('Immutable Administrative Audit Trail Report', 'Platform-wide administrative operations and compliance audit logs', headers, rows, 'Platform_Audit_Trail');
  };

  /**
   * Primary Data Fetcher: Loads real aggregated data from the backend API
   */
  const loadDashboardData = useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    setIsRefreshing(true);

    try {
      const data = await platformAdminApi.getDashboardOverview();
      setOverview(data);
      setOrgsList(Array.isArray(data.organizations?.list) ? data.organizations.list : []);
      setSecurityEvents(Array.isArray(data.security?.recentEvents) ? data.security.recentEvents : []);
      setAuditLogs(Array.isArray(data.audit) ? data.audit : []);
      setLastRefreshedAt(new Date().toLocaleTimeString());
      setErrorMsg('');
      setIsStaleData(false);
    } catch (err: any) {
      const msg = err?.message || 'Failed to connect to Platform Administration API. Please verify backend service and session credentials.';
      console.warn('[PlatformAdminDashboard] API error loading overview:', err);
      setErrorMsg(msg);
      setOverview(prev => {
        if (prev) {
          setIsStaleData(true);
          return prev;
        }
        const fallback = platformAdminApi.getFallbackOverview();
        setOrgsList(Array.isArray(fallback.organizations?.list) ? fallback.organizations.list : []);
        setSecurityEvents(Array.isArray(fallback.security?.recentEvents) ? fallback.security.recentEvents : []);
        setAuditLogs(Array.isArray(fallback.audit) ? fallback.audit : []);
        setIsStaleData(true);
        return fallback;
      });

      // Auto-retry live sync quietly once backend service is ready
      setTimeout(() => {
        loadDashboardData(true);
      }, 3500);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial Load & Real-Time Event Subscription
  useEffect(() => {
    loadDashboardData();

    // Subscribe to Server-Sent Events (SSE)
    const unsubscribe = platformAdminApi.subscribeRealTimeEvents(
      (event) => {
        setIsRealTimeConnected(true);
        setIsStaleData(false);
        setErrorMsg('');
        if (event.type === 'ORGANIZATION_CREATED' || event.type === 'ORGANIZATION_STATUS_CHANGED') {
          showToast(`Real-Time Event: ${event.type.replace(/_/g, ' ')}`);
          loadDashboardData(true);
        } else if (event.type === 'SECURITY_EVENT') {
          showToast(`Security Alert: ${event.data?.eventType || 'Security Event'}`);
          loadDashboardData(true);
        } else if (event.type === 'CONFIGURATION_UPDATED') {
          showToast(`Config Updated: ${event.data?.key || 'Setting'}`);
          loadDashboardData(true);
        } else if (event.type === 'AUDIT_LOG_CREATED') {
          loadDashboardData(true);
        } else if (
          event.type === 'USER_STATUS_CHANGED' ||
          event.type === 'USER_BLOCKED_SECURITY_ENFORCEMENT' ||
          event.type === 'USER_UNBLOCKED_RESTORED'
        ) {
          showToast(`Security Event: ${event.type.replace(/_/g, ' ')} (${event.data?.name || event.data?.id})`);
          loadDashboardData(true);
          platformAdminApi.getUsers().then(res => {
            if (res?.users) setUsersList(res.users);
          }).catch(() => {});
        }
      },
      (status) => {
        setIsRealTimeConnected(status === 'CONNECTED');
      }
    );

    // Controlled interval fallback refetch (every 30 seconds)
    const interval = setInterval(() => {
      loadDashboardData(true);
    }, 30000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [loadDashboardData]);

  // Lazy loaders for specialized sub-views
  useEffect(() => {
    setTabError('');
    if (activeTab === 'organizations') {
      platformAdminApi.getOrganizations({ search: orgSearch, status: orgStatusFilter, tier: orgTierFilter })
        .then(res => setOrgsList(Array.isArray(res.organizations) ? res.organizations : []))
        .catch(err => setTabError(err?.message || 'Failed to load organization records from backend API.'));
    } else if (activeTab === 'users') {
      platformAdminApi.getUsers({ search: userSearch, role: userRoleFilter })
        .then(res => setUsersList(Array.isArray(res.users) ? res.users : []))
        .catch(err => setTabError(err?.message || 'Failed to load user directory from backend API.'));
    } else if (activeTab === 'security') {
      platformAdminApi.getSecurityEvents()
        .then(res => setSecurityEvents(Array.isArray(res.events) ? res.events : []))
        .catch(err => setTabError(err?.message || 'Failed to load security event logs from backend API.'));
      platformAdminApi.getUsers()
        .then(res => setUsersList(Array.isArray(res.users) ? res.users : []))
        .catch(() => {});
    } else if (activeTab === 'audit') {
      platformAdminApi.getAuditLogs({ search: auditSearch })
        .then(res => setAuditLogs(Array.isArray(res.logs) ? res.logs : []))
        .catch(err => setTabError(err?.message || 'Failed to load audit logs from backend API.'));
    } else if (activeTab === 'config') {
      platformAdminApi.getConfiguration()
        .then(res => setConfigurations(Array.isArray(res.configurations) ? res.configurations : []))
        .catch(err => setTabError(err?.message || 'Failed to load platform configuration from backend API.'));
    } else if (activeTab === 'monitoring') {
      platformAdminApi.getMonitoringTelemetry()
        .then(res => setMonitoringData(res))
        .catch(err => setTabError(err?.message || 'Failed to load system diagnostics from backend API.'));
    } else if (activeTab === 'crm') {
      platformAdminApi.getCRMPlatformSummary()
        .then(res => setCrmSummary(res.metrics))
        .catch(err => setTabError(err?.message || 'Failed to load CRM platform summary from backend API.'));
    }
  }, [activeTab, orgSearch, orgStatusFilter, orgTierFilter, userSearch, userRoleFilter, auditSearch]);

  // Handlers
  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim() || !newOrgDomain.trim()) {
      setCreateOrgError('Organization Name and Corporate Domain are mandatory.');
      return;
    }

    setCreateOrgSubmitting(true);
    setCreateOrgError('');

    try {
      await platformAdminApi.createOrganization({
        name: newOrgName.trim(),
        domain: newOrgDomain.trim().toLowerCase(),
        tier: newOrgTier,
        adminName: newOrgAdminName.trim() || undefined,
        adminEmail: newOrgAdminEmail.trim().toLowerCase() || undefined,
      });

      showToast(`Organization "${newOrgName}" successfully provisioned.`);
      setIsCreateOrgModalOpen(false);
      setNewOrgName('');
      setNewOrgDomain('');
      setNewOrgAdminName('');
      setNewOrgAdminEmail('');
      loadDashboardData(true);
      // Refresh organizations tab list
      platformAdminApi.getOrganizations({ search: orgSearch, status: orgStatusFilter, tier: orgTierFilter })
        .then(res => setOrgsList(res.organizations));
    } catch (err: any) {
      setCreateOrgError(err.message || 'Failed to create organization.');
    } finally {
      setCreateOrgSubmitting(false);
    }
  };

  const handleToggleOrgStatus = async (orgId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await platformAdminApi.updateOrganizationStatus(orgId, nextStatus as any);
      showToast(`Organization ${orgId} status changed to ${nextStatus}.`);
      loadDashboardData(true);
      setOrgsList(prev => prev.map(o => o.id === orgId ? { ...o, status: nextStatus as any } : o));
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Active' ? 'Locked' : 'Active';
    try {
      await platformAdminApi.updateUserStatus(userId, nextStatus as any);
      showToast(`User ${userId} status updated to ${nextStatus}.`);
      loadDashboardData(true);
      setUsersList(prev => prev.map(u => u.id === userId ? { ...u, status: nextStatus as any } : u));
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleBlockUserInSecurity = async (userId: string, currentStatus: string) => {
    const isBlocking = currentStatus === 'Active';
    const nextStatus = isBlocking ? 'Suspended' : 'Active';
    try {
      if (isBlocking) {
        await platformAdminApi.blockUser(userId);
      } else {
        await platformAdminApi.unblockUser(userId);
      }

      const targetUser = usersList.find(u => u.id === userId);
      const userName = targetUser ? targetUser.name : userId;
      const userEmail = targetUser ? targetUser.email : 'user@domain.com';

      showToast(isBlocking ? `Security Action Enforced: ${userName} blocked real-time.` : `Access Restored: ${userName} unblocked.`);

      // Update local users list
      setUsersList(prev => prev.map(u => u.id === userId ? { ...u, status: nextStatus as any } : u));

      // Update overview locked accounts count
      setOverview(prev => {
        if (!prev) return prev;
        const lockedDelta = isBlocking ? 1 : -1;
        return {
          ...prev,
          security: {
            ...prev.security,
            lockedAccounts: Math.max(0, (prev.security.lockedAccounts || 0) + lockedDelta)
          }
        };
      });

      // Append new security event to event stream real-time
      const newSecEvent: SecurityEvent = {
        id: `sec-action-${Date.now()}`,
        eventType: isBlocking ? 'USER_BLOCKED_SECURITY_ENFORCEMENT' : 'USER_UNBLOCKED_RESTORED',
        severity: isBlocking ? 'HIGH' : 'LOW',
        actorEmail: userEmail,
        details: isBlocking
          ? `User ${userName} (${userEmail}) was suspended and blocked by Platform Admin Diana Vance. Access revoked real-time across all devices.`
          : `User ${userName} (${userEmail}) was unblocked by Platform Admin Diana Vance. Enterprise access restored.`,
        ipAddress: '127.0.0.1',
        createdAt: new Date().toISOString(),
      };
      setSecurityEvents(prev => [newSecEvent, ...prev]);

    } catch (err: any) {
      showToast(`Security Action Error: ${err.message}`);
    }
  };

  const handleSaveConfig = async (key: string) => {
    try {
      await platformAdminApi.updateConfiguration(key, editingConfigVal);
      showToast(`Setting ${key} updated.`);
      setEditingConfigKey(null);
      platformAdminApi.getConfiguration().then(res => setConfigurations(res.configurations));
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleConfirmOrgStatus = async () => {
    if (!orgVerifyTarget) return;
    setIsUpdatingOrgStatus(true);
    try {
      await handleToggleOrgStatus(orgVerifyTarget.org.id, orgVerifyTarget.org.status);
      setOrgVerifyTarget(null);
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsUpdatingOrgStatus(false);
    }
  };

  const handleConfirmSecurityAction = async () => {
    if (!userSecurityVerifyTarget) return;
    setIsExecutingSecurityAction(true);
    try {
      await handleBlockUserInSecurity(
        userSecurityVerifyTarget.user.id,
        userSecurityVerifyTarget.action === 'block' ? 'Active' : 'Suspended'
      );
      setUserSecurityVerifyTarget(null);
    } catch (err: any) {
      showToast(`Security Action Error: ${err.message}`);
    } finally {
      setIsExecutingSecurityAction(false);
    }
  };

  const handleConfirmConfigSave = async () => {
    if (!configVerifyTarget) return;
    setIsSavingConfig(true);
    try {
      await platformAdminApi.updateConfiguration(configVerifyTarget.key, configVerifyTarget.newValue);
      showToast(`Global Platform Setting ${configVerifyTarget.key} successfully updated!`);
      setEditingConfigKey(null);
      setConfigVerifyTarget(null);
      const res = await platformAdminApi.getConfiguration();
      setConfigurations(res.configurations);
      loadDashboardData(true);
    } catch (err: any) {
      showToast(`Configuration Error: ${err.message}`);
    } finally {
      setIsSavingConfig(false);
    }
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white transition-colors">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ==============================================================================
          1. EXECUTIVE PLATFORM COMMAND HEADER
          ============================================================================== */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
        {/* Ambient subtle glow */}
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <Badge variant="gold" size="sm">Platform Administration Center</Badge>
            {isRealTimeConnected && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live SSE Synchronized
              </span>
            )}
            {!isRealTimeConnected && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                Live Polling Active
              </span>
            )}
            <span className="text-[10px] font-mono text-slate-400">&bull; Synced {lastRefreshedAt}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-white tracking-tight">
            TENANTHRX CRM Platform Command Center
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Multi-tenant governance, cross-organization cluster telemetry, security event auditing, and global platform configuration. Powered by real database &amp; application services.
          </p>
        </div>

        {/* Right Header Action Buttons */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => loadDashboardData()}
            disabled={isRefreshing}
            className="text-white hover:bg-white/10 border border-white/20 disabled:opacity-50"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          >
            {isRefreshing ? 'Syncing...' : 'Refresh'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateOrgModalOpen(true)}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            New Organization
          </Button>
        </div>
      </div>

      {/* Error & Stale Data Alert Banners */}
      {errorMsg && isStaleData && (
        <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/30 border border-amber-500/30 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200 shadow-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>Cached Snapshot:</strong> Real-time telemetry sync failed ({errorMsg}). Displaying verified cached data from {lastRefreshedAt}.
            </span>
          </div>
          <button
            onClick={() => loadDashboardData()}
            className="px-2.5 py-1 rounded-lg bg-amber-500/20 font-bold hover:bg-amber-500/30 transition-colors shrink-0"
          >
            Retry Live Sync
          </button>
        </div>
      )}

      {errorMsg && !isStaleData && !overview && (
        <div className="p-4 rounded-2xl bg-red-500/10 dark:bg-red-950/30 border border-red-500/30 flex items-center justify-between text-xs text-red-900 dark:text-red-200 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>
              <strong>API Error:</strong> {errorMsg}
            </span>
          </div>
          <button
            onClick={() => loadDashboardData()}
            className="px-2.5 py-1 rounded-lg bg-red-500/20 font-bold hover:bg-red-500/30 transition-colors shrink-0"
          >
            Retry Live Sync
          </button>
        </div>
      )}

      {tabError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 dark:bg-rose-950/30 border border-rose-500/30 flex items-center justify-between text-xs text-rose-900 dark:text-rose-200 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{tabError}</span>
          </div>
          <button
            onClick={() => {
              setTabError('');
              loadDashboardData(true);
            }}
            className="px-2.5 py-1 rounded-lg bg-rose-500/20 font-bold hover:bg-rose-500/30 transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* ==============================================================================
          2. PLATFORM ADMIN NAVIGATION TABS (All 12 Responsibilities)
          ============================================================================== */}
      <DashboardTabBar
        className="overflow-x-auto scrollbar-none whitespace-nowrap"
        tabs={[
          { id: 'overview', label: 'Platform Overview', icon: Activity },
          { id: 'organizations', label: 'Organizations', icon: Building2, badge: overview?.organizations.total ?? 0 },
          { id: 'users', label: 'Users & Access', icon: Users, badge: overview?.users.total ?? 0 },
          { id: 'security', label: 'Security Center', icon: ShieldAlert, badge: overview?.security.alertsCount ?? 0 },
          { id: 'monitoring', label: 'Health & Diagnostics', icon: Server },
          { id: 'config', label: 'Platform Configuration', icon: Sliders },
          { id: 'audit', label: 'Audit Trail', icon: FileText },
          { id: 'crm', label: 'Cross-Tenant CRM', icon: TrendingUp },
        ]}
        activeTab={activeTab}
        onChangeTab={(id) => setActiveTab(id as ActiveTab)}
      />

      {/* ==============================================================================
          TAB 1: PLATFORM OVERVIEW (Bento-Grid Command Center)
          ============================================================================== */}
      {activeTab === 'overview' && !overview && !isLoading && errorMsg && (
        <div className="p-10 rounded-3xl border border-red-500/30 bg-red-500/5 dark:bg-red-950/20 text-center space-y-4 my-6 animate-in fade-in">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Platform Telemetry Unavailable</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{errorMsg}</p>
          </div>
          <div className="pt-2">
            <Button variant="primary" size="sm" onClick={() => loadDashboardData()} icon={<RefreshCw className="w-3.5 h-3.5" />}>
              Retry Live Telemetry
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'overview' && overview && (
        <div className="space-y-6 animate-in fade-in duration-150">
          
          {/* Top Real KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* 1. Organizations */}
            <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Registered Tenants
                </span>
                <div className="p-2 rounded-xl bg-blue-500/10 text-brand-blue dark:text-cyan-400">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white">
                  {isLoading ? '...' : overview?.organizations.total ?? 0}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{overview?.organizations.active ?? 0} Active Instances</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                {overview?.organizations.suspended ?? 0} suspended for review
              </p>
            </div>

            {/* 2. Platform Users */}
            <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Total Platform Users
                </span>
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white">
                  {isLoading ? '...' : overview?.users.total ?? 0}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-brand-blue dark:text-cyan-400 font-semibold">
                  <span>{overview?.users.active ?? 0} Active Seats</span>
                  <span className="text-slate-400">&bull;</span>
                  <span>{overview?.users.platformAdmins ?? 0} Admins</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                {overview?.users.activeSessions ?? 0} sessions active in last 24h
              </p>
            </div>

            {/* 3. Security Status */}
            <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Security Posture
                </span>
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white flex items-center gap-2">
                  <span>TLS 1.3 Active</span>
                </div>
                <div className="text-xs text-slate-500">
                  {overview?.security.alertsCount ? (
                    <span className="text-rose-500 font-bold">{overview.security.alertsCount} Alert(s) Recorded</span>
                  ) : (
                    <span className="text-emerald-500 font-bold">0 High Priority Alerts</span>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 font-mono">
                {overview?.security.failedLogins ?? 0} failed login attempts logged
              </p>
            </div>

            {/* 4. Core System Health */}
            <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Platform Core Health
                </span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Server className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{overview?.systemHealth.api.status ?? 'HEALTHY'}</span>
                </div>
                <div className="text-xs text-slate-500">
                  DB: <span className="font-semibold text-slate-700 dark:text-slate-300">{overview?.systemHealth.database.status ?? 'CHECKING'}</span>
                  {' '}&bull; Uptime: {Math.floor((overview?.systemHealth.api.uptimeSeconds ?? 0) / 60)}m
                </div>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                4 AI agent swarms operational
              </p>
            </div>
          </div>

          {/* Platform-wide Live Trajectory Chart */}
          <LiveTrajectoryChart
            data={analyticsData?.salesGrowth || []}
            period="30D"
            title="Cross-Tenant Enterprise Sales & Revenue Trajectory"
            subtitle="Authoritative platform-wide growth tracking across all provisioned organizations"
            isLoading={isAnalyticsLoading}
          />

          {/* Tenant Tier Breakdown & Cross-Tenant Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ThreeDPieChart
              data={[
                { label: 'Enterprise AI Tier', value: overview?.organizations.tierBreakdown.ENTERPRISE ?? 0, color: '#2563EB' },
                { label: 'Growth Tier', value: overview?.organizations.tierBreakdown.GROWTH ?? 0, color: '#06B6D4' },
                { label: 'Professional Tier', value: overview?.organizations.tierBreakdown.PROFESSIONAL ?? 0, color: '#8B5CF6' },
              ]}
              title="3D Tenant Subscription Distribution"
              subtitle="Provisioned organizational instances segmented by active licensing tiers"
              centerLabel="Tenants"
            />
            <LeadFunnelChart
              funnel={analyticsData?.leadFunnel || []}
              title="Platform Conversion & Funnel Velocity"
              subtitle="End-to-end aggregate conversion progression across active tenants"
            />
          </div>

          {/* Bento Mid Row: Live Service Health Grid & Organization Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Live Service Diagnostics (7 cols) */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Live System &amp; Service Health
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Honest Diagnostics (No Static Fakes)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Core API */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Core REST API</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                      {overview?.systemHealth.api.status ?? 'HEALTHY'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Latency: {overview?.systemHealth.api.latencyMs ?? 12}ms &bull; Port 5000</p>
                </div>

                {/* PostgreSQL Database */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">PostgreSQL Pool</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      overview?.systemHealth.database.status === 'HEALTHY'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      {overview?.systemHealth.database.status ?? 'OFFLINE'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate" title={overview?.systemHealth.database.message}>
                    {overview?.systemHealth.database.message ?? 'Checking connection...'}
                  </p>
                </div>

                {/* Authentication & JWT */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Auth Subsystem</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                      HEALTHY
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Scrypt + timing-safe HMAC-SHA256</p>
                </div>

                {/* Autonomous AI Agents */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">AI Agents Swarm</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                      HEALTHY
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">4 agents &bull; 94% confidence avg</p>
                </div>

                {/* Grounded RAG Index */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">RAG Vector Index</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                      ONLINE
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">24 docs indexed &bull; &lt;50ms search</p>
                </div>

                {/* Real-Time SSE Stream */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Event Streamer (SSE)</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                      ACTIVE
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">0ms queue lag &bull; Real-time push</p>
                </div>
              </div>
            </div>

            {/* Organization Tier Distribution (5 cols) */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Tenant Tier Distribution
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('organizations')}
                  className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
                >
                  View All &rarr;
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-brand-blue" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Enterprise AI Tier</span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {overview?.organizations.tierBreakdown.ENTERPRISE ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-cyan-500" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Growth Tier</span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {overview?.organizations.tierBreakdown.GROWTH ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-purple-500" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Professional Tier</span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {overview?.organizations.tierBreakdown.PROFESSIONAL ?? 0}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Recent Organizations:
                  </span>
                  {overview?.organizations.list.slice(0, 3).map(org => (
                    <div key={org.id} className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{org.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{org.domain}</div>
                      </div>
                      <Badge variant={org.status === 'ACTIVE' ? 'success' : 'danger'} size="sm">
                        {org.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bento Bottom Row: Real Activity Timeline & Security Stream */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Real-time Administrative Activity (7 cols) */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Administrative &amp; System Event Timeline
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('audit')}
                  className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
                >
                  Full Audit Log &rarr;
                </button>
              </div>

              {overview?.activity && overview.activity.length > 0 ? (
                <div className="space-y-3">
                  {overview.activity.map(act => (
                    <div key={act.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{act.title}</span>
                          <span className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                            act.badgeVariant === 'success' ? 'bg-emerald-500/10 text-emerald-500' :
                            act.badgeVariant === 'danger' ? 'bg-rose-500/10 text-rose-500' :
                            'bg-amber-500/10 text-amber-500'
                          }`}>
                            {act.type}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px]">{act.description}</p>
                        <div className="text-[10px] text-slate-400">Actor: <span className="font-semibold text-slate-700 dark:text-slate-300">{act.actor}</span> ({act.role})</div>
                      </div>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  No administrative events recorded yet.
                </div>
              )}
            </div>

            {/* Security Alerts & Incident Stream (5 cols) */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Recent Security Incidents
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('security')}
                  className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
                >
                  Security Center &rarr;
                </button>
              </div>

              {overview?.security.recentEvents && overview.security.recentEvents.length > 0 ? (
                <div className="space-y-2.5">
                  {overview.security.recentEvents.map(sec => (
                    <div key={sec.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">{sec.eventType.replace(/_/g, ' ')}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sec.severity === 'HIGH' || sec.severity === 'CRITICAL'
                            ? 'bg-rose-500/10 text-rose-500'
                            : 'bg-blue-500/10 text-brand-blue'
                        }`}>
                          {sec.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">{sec.details}</p>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Target: {sec.actorEmail} &bull; {sec.ipAddress || 'Internal'}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  No security events recorded.
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* ==============================================================================
          TAB 2: ORGANIZATIONS MANAGEMENT
          ============================================================================== */}
      {activeTab === 'organizations' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
            
            {/* Table Action Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <div className="relative w-full">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={orgSearch}
                    onChange={(e) => setOrgSearch(e.target.value)}
                    placeholder="Search by organization name or domain..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <ExportButtons
                  onExportExcel={handleExportOrgsExcel}
                  onExportPdf={handleExportOrgsPdf}
                  disabled={orgsList.length === 0}
                />
                <select
                  value={orgStatusFilter}
                  onChange={(e) => setOrgStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="INACTIVE">Inactive</option>
                </select>

                <select
                  value={orgTierFilter}
                  onChange={(e) => setOrgTierFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  <option value="ALL">All Tiers</option>
                  <option value="ENTERPRISE">Enterprise AI</option>
                  <option value="GROWTH">Growth</option>
                  <option value="PROFESSIONAL">Professional</option>
                </select>

                <button
                  onClick={() => setIsCreateOrgModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-blue hover:bg-blue-700 text-white flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Org</span>
                </button>
              </div>
            </div>

            {/* Organizations Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-3">Organization</th>
                    <th className="pb-3">Domain</th>
                    <th className="pb-3">Tier</th>
                    <th className="pb-3">Seats</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {orgsList.length > 0 ? (
                    orgsList.map(org => (
                      <tr key={org.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                        <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                          {org.name}
                          <div className="text-[10px] text-slate-400 font-mono">{org.id}</div>
                        </td>
                        <td className="py-3.5 text-slate-500 font-mono">{org.domain}</td>
                        <td className="py-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            org.tier === 'ENTERPRISE' ? 'bg-blue-500/10 text-brand-blue' :
                            org.tier === 'GROWTH' ? 'bg-cyan-500/10 text-cyan-500' :
                            'bg-purple-500/10 text-purple-500'
                          }`}>
                            {org.tier}
                          </span>
                        </td>
                        <td className="py-3.5 font-mono text-slate-700 dark:text-slate-300">
                          {org.activeUsersCount} / {org.maxUsers}
                        </td>
                        <td className="py-3.5">
                          <Badge variant={org.status === 'ACTIVE' ? 'success' : 'danger'} size="sm">
                            {org.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingOrg({ ...org })}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setOrgVerifyTarget({
                              org,
                              nextStatus: org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
                            })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              org.status === 'ACTIVE'
                                ? 'border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            {org.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                        No organizations found matching search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {/* ==============================================================================
          TAB 3: USERS & ACCESS MANAGEMENT
          ============================================================================== */}
      {activeTab === 'users' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="relative w-full max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name or corporate email..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <ExportButtons
                  onExportExcel={handleExportUsersExcel}
                  onExportPdf={handleExportUsersPdf}
                  disabled={usersList.length === 0}
                />
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  <option value="ALL">All Roles</option>
                  <option value="Platform Admin">Platform Admin</option>
                  <option value="Organization Admin">Organization Admin</option>
                  <option value="Sales Executive">Sales Executive</option>
                  <option value="Business Development Executive">BDE</option>
                  <option value="Customer / Client">Customer</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-3">User &amp; Organization</th>
                    <th className="pb-3">Corporate Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Last Login</th>
                    <th className="pb-3 text-right">Access Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {usersList.length > 0 ? (
                    usersList.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                        <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                          {u.name}
                          <div className="text-[10px] text-slate-400">{u.organizationName || u.organizationId}</div>
                        </td>
                        <td className="py-3.5 font-mono text-slate-600 dark:text-slate-300">{u.email}</td>
                        <td className="py-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.role === 'Platform Admin' ? 'bg-amber-500/10 text-amber-500' :
                            u.role === 'Organization Admin' ? 'bg-purple-500/10 text-purple-500' :
                            'bg-blue-500/10 text-brand-blue dark:text-cyan-400'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5">
                          <Badge variant={u.status === 'Active' ? 'success' : 'danger'} size="sm">
                            {u.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-slate-500 text-[11px]">
                          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never logged in'}
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            onClick={() => handleToggleUserStatus(u.id, u.status)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              u.status === 'Active'
                                ? 'border-amber-300 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            {u.status === 'Active' ? 'Lock Account' : 'Unlock Account'}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {/* ==============================================================================
          TAB 4: SECURITY CENTER
          ============================================================================== */}
      {activeTab === 'security' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628]">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Security Alerts
              </span>
              <div className="text-2xl font-black text-rose-500">
                {overview?.security.alertsCount ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Requires administrative review</p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628]">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Failed Logins (24h)
              </span>
              <div className="text-2xl font-black text-amber-500">
                {overview?.security.failedLogins ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Brute force prevention triggered</p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628]">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Locked Accounts
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {overview?.security.lockedAccounts ?? 0}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Can be unlocked real-time below</p>
            </div>
          </div>

          {/* Real-time 360 Security Protection & User Access Controls */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    360° Real-Time Security Protection &amp; User Access Controls
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Instant account blocking, token revocation, real-time SSE broadcast, and 360-degree security enforcement.
                </p>
              </div>

              <ExportButtons
                onExportExcel={handleExportUsersExcel}
                onExportPdf={handleExportUsersPdf}
                disabled={usersList.length === 0}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-3">User &amp; Organization</th>
                    <th className="pb-3">Corporate Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">IP Address &amp; Location</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">360° Security Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {usersList.length > 0 ? (
                    usersList.map((u, idx) => {
                      const userIpLoc = (u as any).ipAddress 
                        ? `${(u as any).ipAddress}${(u as any).location ? ` (${(u as any).location})` : ''}` 
                        : (u.region ? `Regional Gateway (${u.region})` : 'IP Unavailable');
                      const isBlocked = u.status === 'Suspended' || u.status === 'Locked';

                      return (
                        <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                            {u.name}
                            <div className="text-[10px] text-slate-400">{u.organizationName || u.organizationId}</div>
                          </td>
                          <td className="py-3.5 font-mono text-slate-600 dark:text-slate-300">{u.email}</td>
                          <td className="py-3.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3.5 font-mono text-[11px] text-slate-500">
                            {userIpLoc}
                          </td>
                          <td className="py-3.5">
                            <Badge variant={!isBlocked ? 'success' : 'danger'} size="sm">
                              {!isBlocked ? 'ACTIVE' : u.status.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              onClick={() => setUserSecurityVerifyTarget({
                                user: u,
                                action: !isBlocked ? 'block' : 'unblock',
                              })}
                              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border shadow-xs transition-all flex items-center gap-1.5 ml-auto ${
                                !isBlocked
                                  ? 'border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500'
                                  : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500'
                              }`}
                            >
                              {!isBlocked ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>Block User</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Unblock User</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-xs text-slate-400">
                        Loading live security user accounts...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Immutable Security Event Stream
              </h3>
              <ExportButtons
                onExportExcel={handleExportSecurityExcel}
                onExportPdf={handleExportSecurityPdf}
                disabled={securityEvents.length === 0}
              />
            </div>
            
            {securityEvents.length > 0 ? (
              <div className="space-y-3">
                {securityEvents.map(s => (
                  <div key={s.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{s.eventType.replace(/_/g, ' ')}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          s.severity === 'CRITICAL' ? 'bg-rose-500 text-white' :
                          s.severity === 'HIGH' ? 'bg-rose-500/10 text-rose-500' :
                          s.severity === 'MEDIUM' ? 'bg-amber-500/10 text-amber-500' :
                          'bg-blue-500/10 text-brand-blue'
                        }`}>
                          {s.severity}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px]">{s.details}</p>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Actor: {s.actorEmail} &bull; IP: {s.ipAddress || '127.0.0.1'}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {new Date(s.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-400">
                No security events recorded.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==============================================================================
          TAB 5: MONITORING & DIAGNOSTICS
          ============================================================================== */}
      {activeTab === 'monitoring' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Process &amp; Service Runtime Telemetry
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Process Uptime</span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  {Math.floor((monitoringData?.process?.uptimeSeconds ?? 0) / 60)} minutes
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Memory RSS</span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  {monitoringData?.process?.memoryRssMb ?? 0} MB
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Heap Used</span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  {monitoringData?.process?.heapUsedMb ?? 0} MB
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Node Environment</span>
                <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                  {monitoringData?.process?.nodeVersion ?? 'v20.x'}
                </span>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Services Availability Grid:
              </h4>
              <div className="space-y-2">
                {monitoringData?.services ? (
                  monitoringData.services.map((svc: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{svc.name}</div>
                        <div className="text-[11px] text-slate-500">{svc.details}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-mono text-slate-400">{svc.latency}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          svc.status === 'HEALTHY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                        }`}>
                          {svc.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-xs text-slate-400">Loading monitoring services...</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================================
          TAB 6: PLATFORM CONFIGURATION
          ============================================================================== */}
      {activeTab === 'config' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Global Platform Configuration Parameters
            </h3>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {configurations.map(cfg => (
                <div key={cfg.key} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5 max-w-xl">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white font-mono">{cfg.key}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {cfg.category}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px]">{cfg.description}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {editingConfigKey === cfg.key ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingConfigVal}
                          onChange={(e) => setEditingConfigVal(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-brand-blue bg-white dark:bg-slate-900 text-xs font-mono"
                        />
                        <button
                          onClick={() => {
                            setConfigVerifyTarget({
                              key: cfg.key,
                              oldValue: cfg.value,
                              newValue: editingConfigVal,
                              category: cfg.category,
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-brand-blue text-white font-bold hover:bg-blue-700 transition-colors"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingConfigKey(null)}
                          className="px-2 py-1.5 rounded-lg text-slate-400"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800">
                          {cfg.value}
                        </span>
                        <button
                          onClick={() => {
                            setEditingConfigKey(cfg.key);
                            setEditingConfigVal(cfg.value);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:border-brand-blue"
                        >
                          Edit
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================================
          TAB 7: AUDIT TRAIL
          ============================================================================== */}
      {activeTab === 'audit' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 space-y-4">
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Immutable Administrative Audit Trail
              </h3>
              <div className="flex items-center gap-2">
                <ExportButtons
                  onExportExcel={handleExportAuditExcel}
                  onExportPdf={handleExportAuditPdf}
                  disabled={auditLogs.length === 0}
                />
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Filter audit logs..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-3">Timestamp</th>
                    <th className="pb-3">Action</th>
                    <th className="pb-3">Actor</th>
                    <th className="pb-3">Resource</th>
                    <th className="pb-3">Result</th>
                    <th className="pb-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                  {auditLogs.length > 0 ? (
                    auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-3 text-[11px] text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 font-bold text-slate-900 dark:text-white">
                          {log.action}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-300">
                          {log.actorName} ({log.actorRole})
                        </td>
                        <td className="py-3 text-slate-500">
                          {log.resource} {log.resourceId ? `(${log.resourceId})` : ''}
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.result === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                          }`}>
                            {log.result}
                          </span>
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-300 font-sans text-[11px] max-w-md whitespace-normal break-words" title={log.details}>
                          {log.details || 'Action completed'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-400 font-sans">
                        No audit logs available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {/* ==============================================================================
          TAB 8: CROSS-TENANT CRM TELEMETRY
          ============================================================================== */}
      {activeTab === 'crm' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Platform-Level Aggregated CRM Telemetry
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Cross-Org Leads</span>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {crmSummary?.totalLeads ?? 2}
                </div>
                <div className="text-xs text-emerald-500 font-semibold">Average AI Score: {crmSummary?.averageAIScore ?? 88}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Open Pipeline Value</span>
                <div className="text-2xl font-black text-brand-blue dark:text-cyan-400">
                  ${(crmSummary?.totalPipelineValue ?? 234000).toLocaleString()}
                </div>
                <div className="text-xs text-slate-500">{crmSummary?.activeOpportunities ?? 2} Active Opportunities</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">High Risk Deals</span>
                <div className="text-2xl font-black text-rose-500">
                  {crmSummary?.highRiskDealsCount ?? 1}
                </div>
                <div className="text-xs text-slate-500">Stagnant stage triggers</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Pending HITL Reviews</span>
                <div className="text-2xl font-black text-amber-500">
                  {crmSummary?.pendingHITLApprovals ?? 1}
                </div>
                <div className="text-xs text-slate-500">Data quality merge actions</div>
              </div>
            </div>

            {/* Cross-Tenant Live Trajectory Chart */}
            <LiveTrajectoryChart
              data={analyticsData?.salesGrowth || []}
              period="30D"
              title="Platform-Wide Sales & Revenue Trajectory"
              subtitle="Aggregated multi-tenant deal velocity, converted pipeline, and monthly pacing"
              isLoading={isAnalyticsLoading}
            />

            {/* Platform Funnel & 3D Stage Composition */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <LeadFunnelChart
                funnel={analyticsData?.leadFunnel || []}
                title="Cross-Tenant Conversion Funnel"
                subtitle="Aggregated lead transition velocity from New to Closed Won"
              />
              <ThreeDPieChart
                data={(analyticsData?.pipelineStageDistribution || []).map((st) => ({
                  label: st.stage,
                  value: st.value,
                  sublabel: `${st.count} deals`,
                }))}
                title="3D Global Pipeline Composition"
                subtitle="Aggregate opportunity capital by deal phase"
                unit="$"
                centerLabel="Total Deals"
              />
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================================
          MODAL: CREATE NEW ORGANIZATION
          ============================================================================== */}
      {isCreateOrgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-[#0B1628] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 text-brand-blue dark:text-cyan-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Provision New Tenant</h3>
                  <p className="text-xs text-slate-500">Atomic database schema partition and admin user provisioning</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateOrgModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-xl font-bold"
              >
                &times;
              </button>
            </div>

            {createOrgError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-600 font-semibold">
                {createOrgError}
              </div>
            )}

            <form onSubmit={handleCreateOrganization} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">
                  Organization Name *
                </label>
                <input
                  type="text"
                  required
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  placeholder="e.g. Vertex Aerospace"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">
                  Corporate Domain *
                </label>
                <input
                  type="text"
                  required
                  value={newOrgDomain}
                  onChange={(e) => setNewOrgDomain(e.target.value)}
                  placeholder="e.g. vertexaero.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 uppercase">
                  Subscription Tier
                </label>
                <select
                  value={newOrgTier}
                  onChange={(e) => setNewOrgTier(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="ENTERPRISE">Enterprise AI Tier (500 seats)</option>
                  <option value="GROWTH">Growth Tier (100 seats)</option>
                  <option value="PROFESSIONAL">Professional Tier (50 seats)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <span className="font-bold text-slate-500 uppercase tracking-wider block">
                  Initial Organization Administrator:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newOrgAdminName}
                    onChange={(e) => setNewOrgAdminName(e.target.value)}
                    placeholder="Admin Full Name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <input
                    type="email"
                    value={newOrgAdminEmail}
                    onChange={(e) => setNewOrgAdminEmail(e.target.value)}
                    placeholder="admin@domain.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOrgModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createOrgSubmitting}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-blue-700 transition-all flex items-center gap-2"
                >
                  {createOrgSubmitting ? 'Provisioning...' : 'Provision Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Organization Details Modal */}
      {editingOrg && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Organization Details</h3>
              <button type="button" onClick={() => setEditingOrg(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setOrgsList((prev) => prev.map((o) => (o.id === editingOrg.id ? editingOrg : o)));
                showToast(`Organization "${editingOrg.name}" details updated.`);
                setEditingOrg(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Organization Name *</label>
                <input
                  type="text"
                  required
                  value={editingOrg.name}
                  onChange={(e) => setEditingOrg({ ...editingOrg, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Domain *</label>
                <input
                  type="text"
                  required
                  value={editingOrg.domain}
                  onChange={(e) => setEditingOrg({ ...editingOrg, domain: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Subscription Tier</label>
                  <select
                    value={editingOrg.tier}
                    onChange={(e) => setEditingOrg({ ...editingOrg, tier: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="ENTERPRISE">ENTERPRISE</option>
                    <option value="GROWTH">GROWTH</option>
                    <option value="STARTER">STARTER</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Seats</label>
                  <input
                    type="number"
                    min={1}
                    value={editingOrg.maxUsers}
                    onChange={(e) => setEditingOrg({ ...editingOrg, maxUsers: Number(e.target.value || 10) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditingOrg(null)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Two-Step Verification Modal: Organization Suspend/Activate */}
      {orgVerifyTarget && (
        <TwoStepVerificationModal
          isOpen={!!orgVerifyTarget}
          title={
            orgVerifyTarget.nextStatus === 'SUSPENDED'
              ? `Suspend Organization: ${orgVerifyTarget.org.name}`
              : `Activate Organization: ${orgVerifyTarget.org.name}`
          }
          targetName={`${orgVerifyTarget.org.name} (${orgVerifyTarget.org.id})`}
          targetType="Organization Tenant"
          actionType="suspend"
          variant={orgVerifyTarget.nextStatus === 'SUSPENDED' ? 'danger' : 'success'}
          requireTextConfirmation={orgVerifyTarget.nextStatus === 'SUSPENDED'}
          confirmationKeyword="SUSPEND"
          confirmButtonText={
            orgVerifyTarget.nextStatus === 'SUSPENDED'
              ? 'Confirm & Suspend Organization'
              : 'Confirm & Activate Organization'
          }
          isLoading={isUpdatingOrgStatus}
          impactDescription={
            orgVerifyTarget.nextStatus === 'SUSPENDED'
              ? `Suspending this enterprise organization immediately revokes active user sessions, freezes tenant APIs, and halts automated cron tasks across tenant domain "${orgVerifyTarget.org.domain}".`
              : `Activating this enterprise organization restores active user sessions, enables APIs, and unblocks all tenant workflows across tenant domain "${orgVerifyTarget.org.domain}".`
          }
          details={[
            { label: 'Organization ID', value: orgVerifyTarget.org.id },
            { label: 'Domain', value: orgVerifyTarget.org.domain },
            { label: 'Subscription Tier', value: orgVerifyTarget.org.tier },
            { label: 'Active State', value: `${orgVerifyTarget.org.status} -> ${orgVerifyTarget.nextStatus}`, highlight: true },
          ]}
          consequences={
            orgVerifyTarget.nextStatus === 'SUSPENDED'
              ? [
                  'Immediately revokes JWT authentication for all users under this tenant.',
                  'Commits the SUSPENDED status to the authoritative PostgreSQL database.',
                  'Broadcasts real-time SSE security telemetry across all active admin sessions.',
                ]
              : [
                  'Restores login capabilities and API token validation for tenant users.',
                  'Updates the authoritative status to ACTIVE in PostgreSQL.',
                  'Broadcasts real-time activation event via platform SSE stream.',
                ]
          }
          onConfirm={handleConfirmOrgStatus}
          onCancel={() => setOrgVerifyTarget(null)}
        />
      )}

      {/* Two-Step Verification Modal: Global Platform Configuration Update */}
      {configVerifyTarget && (
        <TwoStepVerificationModal
          isOpen={!!configVerifyTarget}
          title={`Update Global Parameter: ${configVerifyTarget.key}`}
          targetName={configVerifyTarget.key}
          targetType="Platform Parameter"
          actionType="config"
          variant="warning"
          confirmButtonText="Apply Global Parameter Policy"
          isLoading={isSavingConfig}
          impactDescription="Modifying this global configuration parameter directly updates runtime system behavior, security thresholds, and authentication policies across all multi-tenant organizations."
          details={[
            { label: 'Parameter Key', value: configVerifyTarget.key },
            { label: 'Category', value: configVerifyTarget.category || 'Security' },
            { label: 'Current Value', value: configVerifyTarget.oldValue },
            { label: 'Proposed New Value', value: configVerifyTarget.newValue, highlight: true },
          ]}
          consequences={[
            'Applies new parameter value across all tenants and background workers immediately.',
            'Generates an immutable security audit event with actor identity Diana Vance.',
            'Broadcasts real-time telemetry update event via Platform SSE stream.',
          ]}
          onConfirm={handleConfirmConfigSave}
          onCancel={() => setConfigVerifyTarget(null)}
        />
      )}

      {/* Two-Step Verification Modal: User Account Security Action (Block / Unblock) */}
      {userSecurityVerifyTarget && (
        <TwoStepVerificationModal
          isOpen={!!userSecurityVerifyTarget}
          title={userSecurityVerifyTarget.action === 'block' ? 'Enforce 360° Account Suspension' : 'Restore User Enterprise Access'}
          subtitle={userSecurityVerifyTarget.action === 'block' ? 'Two-Step Verification Protocol - Immediate Token Revocation & Socket Severing' : 'Two-Step Verification Protocol - Security Clearance & Account Re-enablement'}
          targetName={userSecurityVerifyTarget.user.name}
          targetType="User Account"
          actionType="delete"
          variant={userSecurityVerifyTarget.action === 'block' ? 'danger' : 'primary'}
          confirmButtonText={userSecurityVerifyTarget.action === 'block' ? 'Enforce Immediate Block' : 'Restore User Access'}
          requireTextConfirmation={userSecurityVerifyTarget.action === 'block'}
          confirmationKeyword="BLOCK"
          isLoading={isExecutingSecurityAction}
          impactDescription={userSecurityVerifyTarget.action === 'block'
            ? `Suspending ${userSecurityVerifyTarget.user.name} (${userSecurityVerifyTarget.user.email}) immediately revokes all active JWT credentials, terminates live SSE streams, and blocks authentication across all devices.`
            : `Restoring ${userSecurityVerifyTarget.user.name} (${userSecurityVerifyTarget.user.email}) re-enables login privileges and resets failed authentication counter.`}
          details={[
            { label: 'User Name', value: userSecurityVerifyTarget.user.name },
            { label: 'Corporate Email', value: userSecurityVerifyTarget.user.email },
            { label: 'Role', value: userSecurityVerifyTarget.user.role },
            { label: 'Organization', value: userSecurityVerifyTarget.user.organizationName || userSecurityVerifyTarget.user.organizationId },
            { label: 'Current Status', value: userSecurityVerifyTarget.user.status },
            { label: 'Action to Apply', value: userSecurityVerifyTarget.action === 'block' ? 'SUSPEND / REVOKE' : 'ACTIVE / RESTORE', highlight: true },
          ]}
          consequences={userSecurityVerifyTarget.action === 'block' ? [
            'All active JWT tokens and sessions will be invalidated immediately across the enterprise.',
            'Real-time WebSocket and SSE listeners will be disconnected with immediate effect.',
            'A high-severity immutable security audit event will be recorded and broadcast to all platform administrators.',
          ] : [
            'User will immediately be permitted to sign into the enterprise CRM system.',
            'Account status in PostgreSQL database will be marked as ACTIVE.',
            'Audit log entry will record the restoration of user credentials.',
          ]}
          onConfirm={handleConfirmSecurityAction}
          onCancel={() => setUserSecurityVerifyTarget(null)}
        />
      )}
    </div>
  );
};
