import React, { useState } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { normalizeRole, isCustomerRole } from './utils/roleUtils';
import { TopNavbar } from './components/navigation/TopNavbar';
import { RoleSidebar } from './components/navigation/RoleSidebar';
import { CompactGlobalSearch } from './components/search/CompactGlobalSearch';
import { NLQueryModal } from './components/ai/NLQueryModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { ProfilePage } from './pages/auth/ProfilePage';
import { DashboardDispatcher } from './pages/dashboards/DashboardDispatcher';
const PlatformAdminDashboard = React.lazy(() => import('./pages/dashboards/PlatformAdminDashboard').then(m => ({ default: m.PlatformAdminDashboard })));
import { LeadsPage } from './pages/modules/LeadsPage';
import { CustomersPage } from './pages/modules/CustomersPage';
import { Customer360Page } from './pages/modules/Customer360Page';
import { PipelinePage } from './pages/modules/PipelinePage';
import { ProductsPage } from './pages/modules/ProductsPage';
import { QuotationsProposalsPage } from './pages/modules/QuotationsProposalsPage';
import { OrdersBillingPage } from './pages/modules/OrdersBillingPage';
import { CommunicationsPage } from './pages/modules/CommunicationsPage';
import { SupportPage } from './pages/modules/SupportPage';
import { DocumentsPage } from './pages/modules/DocumentsPage';
import { AICommandCenterPage } from './pages/modules/AICommandCenterPage';
import { AIAgentsPage } from './pages/modules/AIAgentsPage';
import { RAGKnowledgePage } from './pages/modules/RAGKnowledgePage';
import { WorkflowsPage } from './pages/modules/WorkflowsPage';
import { AuditLogsPage } from './pages/modules/AuditLogsPage';
import { PerformancePage } from './pages/modules/PerformancePage';

// Platform Admin 14 Responsibilities Pages
import { ApplicationFunctionalityPage } from './pages/platform/ApplicationFunctionalityPage';
import { ApplicationCreatorPage } from './pages/platform/ApplicationCreatorPage';
import { TicketsRaisedPage } from './pages/platform/TicketsRaisedPage';
import { PermissionsPage } from './pages/platform/PermissionsPage';
import { BackendConnectionPage } from './pages/platform/BackendConnectionPage';
import { AIConnectionPage } from './pages/platform/AIConnectionPage';
import { RealTimeMonitoringPage } from './pages/platform/RealTimeMonitoringPage';
import { ApplicationHealthPage } from './pages/platform/ApplicationHealthPage';
import { ReportsAnalyticsPage } from './pages/platform/ReportsAnalyticsPage';

// Organization Admin 14 Responsibilities Pages
const OrgAdminDashboard = React.lazy(() => import('./pages/dashboards/OrgAdminDashboard').then(m => ({ default: m.OrgAdminDashboard })));
import { OrgWorkforcePage } from './pages/orgadmin/OrgWorkforcePage';
import { OrgRolesPermissionsPage } from './pages/orgadmin/OrgRolesPermissionsPage';
import { OrgCustomerDashboardPage } from './pages/orgadmin/OrgCustomerDashboardPage';
import { OrgLeadsSalesPage } from './pages/orgadmin/OrgLeadsSalesPage';
import { OrgTasksWorkflowPage } from './pages/orgadmin/OrgTasksWorkflowPage';
import { OrgProductsPage } from './pages/orgadmin/OrgProductsPage';
import { OrgOrdersPurchasesPage } from './pages/orgadmin/OrgOrdersPurchasesPage';
import { OrgFinanceBillingPage } from './pages/orgadmin/OrgFinanceBillingPage';
import { OrgProfitCommissionPage } from './pages/orgadmin/OrgProfitCommissionPage';
import { OrgSupportTicketsPage } from './pages/orgadmin/OrgSupportTicketsPage';
import { OrgReportsAnalyticsPage } from './pages/orgadmin/OrgReportsAnalyticsPage';
import { OrgRealtimeActivityPage } from './pages/orgadmin/OrgRealtimeActivityPage';
import { OrgDocumentsPage } from './pages/orgadmin/OrgDocumentsPage';

// Department Manager 15 Responsibilities Pages
import { DepartmentDashboardPage } from './pages/department/DepartmentDashboardPage';
import { DeptEmployeesPage } from './pages/department/DeptEmployeesPage';
import { DeptHierarchyPage } from './pages/department/DeptHierarchyPage';
import { DeptAttendancePage } from './pages/department/DeptAttendancePage';
import { DeptAssignmentsPage } from './pages/department/DeptAssignmentsPage';
import { DeptTasksPage } from './pages/department/DeptTasksPage';
import { DeptLeadsSalesPage } from './pages/department/DeptLeadsSalesPage';
import { DeptCustomersPage } from './pages/department/DeptCustomersPage';
import { DeptOrdersProductsPage } from './pages/department/DeptOrdersProductsPage';
import { DeptPerformancePage } from './pages/department/DeptPerformancePage';
import { DeptSupportTicketsPage } from './pages/department/DeptSupportTicketsPage';
import { DeptReportsPage } from './pages/department/DeptReportsPage';
import { DeptFinancePage } from './pages/department/DeptFinancePage';
import { DeptDocumentsPage } from './pages/department/DeptDocumentsPage';
import { DeptAuditLogsPage } from './pages/department/DeptAuditLogsPage';

// Regional Manager 15 Modules Pages
import { RegionalDashboardPage } from './pages/regional/RegionalDashboardPage';
import { RegionalSalesCustomersPage } from './pages/regional/RegionalSalesCustomersPage';
import { RegionalCustomerIntelligencePage } from './pages/regional/RegionalCustomerIntelligencePage';
import { RegionalBranchesTerritoriesPage } from './pages/regional/RegionalBranchesTerritoriesPage';
import { RegionalTargetsPlanningPage } from './pages/regional/RegionalTargetsPlanningPage';
import { RegionalTeamsPerformancePage } from './pages/regional/RegionalTeamsPerformancePage';
import { RegionalWorkforcePage } from './pages/regional/RegionalWorkforcePage';
import { RegionalTicketsSupportPage } from './pages/regional/RegionalTicketsSupportPage';
import { RegionalApprovalsPage } from './pages/regional/RegionalApprovalsPage';
import { RegionalOperationsPage } from './pages/regional/RegionalOperationsPage';
import { RegionalReportsPage } from './pages/regional/RegionalReportsPage';
import { RegionalAIInsightsPage } from './pages/regional/RegionalAIInsightsPage';
import { RegionalNotificationsPage } from './pages/regional/RegionalNotificationsPage';
import { RegionalAuditPage } from './pages/regional/RegionalAuditPage';
import { RegionalAdministrationPage } from './pages/regional/RegionalAdministrationPage';

// Sales Manager 20 Modules Pages
import { SalesDashboardPage } from './pages/sales/SalesDashboardPage';
import { SalesLeadsPage } from './pages/sales/SalesLeadsPage';
import { SalesOpportunitiesPage } from './pages/sales/SalesOpportunitiesPage';
import { SalesDealsPage } from './pages/sales/SalesDealsPage';
import { SalesCustomersPage } from './pages/sales/SalesCustomersPage';
import { SalesTeamsPage } from './pages/sales/SalesTeamsPage';
import { SalesTargetsPage } from './pages/sales/SalesTargetsPage';
import { SalesPipelinePage } from './pages/sales/SalesPipelinePage';
import { SalesPerformancePage } from './pages/sales/SalesPerformancePage';
import { SalesApprovalsPage } from './pages/sales/SalesApprovalsPage';
import { SalesQuotationsPage } from './pages/sales/SalesQuotationsPage';
import { SalesFollowupsPage } from './pages/sales/SalesFollowupsPage';
import { SalesReportsPage } from './pages/sales/SalesReportsPage';
import { SalesForecastingPage } from './pages/sales/SalesForecastingPage';
import { SalesEscalationsPage } from './pages/sales/SalesEscalationsPage';
import { SalesNotificationsPage } from './pages/sales/SalesNotificationsPage';
import { SalesAIInsightsPage } from './pages/sales/SalesAIInsightsPage';
import { SalesPermissionsPage } from './pages/sales/SalesPermissionsPage';
import { SalesActivitiesPage } from './pages/sales/SalesActivitiesPage';
import { SalesAuditPage } from './pages/sales/SalesAuditPage';

// Team Lead / Team Manager 15 Modules Pages
import { TeamOverviewPage } from './pages/team/TeamOverviewPage';
import { TeamTasksPage } from './pages/team/TeamTasksPage';
import { TeamLeadsOppsPage } from './pages/team/TeamLeadsOppsPage';
import { TeamCustomersPage } from './pages/team/TeamCustomersPage';
import { TeamTicketsPage } from './pages/team/TeamTicketsPage';
import { TeamPerformancePage } from './pages/team/TeamPerformancePage';
import { TeamReportsPage } from './pages/team/TeamReportsPage';
import { TeamAIInsightsPage } from './pages/team/TeamAIInsightsPage';
import { TeamNotificationsPage } from './pages/team/TeamNotificationsPage';
import { TeamCalendarPage } from './pages/team/TeamCalendarPage';
import { TeamWorkAssignmentPage } from './pages/team/TeamWorkAssignmentPage';
import { TeamApprovalsPage } from './pages/team/TeamApprovalsPage';
import { TeamCommunicationPage } from './pages/team/TeamCommunicationPage';
import { TeamActivityAuditPage } from './pages/team/TeamActivityAuditPage';
import { TeamDocumentsPage } from './pages/team/TeamDocumentsPage';

// Sales Executive 20 Modules Pages
import { SalesExecutiveDashboard } from './pages/dashboards/SalesExecutiveDashboard';
import { ExecutiveCalendarPage } from './pages/executive/ExecutiveCalendarPage';
import { ExecutivePipelinePage } from './pages/executive/ExecutivePipelinePage';
import { ExecutiveContactsPage } from './pages/executive/ExecutiveContactsPage';
import { ExecutiveQuotationsPage } from './pages/executive/ExecutiveQuotationsPage';
import { ExecutiveActivitiesPage } from './pages/executive/ExecutiveActivitiesPage';
import { ExecutiveCommunicationPage } from './pages/executive/ExecutiveCommunicationPage';
import { ExecutiveDocumentsPage } from './pages/executive/ExecutiveDocumentsPage';
import { ExecutivePerformancePage } from './pages/executive/ExecutivePerformancePage';
import { ExecutiveHistoryPage } from './pages/executive/ExecutiveHistoryPage';
import { ExecutiveProfilePage } from './pages/executive/ExecutiveProfilePage';
import { ExecutivePermissionsPage } from './pages/executive/ExecutivePermissionsPage';
import { ExecutiveLeadsPage } from './pages/executive/ExecutiveLeadsPage';
import { ExecutiveDealsPage } from './pages/executive/ExecutiveDealsPage';
import { ExecutiveCustomersPage } from './pages/executive/ExecutiveCustomersPage';
import { ExecutiveTasksPage } from './pages/executive/ExecutiveTasksPage';
import { ExecutiveTicketsPage } from './pages/executive/ExecutiveTicketsPage';
import { ExecutiveReportsPage } from './pages/executive/ExecutiveReportsPage';
import { ExecutiveAIAssistantPage } from './pages/executive/ExecutiveAIAssistantPage';
import { ExecutiveNotificationsPage } from './pages/executive/ExecutiveNotificationsPage';

// Customer Account & Customer 360 Pages
import { CustomerAccountListPage } from './pages/customer/CustomerAccountListPage';
import { Customer360WorkspacePage } from './pages/customer/Customer360WorkspacePage';
import { AboutPage } from './pages/public/AboutPage';
import { CareersPage } from './pages/public/CareersPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { SupportDeskPage } from './pages/public/SupportDeskPage';


import { AccessRestricted } from './components/common/AccessRestricted';

/**
 * Route protection wrapper for authenticated CRM pages.
 * Redirects unauthenticated users to /login preserving intended destination.
 */
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#07111F]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-brand-blue border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Verifying Enterprise Session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return children;
};

/**
 * Role Route Guard: Enforces role permissions and customer isolation on protected routes.
 * Blocks unauthorized role direct navigation with HTTP 403 AccessRestricted view.
 */
const RequireRole: React.FC<{
  allowedRoles?: string[];
  disallowCustomer?: boolean;
  moduleName?: string;
  children: React.ReactElement;
}> = ({ allowedRoles, disallowCustomer = false, moduleName, children }) => {
  const { currentUser, isCustomer } = useAuth();
  const currentRole = currentUser?.role;
  const normalizedCurrent = normalizeRole(currentRole);

  const isCustomerAccount = isCustomer || isCustomerRole(currentRole);

  if (disallowCustomer && isCustomerAccount) {
    return <AccessRestricted moduleName={moduleName} requiredRoles={allowedRoles || ['Internal Staff']} />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    if (normalizedCurrent === 'Platform Admin') {
      return children;
    }

    const normalizedAllowed = allowedRoles.map(r => normalizeRole(r));
    if (!normalizedCurrent || !normalizedAllowed.includes(normalizedCurrent)) {
      return <AccessRestricted moduleName={moduleName} requiredRoles={allowedRoles} />;
    }
  }

  return children;
};

const RoleGuardLayout: React.FC<{
  allowedRoles?: string[];
  disallowCustomer?: boolean;
  moduleName?: string;
}> = ({ allowedRoles, disallowCustomer, moduleName }) => {
  return (
    <RequireRole allowedRoles={allowedRoles} disallowCustomer={disallowCustomer} moduleName={moduleName}>
      <Outlet />
    </RequireRole>
  );
};

/**
 * Public route wrapper for /login and /signup.
 * Redirects already-authenticated users to /app/dashboard.
 */
const PublicAuthRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#07111F]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-brand-blue border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return children;
};

const AppLayout: React.FC = () => {
  const [isNLQueryOpen, setIsNLQueryOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsNLQueryOpen((prev) => !prev);
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="flex h-screen bg-bg-light dark:bg-bg-dark text-slate-800 dark:text-slate-100 overflow-hidden font-sans relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 md:hidden" 
          onClick={() => setIsSidebarOpen(false)} 
        />
      )}

      {/* Dynamic Role-Based Sidebar */}
      <div 
        className={`fixed inset-y-0 left-0 z-40 md:relative transition-all duration-300 ease-in-out flex-shrink-0 overflow-hidden ${
          isSidebarOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full'
        }`}
      >
        <div className="w-64 h-full">
          <RoleSidebar />
        </div>
      </div>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar 
          onOpenNLQuery={() => setIsNLQueryOpen(true)} 
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 scroll-smooth w-full">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Compact CRM Unified Search Dropdown */}
      <CompactGlobalSearch isOpen={isNLQueryOpen} onClose={() => setIsNLQueryOpen(false)} />
    </div>
  );
};

const DynamicCustomerRedirect: React.FC = () => {
  const { accountId, tab } = useParams<{ accountId: string; tab?: string }>();
  const target = tab ? `/app/customers/${accountId}/${tab}` : `/app/customers/${accountId}`;
  return <Navigate to={target} replace />;
};

export const App: React.FC = () => {
  return (
    <Routes>
      {/* Public Landing & Marketing */}
      <Route path="/" element={<LandingPage />} />

      {/* Public Static Pages */}
      <Route path="/about" element={<AboutPage />} />
      <Route path="/careers" element={<CareersPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/support-desk" element={<SupportDeskPage />} />


      {/* Enterprise Authentication Routes */}
      <Route
        path="/login"
        element={
          <PublicAuthRoute>
            <LoginPage />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicAuthRoute>
            <SignupPage />
          </PublicAuthRoute>
        }
      />

      {/* Authenticated CRM Operating System (Protected) */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardDispatcher />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="unauthorized" element={<AccessRestricted />} />

        {/* Internal Core CRM Modules (Strict Role Guarded) */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Lead Management" />}>
          <Route path="leads" element={<LeadsPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative']} moduleName="Customer & Pipeline" />}>
          <Route path="customers" element={<CustomerAccountListPage />} />
          <Route path="customers/:accountId" element={<Customer360WorkspacePage />} />
          <Route path="customers/:accountId/:tab" element={<Customer360WorkspacePage />} />
          <Route path="customer-accounts" element={<CustomerAccountListPage />} />
          <Route path="customer-accounts/:accountId" element={<Customer360WorkspacePage />} />
          <Route path="customer-accounts/:accountId/:tab" element={<Customer360WorkspacePage />} />
          <Route path="customer-360" element={<Customer360WorkspacePage />} />
          <Route path="customer-360/:accountId" element={<Customer360WorkspacePage />} />
          <Route path="customer-360/:accountId/:tab" element={<Customer360WorkspacePage />} />
          <Route path="pipeline" element={<PipelinePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="support" element={<SupportPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="communications" element={<CommunicationsPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Sales Representative']} moduleName="Finance & Proposals" />}>
          <Route path="quotations" element={<QuotationsProposalsPage />} />
          <Route path="orders" element={<OrdersBillingPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative']} moduleName="Intelligence & Performance" />}>
          <Route path="ai-command-center" element={<AICommandCenterPage />} />
          <Route path="ai-agents" element={<AIAgentsPage />} />
          <Route path="rag-knowledge" element={<RAGKnowledgePage />} />
          <Route path="performance" element={<PerformancePage />} />
        </Route>

        {/* Workflows (Admin / Dept / Sales Mgr) */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager']} moduleName="Workflow Automation" />}>
          <Route path="workflows" element={<WorkflowsPage />} />
        </Route>

        {/* Audit Logs (Admin / Dept) */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head']} moduleName="Audit & Compliance" />}>
          <Route path="audit-logs" element={<AuditLogsPage />} />
        </Route>
        
        {/* Platform Admin 14 Responsibilities Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin']} moduleName="Platform Administration" />}>
          <Route path="organizations" element={<PlatformAdminDashboard initialTab="organizations" />} />
          <Route path="platform/application-functionality" element={<ApplicationFunctionalityPage />} />
          <Route path="platform/application-creator" element={<ApplicationCreatorPage />} />
          <Route path="platform/settings" element={<PlatformAdminDashboard initialTab="config" />} />
          <Route path="platform/organizations" element={<PlatformAdminDashboard initialTab="organizations" />} />
          <Route path="platform/tickets" element={<TicketsRaisedPage />} />
          <Route path="platform/permissions" element={<PermissionsPage />} />
          <Route path="platform/security" element={<PlatformAdminDashboard initialTab="security" />} />
          <Route path="platform/backend" element={<BackendConnectionPage />} />
          <Route path="platform/ai" element={<AIConnectionPage />} />
          <Route path="platform/realtime" element={<RealTimeMonitoringPage />} />
          <Route path="platform/health" element={<ApplicationHealthPage />} />
          <Route path="platform/audit" element={<PlatformAdminDashboard initialTab="audit" />} />
          <Route path="platform/reports" element={<ReportsAnalyticsPage />} />
          <Route path="platform-admin" element={<PlatformAdminDashboard />} />
          <Route path="platform-admin/*" element={<PlatformAdminDashboard />} />
        </Route>

        {/* Organization Admin 14 Responsibilities Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin']} moduleName="Organization Administration" />}>
          <Route path="org/dashboard" element={<OrgAdminDashboard />} />
          <Route path="org/workforce" element={<OrgWorkforcePage />} />
          <Route path="org/permissions" element={<OrgRolesPermissionsPage />} />
          <Route path="org/customers" element={<OrgCustomerDashboardPage />} />
          <Route path="org/leads-sales" element={<OrgLeadsSalesPage />} />
          <Route path="org/tasks-workflows" element={<OrgTasksWorkflowPage />} />
          <Route path="org/products" element={<OrgProductsPage />} />
          <Route path="org/orders" element={<OrgOrdersPurchasesPage />} />
          <Route path="org/finance" element={<OrgFinanceBillingPage />} />
          <Route path="org/profit-commission" element={<OrgProfitCommissionPage />} />
          <Route path="org/support" element={<OrgSupportTicketsPage />} />
          <Route path="org/reports" element={<OrgReportsAnalyticsPage />} />
          <Route path="org/realtime" element={<OrgRealtimeActivityPage />} />
          <Route path="org/documents" element={<OrgDocumentsPage />} />
        </Route>

        {/* Department Manager 15 Responsibilities Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head']} moduleName="Department Operations" />}>
          <Route path="department/dashboard" element={<DepartmentDashboardPage />} />
          <Route path="department/employees" element={<DeptEmployeesPage />} />
          <Route path="department/hierarchy" element={<DeptHierarchyPage />} />
          <Route path="department/attendance" element={<DeptAttendancePage />} />
          <Route path="department/assignments" element={<DeptAssignmentsPage />} />
          <Route path="department/tasks" element={<DeptTasksPage />} />
          <Route path="department/leads-sales" element={<DeptLeadsSalesPage />} />
          <Route path="department/customers" element={<DeptCustomersPage />} />
          <Route path="department/orders-products" element={<DeptOrdersProductsPage />} />
          <Route path="department/performance" element={<DeptPerformancePage />} />
          <Route path="department/support" element={<DeptSupportTicketsPage />} />
          <Route path="department/reports" element={<DeptReportsPage />} />
          <Route path="department/finance" element={<DeptFinancePage />} />
          <Route path="department/documents" element={<DeptDocumentsPage />} />
          <Route path="department/audit" element={<DeptAuditLogsPage />} />
        </Route>

        {/* Regional Manager 15 Modules Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager']} moduleName="Regional Operations" />}>
          <Route path="regional/dashboard" element={<RegionalDashboardPage />} />
          <Route path="regional/overview" element={<RegionalDashboardPage />} />
          <Route path="regional/sales-customers" element={<RegionalSalesCustomersPage />} />
          <Route path="regional/customer-intelligence" element={<RegionalCustomerIntelligencePage />} />
          <Route path="regional/branches-territories" element={<RegionalBranchesTerritoriesPage />} />
          <Route path="regional/targets-planning" element={<RegionalTargetsPlanningPage />} />
          <Route path="regional/teams-performance" element={<RegionalTeamsPerformancePage />} />
          <Route path="regional/workforce" element={<RegionalWorkforcePage />} />
          <Route path="regional/tickets-support" element={<RegionalTicketsSupportPage />} />
          <Route path="regional/approvals-escalations" element={<RegionalApprovalsPage />} />
          <Route path="regional/operations" element={<RegionalOperationsPage />} />
          <Route path="regional/reports" element={<RegionalReportsPage />} />
          <Route path="regional/ai-insights" element={<RegionalAIInsightsPage />} />
          <Route path="regional/notifications" element={<RegionalNotificationsPage />} />
          <Route path="regional/audit" element={<RegionalAuditPage />} />
          <Route path="regional/administration" element={<RegionalAdministrationPage />} />
        </Route>

        {/* Sales Manager 20 Modules Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager']} moduleName="Sales Management" />}>
          <Route path="sales" element={<SalesDashboardPage />} />
          <Route path="sales/overview" element={<SalesDashboardPage />} />
          <Route path="sales/dashboard" element={<SalesDashboardPage />} />
          <Route path="sales/leads" element={<SalesLeadsPage />} />
          <Route path="sales/opportunities" element={<SalesOpportunitiesPage />} />
          <Route path="sales/deals" element={<SalesDealsPage />} />
          <Route path="sales/customers" element={<SalesCustomersPage />} />
          <Route path="sales/teams" element={<SalesTeamsPage />} />
          <Route path="sales/targets" element={<SalesTargetsPage />} />
          <Route path="sales/pipeline" element={<SalesPipelinePage />} />
          <Route path="sales/performance" element={<SalesPerformancePage />} />
          <Route path="sales/approvals" element={<SalesApprovalsPage />} />
          <Route path="sales/quotations" element={<SalesQuotationsPage />} />
          <Route path="sales/followups" element={<SalesFollowupsPage />} />
          <Route path="sales/reports" element={<SalesReportsPage />} />
          <Route path="sales/forecasting" element={<SalesForecastingPage />} />
          <Route path="sales/escalations" element={<SalesEscalationsPage />} />
          <Route path="sales/notifications" element={<SalesNotificationsPage />} />
          <Route path="sales/ai-insights" element={<SalesAIInsightsPage />} />
          <Route path="sales/permissions" element={<SalesPermissionsPage />} />
          <Route path="sales/activities" element={<SalesActivitiesPage />} />
          <Route path="sales/audit" element={<SalesAuditPage />} />
        </Route>

        {/* Team Lead / Team Manager 15 Modules Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager']} moduleName="Team Operations" />}>
          <Route path="team" element={<TeamOverviewPage />} />
          <Route path="team/overview" element={<TeamOverviewPage />} />
          <Route path="team/tasks" element={<TeamTasksPage />} />
          <Route path="team/leads" element={<TeamLeadsOppsPage />} />
          <Route path="team/customers" element={<TeamCustomersPage />} />
          <Route path="team/tickets" element={<TeamTicketsPage />} />
          <Route path="team/performance" element={<TeamPerformancePage />} />
          <Route path="team/reports" element={<TeamReportsPage />} />
          <Route path="team/ai-insights" element={<TeamAIInsightsPage />} />
          <Route path="team/notifications" element={<TeamNotificationsPage />} />
          <Route path="team/calendar" element={<TeamCalendarPage />} />
          <Route path="team/work-assignment" element={<TeamWorkAssignmentPage />} />
          <Route path="team/approvals" element={<TeamApprovalsPage />} />
          <Route path="team/communication" element={<TeamCommunicationPage />} />
          <Route path="team/audit" element={<TeamActivityAuditPage />} />
          <Route path="team/documents" element={<TeamDocumentsPage />} />
        </Route>

        {/* Sales Executive 20 Modules Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Sales Execution Desk" />}>
          <Route path="executive" element={<SalesExecutiveDashboard />} />
          <Route path="executive/overview" element={<SalesExecutiveDashboard />} />
          <Route path="executive/calendar" element={<ExecutiveCalendarPage />} />
          <Route path="executive/pipeline" element={<ExecutivePipelinePage />} />
          <Route path="executive/contacts" element={<ExecutiveContactsPage />} />
          <Route path="executive/quotations" element={<ExecutiveQuotationsPage />} />
          <Route path="executive/activities" element={<ExecutiveActivitiesPage />} />
          <Route path="executive/communication" element={<ExecutiveCommunicationPage />} />
          <Route path="executive/documents" element={<ExecutiveDocumentsPage />} />
          <Route path="executive/performance" element={<ExecutivePerformancePage />} />
          <Route path="executive/history" element={<ExecutiveHistoryPage />} />
          <Route path="executive/profile" element={<ExecutiveProfilePage />} />
          <Route path="executive/permissions" element={<ExecutivePermissionsPage />} />
          <Route path="executive/leads" element={<ExecutiveLeadsPage />} />
          <Route path="executive/deals" element={<ExecutiveDealsPage />} />
          <Route path="executive/customers" element={<ExecutiveCustomersPage />} />
          <Route path="executive/tasks" element={<ExecutiveTasksPage />} />
          <Route path="executive/tickets" element={<ExecutiveTicketsPage />} />
          <Route path="executive/reports" element={<ExecutiveReportsPage />} />
          <Route path="executive/ai-assistant" element={<ExecutiveAIAssistantPage />} />
          <Route path="executive/notifications" element={<ExecutiveNotificationsPage />} />
        </Route>
      </Route>

      {/* Direct /org Routes for Organization Admin */}
      <Route
        path="/org"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin', 'Organization Admin']} moduleName="Organization Administration">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<OrgAdminDashboard />} />
        <Route path="dashboard" element={<OrgAdminDashboard />} />
        <Route path="workforce" element={<OrgWorkforcePage />} />
        <Route path="permissions" element={<OrgRolesPermissionsPage />} />
        <Route path="customers" element={<OrgCustomerDashboardPage />} />
        <Route path="leads-sales" element={<OrgLeadsSalesPage />} />
        <Route path="tasks-workflows" element={<OrgTasksWorkflowPage />} />
        <Route path="products" element={<OrgProductsPage />} />
        <Route path="orders" element={<OrgOrdersPurchasesPage />} />
        <Route path="finance" element={<OrgFinanceBillingPage />} />
        <Route path="profit-commission" element={<OrgProfitCommissionPage />} />
        <Route path="support" element={<OrgSupportTicketsPage />} />
        <Route path="reports" element={<OrgReportsAnalyticsPage />} />
        <Route path="realtime" element={<OrgRealtimeActivityPage />} />
        <Route path="documents" element={<OrgDocumentsPage />} />
        <Route path="*" element={<OrgAdminDashboard />} />
      </Route>

      {/* Direct /platform-admin Routes */}
      <Route
        path="/platform-admin"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin']} moduleName="Platform Administration">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<PlatformAdminDashboard />} />
        <Route path="dashboard" element={<PlatformAdminDashboard />} />
        <Route path="application-functionality" element={<ApplicationFunctionalityPage />} />
        <Route path="application-creator" element={<ApplicationCreatorPage />} />
        <Route path="settings" element={<PlatformAdminDashboard initialTab="config" />} />
        <Route path="organizations" element={<PlatformAdminDashboard initialTab="organizations" />} />
        <Route path="tickets" element={<TicketsRaisedPage />} />
        <Route path="permissions" element={<PermissionsPage />} />
        <Route path="security" element={<PlatformAdminDashboard initialTab="security" />} />
        <Route path="backend" element={<BackendConnectionPage />} />
        <Route path="ai" element={<AIConnectionPage />} />
        <Route path="realtime" element={<RealTimeMonitoringPage />} />
        <Route path="health" element={<ApplicationHealthPage />} />
        <Route path="reports" element={<ReportsAnalyticsPage />} />
        <Route path="users" element={<PlatformAdminDashboard initialTab="users" />} />
        <Route path="monitoring" element={<PlatformAdminDashboard initialTab="monitoring" />} />
        <Route path="configuration" element={<PlatformAdminDashboard initialTab="config" />} />
        <Route path="audit" element={<PlatformAdminDashboard initialTab="audit" />} />
        <Route path="*" element={<PlatformAdminDashboard />} />
      </Route>

      {/* Direct /department Routes for Department Manager */}
      <Route
        path="/department"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head']} moduleName="Department Operations">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<DepartmentDashboardPage />} />
        <Route path="dashboard" element={<DepartmentDashboardPage />} />
        <Route path="employees" element={<DeptEmployeesPage />} />
        <Route path="hierarchy" element={<DeptHierarchyPage />} />
        <Route path="attendance" element={<DeptAttendancePage />} />
        <Route path="assignments" element={<DeptAssignmentsPage />} />
        <Route path="tasks" element={<DeptTasksPage />} />
        <Route path="leads-sales" element={<DeptLeadsSalesPage />} />
        <Route path="customers" element={<DeptCustomersPage />} />
        <Route path="orders-products" element={<DeptOrdersProductsPage />} />
        <Route path="performance" element={<DeptPerformancePage />} />
        <Route path="support" element={<DeptSupportTicketsPage />} />
        <Route path="reports" element={<DeptReportsPage />} />
        <Route path="finance" element={<DeptFinancePage />} />
        <Route path="documents" element={<DeptDocumentsPage />} />
        <Route path="audit" element={<DeptAuditLogsPage />} />
        <Route path="*" element={<DepartmentDashboardPage />} />
      </Route>

      {/* Direct /regional Routes for Regional Manager */}
      <Route
        path="/regional"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager']} moduleName="Regional Operations">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<RegionalDashboardPage />} />
        <Route path="dashboard" element={<RegionalDashboardPage />} />
        <Route path="overview" element={<RegionalDashboardPage />} />
        <Route path="sales-customers" element={<RegionalSalesCustomersPage />} />
        <Route path="customer-intelligence" element={<RegionalCustomerIntelligencePage />} />
        <Route path="branches-territories" element={<RegionalBranchesTerritoriesPage />} />
        <Route path="targets-planning" element={<RegionalTargetsPlanningPage />} />
        <Route path="teams-performance" element={<RegionalTeamsPerformancePage />} />
        <Route path="workforce" element={<RegionalWorkforcePage />} />
        <Route path="tickets-support" element={<RegionalTicketsSupportPage />} />
        <Route path="approvals-escalations" element={<RegionalApprovalsPage />} />
        <Route path="operations" element={<RegionalOperationsPage />} />
        <Route path="reports" element={<RegionalReportsPage />} />
        <Route path="ai-insights" element={<RegionalAIInsightsPage />} />
        <Route path="notifications" element={<RegionalNotificationsPage />} />
        <Route path="audit" element={<RegionalAuditPage />} />
        <Route path="administration" element={<RegionalAdministrationPage />} />
        <Route path="*" element={<RegionalDashboardPage />} />
      </Route>

      {/* Direct /sales Routes for Sales Manager */}
      <Route
        path="/sales"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager']} moduleName="Sales Management">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<SalesDashboardPage />} />
        <Route path="dashboard" element={<SalesDashboardPage />} />
        <Route path="overview" element={<SalesDashboardPage />} />
        <Route path="leads" element={<SalesLeadsPage />} />
        <Route path="opportunities" element={<SalesOpportunitiesPage />} />
        <Route path="deals" element={<SalesDealsPage />} />
        <Route path="customers" element={<SalesCustomersPage />} />
        <Route path="teams" element={<SalesTeamsPage />} />
        <Route path="targets" element={<SalesTargetsPage />} />
        <Route path="pipeline" element={<SalesPipelinePage />} />
        <Route path="performance" element={<SalesPerformancePage />} />
        <Route path="approvals" element={<SalesApprovalsPage />} />
        <Route path="quotations" element={<SalesQuotationsPage />} />
        <Route path="followups" element={<SalesFollowupsPage />} />
        <Route path="reports" element={<SalesReportsPage />} />
        <Route path="forecasting" element={<SalesForecastingPage />} />
        <Route path="escalations" element={<SalesEscalationsPage />} />
        <Route path="notifications" element={<SalesNotificationsPage />} />
        <Route path="ai-insights" element={<SalesAIInsightsPage />} />
        <Route path="permissions" element={<SalesPermissionsPage />} />
        <Route path="activities" element={<SalesActivitiesPage />} />
        <Route path="audit" element={<SalesAuditPage />} />
        <Route path="*" element={<SalesDashboardPage />} />
      </Route>

      {/* Direct /team Routes for Team Lead */}
      <Route
        path="/team"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager']} moduleName="Team Operations">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<TeamOverviewPage />} />
        <Route path="overview" element={<TeamOverviewPage />} />
        <Route path="tasks" element={<TeamTasksPage />} />
        <Route path="leads" element={<TeamLeadsOppsPage />} />
        <Route path="customers" element={<TeamCustomersPage />} />
        <Route path="tickets" element={<TeamTicketsPage />} />
        <Route path="performance" element={<TeamPerformancePage />} />
        <Route path="reports" element={<TeamReportsPage />} />
        <Route path="ai-insights" element={<TeamAIInsightsPage />} />
        <Route path="notifications" element={<TeamNotificationsPage />} />
        <Route path="calendar" element={<TeamCalendarPage />} />
        <Route path="work-assignment" element={<TeamWorkAssignmentPage />} />
        <Route path="approvals" element={<TeamApprovalsPage />} />
        <Route path="communication" element={<TeamCommunicationPage />} />
        <Route path="audit" element={<TeamActivityAuditPage />} />
        <Route path="documents" element={<TeamDocumentsPage />} />
        <Route path="*" element={<TeamOverviewPage />} />
      </Route>

      {/* Direct /customer-accounts and /customer-360 Routes */}
      <Route
        path="/customer-accounts"
        element={
          <ProtectedRoute>
            <RequireRole disallowCustomer moduleName="Customer Accounts Workspace">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerAccountListPage />} />
        <Route path=":accountId" element={<Customer360WorkspacePage />} />
        <Route path=":accountId/:tab" element={<Customer360WorkspacePage />} />
      </Route>

      <Route
        path="/customer-360"
        element={
          <ProtectedRoute>
            <RequireRole disallowCustomer moduleName="Customer 360 Workspace">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<Customer360WorkspacePage />} />
        <Route path=":accountId" element={<Customer360WorkspacePage />} />
        <Route path=":accountId/:tab" element={<Customer360WorkspacePage />} />
      </Route>

      {/* Direct /executive Routes for Sales Executive */}
      <Route
        path="/executive"
        element={
          <ProtectedRoute>
            <RequireRole allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Sales Execution Desk">
              <AppLayout />
            </RequireRole>
          </ProtectedRoute>
        }
      >
        <Route index element={<SalesExecutiveDashboard />} />
        <Route path="overview" element={<SalesExecutiveDashboard />} />
        <Route path="calendar" element={<ExecutiveCalendarPage />} />
        <Route path="pipeline" element={<ExecutivePipelinePage />} />
        <Route path="contacts" element={<ExecutiveContactsPage />} />
        <Route path="quotations" element={<ExecutiveQuotationsPage />} />
        <Route path="activities" element={<ExecutiveActivitiesPage />} />
        <Route path="communication" element={<ExecutiveCommunicationPage />} />
        <Route path="documents" element={<ExecutiveDocumentsPage />} />
        <Route path="performance" element={<ExecutivePerformancePage />} />
        <Route path="history" element={<ExecutiveHistoryPage />} />
        <Route path="profile" element={<ExecutiveProfilePage />} />
        <Route path="permissions" element={<ExecutivePermissionsPage />} />
        <Route path="leads" element={<ExecutiveLeadsPage />} />
        <Route path="deals" element={<ExecutiveDealsPage />} />
        <Route path="customers" element={<ExecutiveCustomersPage />} />
        <Route path="tasks" element={<ExecutiveTasksPage />} />
        <Route path="tickets" element={<ExecutiveTicketsPage />} />
        <Route path="reports" element={<ExecutiveReportsPage />} />
        <Route path="ai-assistant" element={<ExecutiveAIAssistantPage />} />
        <Route path="notifications" element={<ExecutiveNotificationsPage />} />
        <Route path="*" element={<SalesExecutiveDashboard />} />
      </Route>

      {/* Top-Level Direct CRM Module Shortcuts & Redirections */}
      <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/profile" element={<Navigate to="/app/profile" replace />} />
      <Route path="/leads" element={<Navigate to="/app/leads" replace />} />
      <Route path="/customers" element={<Navigate to="/app/customers" replace />} />
      <Route path="/customers/:accountId" element={<DynamicCustomerRedirect />} />
      <Route path="/customers/:accountId/:tab" element={<DynamicCustomerRedirect />} />
      <Route path="/pipeline" element={<Navigate to="/app/pipeline" replace />} />
      <Route path="/products" element={<Navigate to="/app/products" replace />} />
      <Route path="/orders" element={<Navigate to="/app/orders" replace />} />
      <Route path="/quotations" element={<Navigate to="/app/quotations" replace />} />
      <Route path="/support" element={<Navigate to="/app/support" replace />} />
      <Route path="/documents" element={<Navigate to="/app/documents" replace />} />
      <Route path="/communications" element={<Navigate to="/app/communications" replace />} />
      <Route path="/performance" element={<Navigate to="/app/performance" replace />} />
      <Route path="/workflows" element={<Navigate to="/app/workflows" replace />} />
      <Route path="/audit-logs" element={<Navigate to="/app/audit-logs" replace />} />
      <Route path="/ai-command-center" element={<Navigate to="/app/ai-command-center" replace />} />
      <Route path="/ai-agents" element={<Navigate to="/app/ai-agents" replace />} />
      <Route path="/rag-knowledge" element={<Navigate to="/app/rag-knowledge" replace />} />
      <Route path="/portal" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/client-portal" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/customer-portal" element={<Navigate to="/app/dashboard" replace />} />

      {/* Role Navigation Aliases & Backward Compatibility */}
      <Route path="/super-admin" element={<Navigate to="/platform-admin" replace />} />
      <Route path="/super-admin/*" element={<Navigate to="/platform-admin" replace />} />
      <Route path="/agency-admin" element={<Navigate to="/org" replace />} />
      <Route path="/agency-admin/*" element={<Navigate to="/org" replace />} />
      <Route path="/agent" element={<Navigate to="/executive" replace />} />
      <Route path="/agent/*" element={<Navigate to="/executive" replace />} />
      <Route path="/team-lead" element={<Navigate to="/team" replace />} />
      <Route path="/team-lead/*" element={<Navigate to="/team" replace />} />
      <Route path="/sales-manager" element={<Navigate to="/sales" replace />} />
      <Route path="/sales-manager/*" element={<Navigate to="/sales" replace />} />
      <Route path="/dept" element={<Navigate to="/department" replace />} />
      <Route path="/dept/*" element={<Navigate to="/department" replace />} />
      <Route path="/department-head" element={<Navigate to="/department" replace />} />
      <Route path="/department-head/*" element={<Navigate to="/department" replace />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
