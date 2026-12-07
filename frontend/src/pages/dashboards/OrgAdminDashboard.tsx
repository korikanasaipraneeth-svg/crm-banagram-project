import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  orgAdminApi,
  OrgDashboardOverviewResponse,
  OrgProfile,
  OrgUser,
  OrgDepartment,
  RolePermissions,
  CRMConfig,
  OrgIntegration,
  OrgWorkflow,
  OrgAuditLog,
  OrgSupportTicket,
} from '../../services/orgAdminApi';
import {
  Building2,
  Users,
  Shield,
  Layers,
  Settings,
  Boxes,
  TrendingUp,
  Lock,
  Unlock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  FileText,
  Sliders,
  Radio,
  Workflow,
  Mail,
  Link2,
  Check,
  X,
  ChevronRight,
  LifeBuoy,
  Save,
  ArrowRight,
  Globe,
  Clock,
  Sparkles,
  Database,
  ShieldAlert,
  Server,
  DollarSign,
  Activity,
  Briefcase
} from 'lucide-react';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Link } from 'react-router-dom';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';
import { DashboardTabBar, TabItem } from '../../components/common/DashboardTabBar';
import { ThreeDBarChart } from '../../components/analytics/ThreeDBarChart';

type ActiveTab =
  | 'overview'
  | 'profile'
  | 'users'
  | 'departments'
  | 'roles'
  | 'crm_config'
  | 'sales_analytics'
  | 'security'
  | 'audit'
  | 'integrations_workflows';

interface OrgAdminDashboardProps {
  initialTab?: ActiveTab;
}

export const OrgAdminDashboard: React.FC<OrgAdminDashboardProps> = ({ initialTab = 'overview' }) => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  // Live Analytics Data Layer
  const {
    salesGrowth,
    leadFunnel,
    pipelineStages,
    leadSources,
    products: analyticsProducts,
    departments: analyticsDepartments,
    period: analyticsPeriod,
    setPeriod: setAnalyticsPeriod,
    isLoading: isAnalyticsLoading,
  } = useDashboardAnalytics({ tenantId });

  // Active view tab
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  // Loading & Real-time State
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isRealTimeConnected, setIsRealTimeConnected] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(new Date().toLocaleTimeString());
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // Dashboard Overview
  const [overview, setOverview] = useState<OrgDashboardOverviewResponse | null>(null);

  // Profile State
  const [profile, setProfile] = useState<OrgProfile | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [editLegalName, setEditLegalName] = useState<string>('');
  const [editDomain, setEditDomain] = useState<string>('');
  const [editTimezone, setEditTimezone] = useState<string>('');
  const [editCurrency, setEditCurrency] = useState<string>('');
  const [editAddress, setEditAddress] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editContactEmail, setEditContactEmail] = useState<string>('');

  // Users State
  const [usersList, setUsersList] = useState<OrgUser[]>([]);
  const [userSearch, setUserSearch] = useState<string>('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState<string>('ALL');
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState<boolean>(false);
  const [newFirstName, setNewFirstName] = useState<string>('');
  const [newLastName, setNewLastName] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newRole, setNewRole] = useState<string>('Sales Executive');
  const [newDepartment, setNewDepartment] = useState<string>('Enterprise Sales & Revenue');
  const [newRegion, setNewRegion] = useState<string>('North America');

  // Departments State
  const [departmentsList, setDepartmentsList] = useState<OrgDepartment[]>([]);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState<boolean>(false);
  const [newDeptName, setNewDeptName] = useState<string>('');
  const [newDeptCode, setNewDeptCode] = useState<string>('');
  const [newDeptHead, setNewDeptHead] = useState<string>('');
  const [newDeptHeadEmail, setNewDeptHeadEmail] = useState<string>('');
  const [newDeptBudget, setNewDeptBudget] = useState<number>(250000);
  const [newDeptDesc, setNewDeptDesc] = useState<string>('');

  // Roles & Permissions State
  const [rolesMatrix, setRolesMatrix] = useState<Record<string, Record<string, RolePermissions>>>({});
  const [selectedRoleForMatrix, setSelectedRoleForMatrix] = useState<string>('Sales Manager');

  // CRM Config State
  const [crmConfig, setCrmConfig] = useState<CRMConfig | null>(null);

  // Security State
  const [securityData, setSecurityData] = useState<any>(null);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<OrgAuditLog[]>([]);
  const [auditSearch, setAuditSearch] = useState<string>('');

  // Integrations & Workflows State
  const [integrationsList, setIntegrationsList] = useState<OrgIntegration[]>([]);
  const [workflowsList, setWorkflowsList] = useState<OrgWorkflow[]>([]);
  const [governanceData, setGovernanceData] = useState<any>(null);
  const [supportData, setSupportData] = useState<any>(null);

  // New Workflow Modal
  const [isWfModalOpen, setIsWfModalOpen] = useState<boolean>(false);
  const [newWfName, setNewWfName] = useState<string>('');
  const [newWfTrigger, setNewWfTrigger] = useState<string>('On Lead Score Calculated');
  const [newWfCondition, setNewWfCondition] = useState<string>('Score >= 80');
  const [newWfAction, setNewWfAction] = useState<string>('Notify Sales Manager via Slack');

  // New Support Ticket Modal
  const [isTicketModalOpen, setIsTicketModalOpen] = useState<boolean>(false);
  const [ticketSubject, setTicketSubject] = useState<string>('');
  const [ticketDesc, setTicketDesc] = useState<string>('');
  const [ticketPriority, setTicketPriority] = useState<string>('MEDIUM');
  const [ticketCategory, setTicketCategory] = useState<string>('Configuration');

  /**
   * Load Core Aggregated Data
   */
  const loadDashboardData = useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    setIsRefreshing(true);
    setErrorMsg('');

    try {
      const data = await orgAdminApi.getDashboardOverview(tenantId);
      setOverview(data);
      setProfile(data.profile);
      setDepartmentsList(data.departments || []);
      setAuditLogs(data.recentAuditLogs || []);
      setWorkflowsList(data.workflowsSummary || []);

      // Seed edit fields
      if (data.profile) {
        setEditLegalName(data.profile.legalName || '');
        setEditDomain(data.profile.domain || '');
        setEditTimezone(data.profile.timezone || '');
        setEditCurrency(data.profile.currency || '');
        setEditAddress(data.profile.address || '');
        setEditPhone(data.profile.phone || '');
        setEditContactEmail(data.profile.contactEmail || '');
      }

      setLastRefreshedAt(new Date().toLocaleTimeString());
    } catch (err: any) {
      console.error('Failed to load Org Admin data:', err);
      setErrorMsg(err.message || 'Error connecting to organization administration service');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [tenantId]);

  /**
   * Load Tab-Specific Data on Demand
   */
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (activeTab === 'users') {
      orgAdminApi.getUsers(undefined, tenantId).then(res => setUsersList(res.data)).catch(err => {
        console.error('Failed to load users:', err);
        showToast(`Failed to load users: ${err.message || 'Network error'}`);
      });
    } else if (activeTab === 'roles') {
      orgAdminApi.getRoles(tenantId).then(res => setRolesMatrix(res.data)).catch(err => {
        console.error('Failed to load roles:', err);
        showToast(`Failed to load roles: ${err.message || 'Network error'}`);
      });
    } else if (activeTab === 'crm_config') {
      orgAdminApi.getCRMConfig(tenantId).then(res => setCrmConfig(res.data)).catch(err => {
        console.error('Failed to load CRM configuration:', err);
        showToast(`Failed to load CRM configuration: ${err.message || 'Network error'}`);
      });
    } else if (activeTab === 'security') {
      orgAdminApi.getSecurity(tenantId).then(res => setSecurityData(res.data)).catch(err => {
        console.error('Failed to load security posture:', err);
        showToast(`Failed to load security posture: ${err.message || 'Network error'}`);
      });
    } else if (activeTab === 'audit') {
      orgAdminApi.getAuditLogs({ limit: 50 }, tenantId).then(res => setAuditLogs(res.data)).catch(err => {
        console.error('Failed to load audit logs:', err);
        showToast(`Failed to load audit logs: ${err.message || 'Network error'}`);
      });
    } else if (activeTab === 'integrations_workflows') {
      Promise.all([
        orgAdminApi.getIntegrations(tenantId),
        orgAdminApi.getWorkflows(tenantId),
        orgAdminApi.getDataGovernance(tenantId),
        orgAdminApi.getSupport(tenantId),
      ]).then(([intRes, wfRes, govRes, supRes]) => {
        setIntegrationsList(intRes.data);
        setWorkflowsList(wfRes.data);
        setGovernanceData(govRes.data);
        setSupportData(supRes.data);
      }).catch(err => {
        console.error('Failed to load integrations & workflows:', err);
        showToast(`Failed to load integrations & workflows: ${err.message || 'Network error'}`);
      });
    }
  }, [activeTab, tenantId]);

  /**
   * SSE Real-Time Event Listener
   */
  useEffect(() => {
    setIsRealTimeConnected(false);
    const unsubscribe = orgAdminApi.subscribeToOrgEvents(tenantId, (event) => {
      console.log('[SSE EVENT RECEIVED]', event);
      if (event.type === 'CONNECTED') {
        setIsRealTimeConnected(true);
      } else if (event.type === 'DISCONNECTED') {
        setIsRealTimeConnected(false);
      } else if (event.type === 'heartbeat' || event.type === 'ping' || event.type === 'handshake') {
        return;
      } else {
        // Refresh silently on updates
        loadDashboardData(true);
        showToast(`Real-Time Update: ${event.type.replace(/_/g, ' ')}`);
      }
    });

    return () => {
      unsubscribe();
      setIsRealTimeConnected(false);
    };
  }, [tenantId, loadDashboardData]);

  // Handlers for Profile Update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await orgAdminApi.updateProfile({
        legalName: editLegalName,
        domain: editDomain,
        timezone: editTimezone,
        currency: editCurrency,
        address: editAddress,
        phone: editPhone,
        contactEmail: editContactEmail,
      }, tenantId);
      setProfile(res.data);
      setIsProfileModalOpen(false);
      showToast('Organization profile updated successfully.');
      loadDashboardData(true);
    } catch (err: any) {
      showToast(err.message || 'Failed to update profile');
    }
  };

  // Handlers for User Management
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await orgAdminApi.createUser({
        firstName: newFirstName,
        lastName: newLastName,
        email: newEmail,
        role: newRole,
        department: newDepartment,
        region: newRegion,
      }, tenantId);
      setUsersList([res.data, ...usersList]);
      setIsCreateUserModalOpen(false);
      setNewFirstName('');
      setNewLastName('');
      setNewEmail('');
      showToast(`User ${res.data.email} provisioned successfully.`);
      loadDashboardData(true);
    } catch (err: any) {
      showToast(err.message || 'Failed to create user');
    }
  };

  const handleToggleLockUser = async (user: OrgUser) => {
    try {
      if (user.status === 'Locked') {
        const res = await orgAdminApi.unlockUser(user.id, tenantId);
        setUsersList(usersList.map(u => u.id === user.id ? res.data : u));
        showToast(`Account for ${user.email} unlocked.`);
      } else {
        const res = await orgAdminApi.lockUser(user.id, tenantId);
        setUsersList(usersList.map(u => u.id === user.id ? res.data : u));
        showToast(`Account for ${user.email} locked.`);
      }
      loadDashboardData(true);
    } catch (err: any) {
      showToast(err.message || 'Failed to toggle account lock');
    }
  };

  // Handlers for Department Management
  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await orgAdminApi.createDepartment({
        name: newDeptName,
        code: newDeptCode,
        description: newDeptDesc,
        headName: newDeptHead,
        headEmail: newDeptHeadEmail,
        budget: newDeptBudget,
      }, tenantId);
      setDepartmentsList((prev) => [...prev.filter(d => d.id !== res.data.id), res.data]);
      setIsDeptModalOpen(false);
      setNewDeptName('');
      setNewDeptCode('');
      setNewDeptDesc('');
      setNewDeptHead('');
      setNewDeptHeadEmail('');
      setNewDeptBudget(100000);
      showToast(`Department "${res.data.name}" established.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to create department');
    }
  };

  // Handlers for Workflows & Integrations
  const handleToggleWorkflow = async (wf: OrgWorkflow) => {
    try {
      const updated = await orgAdminApi.toggleWorkflow(wf.id, !wf.isActive, tenantId);
      setWorkflowsList(workflowsList.map(w => w.id === wf.id ? updated.data : w));
      showToast(`Workflow "${wf.name}" ${!wf.isActive ? 'enabled' : 'paused'}.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to toggle workflow');
    }
  };

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await orgAdminApi.createWorkflow({
        name: newWfName,
        trigger: newWfTrigger,
        condition: newWfCondition,
        action: newWfAction,
      }, tenantId);
      setWorkflowsList([...workflowsList, res.data]);
      setIsWfModalOpen(false);
      setNewWfName('');
      showToast(`Workflow rule created successfully.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to create workflow');
    }
  };

  const handleToggleIntegration = async (intItem: OrgIntegration) => {
    try {
      const res = await orgAdminApi.updateIntegration(intItem.key, { isConnected: !intItem.isConnected }, tenantId);
      setIntegrationsList(integrationsList.map(i => i.key === intItem.key ? res.data : i));
      showToast(`${intItem.name} ${!intItem.isConnected ? 'connected' : 'disconnected'}.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to update integration');
    }
  };

  const handleRunDeduplication = async () => {
    try {
      const res = await orgAdminApi.runDeduplication(tenantId);
      showToast(`Deduplication complete: Scanned ${res.scannedRecords} records, ${res.queuedForHITL} queued for HITL review.`);
      loadDashboardData(true);
    } catch (err: any) {
      showToast(err.message || 'Deduplication failed');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await orgAdminApi.createSupportTicket({
        subject: ticketSubject,
        description: ticketDesc,
        priority: ticketPriority,
        category: ticketCategory,
      }, tenantId);
      if (supportData?.tickets) {
        setSupportData({
          ...supportData,
          tickets: [res.data, ...supportData.tickets],
          openCount: supportData.openCount + 1,
        });
      }
      setIsTicketModalOpen(false);
      setTicketSubject('');
      setTicketDesc('');
      showToast(`Support ticket #${res.data.id} submitted to Platform Admin.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to submit ticket');
    }
  };

  if (isLoading && !overview) {
    return (
      <div className="p-8 space-y-6 animate-pulse text-left">
        <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (!overview && !isLoading && errorMsg) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto space-y-4 my-12">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Unable to Load Organization Administration</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">{errorMsg}</p>
        <Button variant="primary" onClick={() => loadDashboardData()} icon={<RefreshCw className="w-4 h-4" />}>
          Retry Connection
        </Button>
      </div>
    );
  }

  const kpis = overview?.kpis || {
    totalUsers: usersList.length,
    activeUsers: usersList.filter(u => u.status === 'Active').length,
    maxSeats: profile?.maxUsers || 0,
    seatUtilizationPct: profile?.maxUsers ? Math.round((usersList.filter(u => u.status === 'Active').length / profile.maxUsers) * 100) : 0,
    departmentCount: departmentsList.length,
    totalDepartmentBudget: departmentsList.reduce((acc, d) => acc + Number(d.budget || 0), 0),
    pipelineValue: 0,
    activeDealsCount: 0,
    winRatePct: 0,
    activeWorkflowsCount: workflowsList.filter(w => w.isActive).length,
    activeIntegrationsCount: integrationsList.filter(i => i.isConnected).length,
    pendingHITLTasks: 0,
    complianceScorePct: 92,
    securityAlertsCount: 0,
  };

  const orgTabs: TabItem[] = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'profile', label: 'Org Profile', icon: Globe },
    { id: 'users', label: 'User Directory', icon: Users, badge: kpis.totalUsers },
    { id: 'departments', label: 'Departments', icon: Layers, badge: departmentsList.length },
    { id: 'roles', label: 'RBAC Permissions', icon: Shield },
    { id: 'crm_config', label: 'CRM & Pipeline Config', icon: Sliders },
    { id: 'sales_analytics', label: 'Sales Intelligence', icon: TrendingUp },
    { id: 'security', label: 'Security & Access', icon: Lock },
    { id: 'audit', label: 'Audit Logs', icon: FileText },
    { id: 'integrations_workflows', label: 'Automations & Connectors', icon: Workflow, badge: (workflowsList.length + integrationsList.length) },
  ];

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-fade-in text-xs font-semibold">
          <Sparkles className="w-4 h-4 text-brand-gold animate-spin" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Error Alert Banner if subsequent refresh fails */}
      {errorMsg && overview && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p className="text-xs font-semibold">{errorMsg}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => loadDashboardData(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0C1E36] to-brand-blue text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <Badge variant="gold" size="sm">Organization Administration</Badge>
            <span className="text-xs text-slate-300 font-mono bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
              Tenant ID: {tenantId}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
              isRealTimeConnected
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isRealTimeConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              {isRealTimeConnected ? 'Live SSE Synchronized' : 'Connecting to Live SSE...'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-white tracking-tight">
            {profile?.name || currentUser?.organizationName || 'Acme Global Enterprises'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Enterprise command center across 15 administrative responsibilities: internal users, departments, RBAC matrix, CRM pipelines, audit trails, and automated workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative z-10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => loadDashboardData()}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          >
            {isRefreshing ? 'Syncing...' : 'Refresh'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsProfileModalOpen(true)}
            icon={<Settings className="w-3.5 h-3.5" />}
          >
            Org Profile
          </Button>

          <Link to="/app/products">
            <Button
              variant="secondary"
              size="sm"
              className="!bg-slate-900 !text-white !border-slate-700 hover:!bg-slate-800 dark:!bg-white/15 dark:!text-white dark:!border-white/30 dark:hover:!bg-white/25 backdrop-blur-sm"
              icon={<Boxes className="w-3.5 h-3.5" />}
            >
              Product Catalog
            </Button>
          </Link>
        </div>

        {/* Ambient background glow */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Top Bento KPI Grid (100% Real Scoped Data) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Active Organization Users"
          value={kpis.totalUsers}
          change={`${kpis.activeUsers} Active / ${kpis.maxSeats} Max Seats`}
          changeType="positive"
          icon={<Users className="w-5 h-5 text-brand-blue" />}
          subtitle={`Seat Utilization: ${kpis.seatUtilizationPct}%`}
        />

        <KPICard
          title="Operational Departments"
          value={kpis.departmentCount}
          change={`$${(kpis.totalDepartmentBudget / 1000000).toFixed(2)}M Operating Budget`}
          changeType="positive"
          icon={<Layers className="w-5 h-5 text-purple-500" />}
          subtitle="Sales, Engineering, Support, Ops"
        />

        <KPICard
          title="Scoped Pipeline Value"
          value={`$${(kpis.pipelineValue / 1000).toFixed(0)}k`}
          change={`${kpis.activeDealsCount} Active Deals • ${kpis.winRatePct}% Win Rate`}
          changeType="positive"
          icon={<TrendingUp className="w-5 h-5 text-emerald-500" />}
          subtitle="Strict tenant isolation enforced"
        />

        <PremiumKPICard
          title="Security & Compliance"
          value={`${kpis.complianceScorePct}%`}
          subtitle="MFA Enforced • Immutable Logs"
          icon={<Shield className="w-5 h-5 text-brand-gold" />}
          badgeText="Enterprise Grade"
        />
      </div>

      {/* Enterprise Multi-Tab Navigation */}
      <DashboardTabBar
        className="overflow-x-auto scrollbar-none whitespace-nowrap"
        tabs={orgTabs}
        activeTab={activeTab}
        onChangeTab={(id) => setActiveTab(id as ActiveTab)}
      />

      {/* ========================================================================= */}
      {/* TAB 1: EXECUTIVE OVERVIEW */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Executive Analytics Trajectory Chart */}
          <LiveTrajectoryChart
            data={salesGrowth}
            period={analyticsPeriod}
            title="Sales & Revenue Growth Trajectory"
            subtitle="Real-time multi-period revenue velocity, active pipeline growth, and closed deal trajectory"
            isLoading={isAnalyticsLoading}
          />

          {/* Lead Funnel & 3D Pipeline Stage Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeadFunnelChart
              funnel={leadFunnel}
              title="Lead Conversion & Funnel Velocity"
              subtitle="End-to-end conversion progression from initial inbound contact to Closed Won"
            />
            <ThreeDPieChart
              data={(pipelineStages || []).map((st) => ({
                label: st.stage,
                value: st.value,
                sublabel: `${st.count} deals`,
              }))}
              title="3D Pipeline Stage Composition"
              subtitle="Distribution of opportunity capital across operational sales stages"
              unit="$"
              centerLabel="Active Pipeline"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 8 Cols: Configured Departments & Recent Audit Logs */}
            <div className="lg:col-span-8 space-y-6">
              {/* Departments Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-border-dark">
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      Configured Enterprise Departments & Heads
                    </h3>
                    <p className="text-xs text-slate-500">
                      Organizational cost centers, head counts, and appointed department heads
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => setIsDeptModalOpen(true)}
                  >
                    Add Dept
                  </Button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-border-dark/60 text-xs">
                  {departmentsList.map((dept) => (
                    <div key={dept.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                          {dept.name}
                          <span className="text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-surface-dark-subtle px-1.5 py-0.5 rounded">
                            {dept.code}
                          </span>
                        </div>
                        <div className="text-slate-500 text-[11px] mt-0.5">
                          Head of Department: <strong className="text-slate-700 dark:text-slate-300">{dept.headName}</strong> ({dept.headEmail || 'No email'}) • {dept.memberCount} Active Reps • Budget: ${(dept.budget || 0).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={dept.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm">
                          {dept.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scoped Audit Logs */}
              <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-border-dark">
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      Recent Organizational Audit Logs
                    </h3>
                    <p className="text-xs text-slate-500">
                      Immutable trail of administrative configuration events and state transitions
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('audit')}
                    className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline flex items-center gap-1"
                  >
                    Full Audit Trail <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  {auditLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{log.action}</span>
                          <span className="text-[10px] text-slate-400 font-mono">[{log.resource}]</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 text-[11px]">{log.details}</p>
                        <div className="text-[10px] text-slate-400">
                          Actor: <strong>{log.actorName}</strong> ({log.actorRole}) • {new Date(log.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                      <Badge variant={log.result === 'SUCCESS' ? 'success' : 'danger'} size="sm">
                        {log.result}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 4 Cols: Quick Controls & Tenant Security */}
            <div className="lg:col-span-4 space-y-6">
              {/* Tenant Security Health Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
                  <h4 className="text-sm font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                    <Shield className="w-4 h-4 text-brand-gold" /> Tenant Security Controls
                  </h4>
                  <Badge variant="success" size="sm">Active</Badge>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="text-slate-600 dark:text-slate-400">Tenant Data Isolation</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Strict (Org Scoped)</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="text-slate-600 dark:text-slate-400">MFA Policy Enforcement</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Mandatory</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="text-slate-600 dark:text-slate-400">Active User Sessions</span>
                    <span className="font-bold text-slate-900 dark:text-white">{kpis.activeUsers} Sessions</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <span className="text-slate-600 dark:text-slate-400">Pending HITL Tasks</span>
                    <span className="font-bold text-brand-gold">{kpis.pendingHITLTasks} Queued</span>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => setActiveTab('security')}
                >
                  Manage Security Policy &rarr;
                </Button>
              </div>

              {/* Quick Actions Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-3">
                <h4 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
                  Administrative Shortcuts
                </h4>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <button
                    onClick={() => setIsCreateUserModalOpen(true)}
                    className="p-3 text-left rounded-xl border border-slate-200 dark:border-border-dark hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-brand-blue" />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">Provision New User</div>
                        <div className="text-[11px] text-slate-500">Add sales rep or manager</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>

                  <button
                    onClick={() => setActiveTab('crm_config')}
                    className="p-3 text-left rounded-xl border border-slate-200 dark:border-border-dark hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <Sliders className="w-4 h-4 text-purple-500" />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">Configure Pipeline Stages</div>
                        <div className="text-[11px] text-slate-500">Tune SLAs and probabilities</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>

                  <button
                    onClick={handleRunDeduplication}
                    className="p-3 text-left rounded-xl border border-slate-200 dark:border-border-dark hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-brand-gold" />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">Run AI Lead Deduplication</div>
                        <div className="text-[11px] text-slate-500">Scan customer accounts & leads</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ORGANIZATION PROFILE */}
      {/* ========================================================================= */}
      {activeTab === 'profile' && profile && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Organization Profile & Settings
                </h3>
                <p className="text-xs text-slate-500">
                  Manage primary corporate identities, legal registration, domain restrictions, and seat entitlements.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Settings className="w-3.5 h-3.5" />}
                onClick={() => setIsProfileModalOpen(true)}
              >
                Edit Profile
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <span className="text-slate-400 uppercase tracking-wider font-semibold text-[10px]">Organization Legal Name</span>
                <div className="font-bold text-sm text-slate-900 dark:text-white">{profile.legalName}</div>
                <div className="text-slate-500">{profile.name}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <span className="text-slate-400 uppercase tracking-wider font-semibold text-[10px]">Corporate Domain</span>
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-brand-blue" /> {profile.domain}
                </div>
                <div className="text-emerald-600 dark:text-emerald-400 font-semibold">Verified Primary Domain</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <span className="text-slate-400 uppercase tracking-wider font-semibold text-[10px]">Subscription Tier & Plan</span>
                <div className="font-bold text-sm text-brand-gold flex items-center gap-1.5">
                  <Badge variant="gold" size="sm">{profile.tier}</Badge>
                </div>
                <div className="text-slate-500">{profile.plan}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <span className="text-slate-400 uppercase tracking-wider font-semibold text-[10px]">Entitled Seats</span>
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {profile.activeUsersCount} Used / {profile.maxUsers} Max
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1">
                  <div
                    className="bg-brand-blue h-full"
                    style={{ width: `${Math.min(100, Math.round((profile.activeUsersCount / profile.maxUsers) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <span className="text-slate-400 uppercase tracking-wider font-semibold text-[10px]">Operating Timezone & Currency</span>
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-500" /> {profile.timezone}
                </div>
                <div className="text-slate-500">Base Currency: {profile.currency}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <span className="text-slate-400 uppercase tracking-wider font-semibold text-[10px]">Corporate Office & Contact</span>
                <div className="font-bold text-slate-900 dark:text-white">{profile.phone}</div>
                <div className="text-slate-500">{profile.address}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: USER MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Organization User Directory
                </h3>
                <p className="text-xs text-slate-500">
                  Manage internal users, role assignments, department memberships, and account lock status.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ExportButtons
                  filename={`Users_Export_${tenantId || 'org'}`}
                  headers={['Name', 'Email', 'Role', 'Department', 'Region', 'Status']}
                  rows={usersList
                    .filter((u) => {
                      const matchesSearch =
                        !userSearch ||
                        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                        (u.department && u.department.toLowerCase().includes(userSearch.toLowerCase()));
                      const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
                      const matchesStatus = userStatusFilter === 'ALL' || u.status === userStatusFilter;
                      return matchesSearch && matchesRole && matchesStatus;
                    })
                    .map((u) => [
                      u.name,
                      u.email,
                      u.role,
                      u.department || 'Unassigned',
                      u.region || 'Global',
                      u.status,
                    ])}
                  title={`User Directory - ${profile?.legalName || tenantId || 'Organization'}`}
                  compact
                />
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => setIsCreateUserModalOpen(true)}
                >
                  Provision User
                </Button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search user by name, email, department..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="py-2 px-3 rounded-xl text-xs border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
              >
                <option value="ALL">All Roles</option>
                <option value="Organization Admin">Organization Admin</option>
                <option value="Sales Manager">Sales Manager</option>
                <option value="Sales Executive">Sales Executive</option>
                <option value="Business Development Executive">Business Development Executive</option>
                <option value="Customer Support Lead">Customer Support Lead</option>
                <option value="Compliance Officer">Compliance Officer</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="py-2 px-3 rounded-xl text-xs border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Locked">Locked</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">User & Email</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Region</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                  {usersList
                    .filter((u) => {
                      const matchesSearch =
                        !userSearch ||
                        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                        (u.department && u.department.toLowerCase().includes(userSearch.toLowerCase()));
                      const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
                      const matchesStatus = userStatusFilter === 'ALL' || u.status === userStatusFilter;
                      return matchesSearch && matchesRole && matchesStatus;
                    })
                    .map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/50 transition">
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">{user.name}</div>
                          <div className="text-slate-400 text-[11px] font-mono">{user.email}</div>
                        </td>
                        <td className="py-3 px-3">
                          <Badge variant="info" size="sm">{user.role}</Badge>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          {user.department || 'Unassigned'}
                        </td>
                        <td className="py-3 px-3 text-slate-500">
                          {user.region || 'Global'}
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant={user.status === 'Active' ? 'success' : user.status === 'Locked' ? 'danger' : 'neutral'}
                            size="sm"
                          >
                            {user.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {user.role !== 'Platform Admin' && user.id !== currentUser?.id && (
                            <Button
                              variant={user.status === 'Locked' ? 'primary' : 'secondary'}
                              size="sm"
                              className="text-[11px] py-1 px-2.5"
                              icon={user.status === 'Locked' ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              onClick={() => handleToggleLockUser(user)}
                            >
                              {user.status === 'Locked' ? 'Unlock' : 'Lock'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: DEPARTMENTS */}
      {/* ========================================================================= */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Departments & Business Units
                </h3>
                <p className="text-xs text-slate-500">
                  Organize sales, solution engineering, support, and compliance cohorts with head of department ownership.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsDeptModalOpen(true)}
              >
                Add Department
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {departmentsList.map((dept) => (
                <div
                  key={dept.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 flex flex-col justify-between h-full space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                        {dept.name}
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {dept.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{dept.description}</p>
                    </div>
                    <Badge variant={dept.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm">
                      {dept.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200 dark:border-border-dark">
                    <div>
                      <div className="text-slate-400 text-[10px] uppercase font-semibold">Department Head</div>
                      <div className="font-bold text-slate-900 dark:text-white">{dept.headName}</div>
                      <div className="text-slate-500 text-[11px]">{dept.headEmail}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px] uppercase font-semibold">Headcount & Budget</div>
                      <div className="font-bold text-slate-900 dark:text-white">{dept.memberCount} Members</div>
                      <div className="text-brand-blue dark:text-cyan-400 font-semibold">${(dept.budget || 0).toLocaleString()}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: ROLES & RBAC MATRIX */}
      {/* ========================================================================= */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Roles & Permissions Matrix (RBAC / ABAC)
                </h3>
                <p className="text-xs text-slate-500">
                  Enforce least-privilege access across CRM modules. Organization Admins cannot escalate to Platform Admin.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">Select Role:</span>
                <select
                  value={selectedRoleForMatrix}
                  onChange={(e) => setSelectedRoleForMatrix(e.target.value)}
                  className="py-1.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                >
                  <option value="Organization Admin">Organization Admin</option>
                  <option value="Sales Manager">Sales Manager</option>
                  <option value="Sales Executive">Sales Executive</option>
                  <option value="Customer Support Lead">Customer Support Lead</option>
                  <option value="Compliance Officer">Compliance Officer</option>
                </select>
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">CRM Module</th>
                    <th className="py-3 px-3 text-center">Create</th>
                    <th className="py-3 px-3 text-center">Read / View</th>
                    <th className="py-3 px-3 text-center">Update / Edit</th>
                    <th className="py-3 px-3 text-center">Delete</th>
                    <th className="py-3 px-3 text-center">Export Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                  {rolesMatrix[selectedRoleForMatrix] ? (
                    Object.keys(rolesMatrix[selectedRoleForMatrix]).map((moduleName) => {
                      const perms = rolesMatrix[selectedRoleForMatrix][moduleName];
                      return (
                        <tr key={moduleName} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/50 transition">
                          <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                            {moduleName}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {perms.create ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {perms.read ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {perms.update ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {perms.delete ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {perms.export ? <Check className="w-4 h-4 text-emerald-500 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-slate-400">Loading permission schema...</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: CRM CONFIGURATION */}
      {/* ========================================================================= */}
      {activeTab === 'crm_config' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                CRM Pipeline & AI Scoring Configuration
              </h3>
              <p className="text-xs text-slate-500">
                Define the sales deal lifecycle stages, win probabilities, document checklists, and explainable AI lead weights.
              </p>
            </div>

            {/* Pipeline Stages */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-brand-blue" /> Configured Pipeline Stages
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(crmConfig?.pipelineStages || overview?.pipelineBreakdown || []).map((stg: any, i: number) => (
                  <div
                    key={stg.id || i}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {i + 1}. {stg.name || stg.stage}
                      </span>
                      <Badge variant="info" size="sm">
                        {stg.winProbability !== undefined ? `${stg.winProbability}% Win` : `${stg.count} Deals`}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>SLA: {stg.slaDays !== undefined ? `${stg.slaDays} Days` : 'Standard'}</span>
                      <span>Requires Doc: {stg.requireDocument ? 'Yes' : 'No'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Lead Scoring Weights */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-border-dark">
              <h4 className="text-sm font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-gold" /> Autonomous Lead Scoring Factors
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <div className="text-slate-400 text-[10px] uppercase font-semibold">Budget Weight</div>
                  <div className="font-bold text-base text-slate-900 dark:text-white mt-0.5">30%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <div className="text-slate-400 text-[10px] uppercase font-semibold">Need Fit Weight</div>
                  <div className="font-bold text-base text-slate-900 dark:text-white mt-0.5">25%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <div className="text-slate-400 text-[10px] uppercase font-semibold">Timeline Urgency</div>
                  <div className="font-bold text-base text-slate-900 dark:text-white mt-0.5">20%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <div className="text-slate-400 text-[10px] uppercase font-semibold">Engagement Score</div>
                  <div className="font-bold text-base text-slate-900 dark:text-white mt-0.5">15%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                  <div className="text-slate-400 text-[10px] uppercase font-semibold">Authority Weight</div>
                  <div className="font-bold text-base text-slate-900 dark:text-white mt-0.5">10%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: SALES & REVENUE INTELLIGENCE */}
      {/* ========================================================================= */}
      {activeTab === 'sales_analytics' && (
        <div className="space-y-6">
          {/* Sales Growth Trajectory */}
          <LiveTrajectoryChart
            data={salesGrowth}
            period={analyticsPeriod}
            title="Sales & Revenue Growth Trajectory"
            subtitle="Closed sales velocity, won deals, and pipeline progression"
            isLoading={isAnalyticsLoading}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm">
              <span className="text-slate-400 text-[11px] uppercase font-semibold">Total Scoped Pipeline</span>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                ${(kpis.pipelineValue).toLocaleString()}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
                Across {kpis.activeDealsCount} Active Deals
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm">
              <span className="text-slate-400 text-[11px] uppercase font-semibold">Weighted Win Rate</span>
              <div className="text-2xl font-extrabold text-brand-blue dark:text-cyan-400 mt-1">
                {kpis.winRatePct}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Based on historical closed-won velocity
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm">
              <span className="text-slate-400 text-[11px] uppercase font-semibold">Pipeline Health Status</span>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                Optimal
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Live monitoring active
              </div>
            </div>
          </div>

          {/* 3D Visual Grid: Pipeline Donut & Lead Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ThreeDPieChart
              data={(pipelineStages || []).map((st) => ({
                label: st.stage,
                value: st.value,
                sublabel: `${st.count} deals`,
              }))}
              title="3D Pipeline Stage Composition"
              subtitle="Distribution of opportunity capital across operational sales stages"
              unit="$"
              centerLabel="Pipeline"
            />
            <LeadFunnelChart
              funnel={leadFunnel}
              title="Conversion Funnel Analysis"
              subtitle="Inbound inquiry qualification through to Closed Won deals"
            />
          </div>

          {/* 3D Bar Visuals: Product Revenue & Department Attainment */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ThreeDBarChart
              data={(analyticsProducts || []).map((p) => ({
                label: p.name,
                value: p.revenue,
                secondaryValue: p.pipeline,
                category: `${p.dealsCount} deals`,
              }))}
              title="Product Revenue Contribution"
              subtitle="Closed sales and pipeline value segmented by software tier"
              unit="$"
            />
            <ThreeDBarChart
              data={(analyticsDepartments || []).map((d) => ({
                label: d.name.replace('&', '+'),
                value: d.revenue,
                secondaryValue: d.budget,
                category: `${d.memberCount} reps`,
              }))}
              title="Department Target Attainment"
              subtitle="Closed sales by organizational division vs allocated budget"
              unit="$"
            />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: SECURITY & SESSIONS */}
      {/* ========================================================================= */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                Security Controls & Authentication Events
              </h3>
              <p className="text-xs text-slate-500">
                Manage organizational authentication constraints, multi-factor policies, and review failed login telemetry.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">MFA Enforcement</span>
                <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">Enforced (All Users)</div>
                <div className="text-[11px] text-slate-500">TOTP hardware or app authenticator</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">Password Expiration</span>
                <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">90 Days Cycle</div>
                <div className="text-[11px] text-slate-500">NIST 800-63B complexity standard</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle">
                <span className="text-slate-400 text-[10px] uppercase font-semibold">Idle Session Timeout</span>
                <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">60 Minutes</div>
                <div className="text-[11px] text-slate-500">Automatic logout on inactivity</div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-border-dark">
              <h4 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
                Recent Security Telemetry
              </h4>
              <div className="space-y-2">
                {(overview?.recentSecurityAlerts || []).map((sec) => (
                  <div
                    key={sec.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{sec.eventType}</span>
                        <Badge variant={sec.severity === 'LOW' ? 'neutral' : 'danger'} size="sm">
                          {sec.severity}
                        </Badge>
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">{sec.details}</div>
                    </div>
                    <span className="text-[10px] text-slate-400">{new Date(sec.createdAt).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 9: AUDIT LOGS */}
      {/* ========================================================================= */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Organizational Audit Trail
                </h3>
                <p className="text-xs text-slate-500">
                  Comprehensive, immutable record of all administrative modifications for {tenantId}.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative min-w-[240px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search audit actions, actors..."
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </div>
                <ExportButtons
                  filename={`Audit_Trail_${tenantId || 'org'}`}
                  headers={['Action', 'Resource', 'Details', 'Actor', 'Role', 'IP Address', 'Result', 'Timestamp']}
                  rows={auditLogs
                    .filter(
                      (l) =>
                        !auditSearch ||
                        l.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
                        l.actorName.toLowerCase().includes(auditSearch.toLowerCase()) ||
                        (l.details && l.details.toLowerCase().includes(auditSearch.toLowerCase()))
                    )
                    .map((l) => [
                      l.action,
                      l.resource,
                      l.details || '',
                      l.actorName,
                      l.actorRole,
                      l.ipAddress || '127.0.0.1',
                      l.result,
                      new Date(l.createdAt).toLocaleString(),
                    ])}
                  title={`Audit Trail - ${profile?.legalName || tenantId || 'Organization'}`}
                  compact
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-border-dark/60 text-xs">
              {auditLogs
                .filter(
                  (l) =>
                    !auditSearch ||
                    l.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
                    l.actorName.toLowerCase().includes(auditSearch.toLowerCase()) ||
                    (l.details && l.details.toLowerCase().includes(auditSearch.toLowerCase()))
                )
                .map((log) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{log.action}</span>
                        <span className="text-[10px] text-slate-400 font-mono">[{log.resource}]</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px]">{log.details}</p>
                      <div className="text-[10px] text-slate-400">
                        Actor: <strong>{log.actorName}</strong> ({log.actorRole}) • IP: {log.ipAddress || '127.0.0.1'} • {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <Badge variant={log.result === 'SUCCESS' ? 'success' : 'danger'} size="sm">
                      {log.result}
                    </Badge>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 10: INTEGRATIONS & AUTOMATIONS */}
      {/* ========================================================================= */}
      {activeTab === 'integrations_workflows' && (
        <div className="space-y-6">
          {/* Workflows Section */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Automated Workflows & SLA Rules
                </h3>
                <p className="text-xs text-slate-500">
                  Autonomous trigger-action rules for pipeline notifications, auto-assignments, and escalations.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsWfModalOpen(true)}
              >
                Create Workflow
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workflowsList.map((wf) => (
                <div
                  key={wf.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">{wf.name}</span>
                    <Button
                      variant={wf.isActive ? 'primary' : 'secondary'}
                      size="sm"
                      className="text-[11px] py-0.5 px-2"
                      onClick={() => handleToggleWorkflow(wf)}
                    >
                      {wf.isActive ? 'Active' : 'Paused'}
                    </Button>
                  </div>
                  <div className="space-y-1 text-slate-600 dark:text-slate-300 text-[11px]">
                    <div><strong>Trigger:</strong> {wf.trigger}</div>
                    <div><strong>Condition:</strong> {wf.condition}</div>
                    <div><strong>Action:</strong> {wf.action}</div>
                  </div>
                  <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200 dark:border-border-dark flex justify-between">
                    <span>Executions: {wf.executionCount}</span>
                    <span>Last Run: {wf.lastRunAt ? new Date(wf.lastRunAt).toLocaleTimeString() : 'Never'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Connectors Section */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                Enterprise Connectors & External Integrations
              </h3>
              <p className="text-xs text-slate-500">
                Connect external SMTP gateways, Slack communication channels, outbound ERP webhooks, and cloud vaults.
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-border-dark/60 text-xs">
              {integrationsList.map((item) => (
                <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                      {item.name}
                      <Badge variant="info" size="sm">{item.category}</Badge>
                    </div>
                    <p className="text-slate-500 text-[11px]">{item.description}</p>
                    {item.maskedSecret && (
                      <div className="text-[10px] text-slate-400 font-mono">Secret Key: {item.maskedSecret}</div>
                    )}
                  </div>
                  <Button
                    variant={item.isConnected ? 'primary' : 'secondary'}
                    size="sm"
                    className="text-[11px] py-1 px-3"
                    onClick={() => handleToggleIntegration(item)}
                  >
                    {item.isConnected ? 'Connected' : 'Connect'}
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Support Tickets Section */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  Platform Admin Support & Escalations
                </h3>
                <p className="text-xs text-slate-500">
                  Open configuration, license expansion, or architecture tickets directly with Platform Ops.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<LifeBuoy className="w-3.5 h-3.5" />}
                onClick={() => setIsTicketModalOpen(true)}
              >
                Submit Ticket
              </Button>
            </div>

            <div className="space-y-2.5 text-xs">
              {(supportData?.tickets || []).map((ticket: OrgSupportTicket) => (
                <div
                  key={ticket.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                      <span>{ticket.subject}</span>
                      <span className="text-[10px] font-mono text-slate-400">[{ticket.category}]</span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5">{ticket.description}</p>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Priority: <strong>{ticket.priority}</strong> • Created: {new Date(ticket.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge variant={ticket.status === 'RESOLVED' ? 'success' : 'neutral'} size="sm">
                    {ticket.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: EDIT ORGANIZATION PROFILE */}
      {/* ========================================================================= */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-border-dark p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Edit Organization Profile
              </h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Legal Registered Name</label>
                <input
                  type="text"
                  value={editLegalName}
                  onChange={(e) => setEditLegalName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Corporate Domain</label>
                  <input
                    type="text"
                    value={editDomain}
                    onChange={(e) => setEditDomain(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Base Currency</label>
                  <input
                    type="text"
                    value={editCurrency}
                    onChange={(e) => setEditCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Timezone</label>
                <input
                  type="text"
                  value={editTimezone}
                  onChange={(e) => setEditTimezone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Corporate Address</label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Admin Email</label>
                  <input
                    type="email"
                    value={editContactEmail}
                    onChange={(e) => setEditContactEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-border-dark">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsProfileModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" icon={<Save className="w-3.5 h-3.5" />}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: PROVISION USER */}
      {/* ========================================================================= */}
      {isCreateUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-border-dark p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Provision New User
              </h3>
              <button
                onClick={() => setIsCreateUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">First Name</label>
                  <input
                    type="text"
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Last Name</label>
                  <input
                    type="text"
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Work Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@acmeglobal.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Assigned Role</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  >
                    <option value="Sales Executive">Sales Executive</option>
                    <option value="Business Development Executive">Business Development Executive</option>
                    <option value="Team Lead">Team Lead</option>
                    <option value="Sales Manager">Sales Manager</option>
                    <option value="Department Head">Department Head</option>
                    <option value="Regional Manager">Regional Manager</option>
                    <option value="Customer Support Lead">Customer Support Lead</option>
                    <option value="Compliance Officer">Compliance Officer</option>
                    <option value="Organization Admin">Organization Admin</option>
                    <option value="Customer / Client">Customer / Client</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Department</label>
                  <select
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  >
                    {departmentsList.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Region</label>
                <select
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                >
                  <option value="North America">North America</option>
                  <option value="EMEA">EMEA</option>
                  <option value="APAC">APAC</option>
                  <option value="Global">Global</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-border-dark">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsCreateUserModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" icon={<Plus className="w-3.5 h-3.5" />}>
                  Provision User
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: CREATE DEPARTMENT */}
      {/* ========================================================================= */}
      {isDeptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-border-dark p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Add New Department
              </h3>
              <button
                onClick={() => setIsDeptModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDept} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Department Name</label>
                <input
                  type="text"
                  placeholder="e.g. Strategic Partnerships"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Cost Center Code</label>
                  <input
                    type="text"
                    placeholder="DEPT-PARTNER"
                    value={newDeptCode}
                    onChange={(e) => setNewDeptCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Annual Budget ($)</label>
                  <input
                    type="number"
                    value={newDeptBudget}
                    onChange={(e) => setNewDeptBudget(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Head of Department</label>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={newDeptHead}
                    onChange={(e) => setNewDeptHead(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Head Email</label>
                  <input
                    type="email"
                    placeholder="head@acmeglobal.com"
                    value={newDeptHeadEmail}
                    onChange={(e) => setNewDeptHeadEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Scope & Description</label>
                <textarea
                  rows={2}
                  placeholder="Primary objectives and focus areas..."
                  value={newDeptDesc}
                  onChange={(e) => setNewDeptDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-border-dark">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsDeptModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" icon={<Plus className="w-3.5 h-3.5" />}>
                  Create Department
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CREATE WORKFLOW */}
      {/* ========================================================================= */}
      {isWfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-border-dark p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Create Automation Workflow
              </h3>
              <button
                onClick={() => setIsWfModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkflow} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Workflow Name</label>
                <input
                  type="text"
                  placeholder="e.g. VIP Customer Deal Slack Alert"
                  value={newWfName}
                  onChange={(e) => setNewWfName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Trigger Event</label>
                <select
                  value={newWfTrigger}
                  onChange={(e) => setNewWfTrigger(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                >
                  <option value="On Lead AI Score Calculated">On Lead AI Score Calculated</option>
                  <option value="On Deal Stage Changed">On Deal Stage Changed</option>
                  <option value="On Deal Stagnation SLA Exceeded">On Deal Stagnation SLA Exceeded</option>
                  <option value="On Duplicate Lead Ingested">On Duplicate Lead Ingested</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Condition Rule</label>
                <input
                  type="text"
                  placeholder="Score >= 80 AND DealValue > $50,000"
                  value={newWfCondition}
                  onChange={(e) => setNewWfCondition(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Action to Execute</label>
                <input
                  type="text"
                  placeholder="Assign to Senior AE & Post to Slack #sales-wins"
                  value={newWfAction}
                  onChange={(e) => setNewWfAction(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-border-dark">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsWfModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" icon={<Plus className="w-3.5 h-3.5" />}>
                  Save Workflow
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: SUBMIT SUPPORT TICKET */}
      {/* ========================================================================= */}
      {isTicketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-border-dark p-6 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Submit Platform Support Ticket
              </h3>
              <button
                onClick={() => setIsTicketModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Increase Max Seat Allocation to 300"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Category</label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  >
                    <option value="Configuration">Configuration</option>
                    <option value="Billing">Billing & Seats</option>
                    <option value="User Access">User Access</option>
                    <option value="Integration">Integration</option>
                    <option value="Data Hygiene">Data Hygiene</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Priority</label>
                  <select
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 font-semibold mb-1">Details & Description</label>
                <textarea
                  rows={3}
                  placeholder="Detailed description of the administrative assistance required..."
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-border-dark">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsTicketModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" icon={<LifeBuoy className="w-3.5 h-3.5" />}>
                  Submit Ticket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
