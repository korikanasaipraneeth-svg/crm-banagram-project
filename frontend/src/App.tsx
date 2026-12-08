import React, { useState } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { normalizeRole, isCustomerRole } from './utils/roleUtils';
import { ErrorBoundary } from './components/common/ErrorBoundary';

/**
 * Resilient React.lazy wrapper that retries transient dynamic import failures
 * (e.g. Vite HMR ?t= cache invalidation or stale chunk hash after deploy).
 */
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      const mod = await factory();
      try { sessionStorage.removeItem('arsp_chunk_reload'); } catch {}
      return mod;
    } catch (err: any) {
      const msg = String(err?.message || '');
      const isChunkError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('Loading chunk');
      if (isChunkError) {
        try {
          await new Promise((r) => setTimeout(r, 250));
          return await factory();
        } catch (retryErr) {
          try {
            if (!sessionStorage.getItem('arsp_chunk_reload')) {
              sessionStorage.setItem('arsp_chunk_reload', '1');
              window.location.reload();
              return new Promise(() => {});
            }
          } catch {}
          throw retryErr;
        }
      }
      throw err;
    }
  });
}

// Lazy-loaded AppLayout shell components (only needed on authenticated /app/* routes)
const TopNavbar = lazyWithRetry(() => import('./components/navigation/TopNavbar').then(m => ({ default: m.TopNavbar })));
const WorkspaceAppMenuBar = lazyWithRetry(() => import('./components/navigation/WorkspaceAppMenuBar').then(m => ({ default: m.WorkspaceAppMenuBar })));
const SmartAppDock = lazyWithRetry(() => import('./components/navigation/SmartAppDock').then(m => ({ default: m.SmartAppDock })));
const RoleSidebar = lazyWithRetry(() => import('./components/navigation/RoleSidebar').then(m => ({ default: m.RoleSidebar })));
const CompactGlobalSearch = lazyWithRetry(() => import('./components/search/CompactGlobalSearch').then(m => ({ default: m.CompactGlobalSearch })));

// Pages
const LandingPage = lazyWithRetry(() => import('./pages/LandingPage').then(m => ({ default: m.LandingPage })));
const LoginPage = lazyWithRetry(() => import('./pages/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const SignupPage = lazyWithRetry(() => import('./pages/auth/SignupPage').then(m => ({ default: m.SignupPage })));
const ProfilePage = lazyWithRetry(() => import('./pages/auth/ProfilePage').then(m => ({ default: m.ProfilePage })));
const DashboardDispatcher = lazyWithRetry(() => import('./pages/dashboards/DashboardDispatcher').then(m => ({ default: m.DashboardDispatcher })));
const PlatformAdminDashboard = lazyWithRetry(() => import('./pages/dashboards/PlatformAdminDashboard').then(m => ({ default: m.PlatformAdminDashboard })));
const LeadsPage = lazyWithRetry(() => import('./pages/modules/LeadsPage').then(m => ({ default: m.LeadsPage })));
const CustomersPage = lazyWithRetry(() => import('./pages/modules/CustomersPage').then(m => ({ default: m.CustomersPage })));
const PipelinePage = lazyWithRetry(() => import('./pages/modules/PipelinePage').then(m => ({ default: m.PipelinePage })));
const ProductsPage = lazyWithRetry(() => import('./pages/modules/ProductsPage').then(m => ({ default: m.ProductsPage })));
const QuotationsProposalsPage = lazyWithRetry(() => import('./pages/modules/QuotationsProposalsPage').then(m => ({ default: m.QuotationsProposalsPage })));
const OrdersBillingPage = lazyWithRetry(() => import('./pages/modules/OrdersBillingPage').then(m => ({ default: m.OrdersBillingPage })));
const CommunicationsPage = lazyWithRetry(() => import('./pages/modules/CommunicationsPage').then(m => ({ default: m.CommunicationsPage })));
const SupportPage = lazyWithRetry(() => import('./pages/modules/SupportPage').then(m => ({ default: m.SupportPage })));
const DocumentsPage = lazyWithRetry(() => import('./pages/modules/DocumentsPage').then(m => ({ default: m.DocumentsPage })));
const AICommandCenterPage = lazyWithRetry(() => import('./pages/modules/AICommandCenterPage').then(m => ({ default: m.AICommandCenterPage })));
const AIAgentsPage = lazyWithRetry(() => import('./pages/modules/AIAgentsPage').then(m => ({ default: m.AIAgentsPage })));
const RAGKnowledgePage = lazyWithRetry(() => import('./pages/modules/RAGKnowledgePage').then(m => ({ default: m.RAGKnowledgePage })));
const WorkflowsPage = lazyWithRetry(() => import('./pages/modules/WorkflowsPage').then(m => ({ default: m.WorkflowsPage })));
const AuditLogsPage = lazyWithRetry(() => import('./pages/modules/AuditLogsPage').then(m => ({ default: m.AuditLogsPage })));
const PerformancePage = lazyWithRetry(() => import('./pages/modules/PerformancePage').then(m => ({ default: m.PerformancePage })));
const AppsLauncherPage = lazyWithRetry(() => import('./pages/modules/AppsLauncherPage').then(m => ({ default: m.AppsLauncherPage })));
const ProjectsPage = lazyWithRetry(() => import('./pages/modules/ProjectsPage').then(m => ({ default: m.ProjectsPage })));
const CalendarPage = lazyWithRetry(() => import('./pages/modules/CalendarPage').then(m => ({ default: m.CalendarPage })));
const EmployeesPage = lazyWithRetry(() => import('./pages/modules/EmployeesPage').then(m => ({ default: m.EmployeesPage })));
const InventoryPage = lazyWithRetry(() => import('./pages/modules/InventoryPage').then(m => ({ default: m.InventoryPage })));
const PurchasePage = lazyWithRetry(() => import('./pages/modules/PurchasePage').then(m => ({ default: m.PurchasePage })));
const TimesheetsPage = lazyWithRetry(() => import('./pages/modules/TimesheetsPage').then(m => ({ default: m.TimesheetsPage })));
const TimeOffPage = lazyWithRetry(() => import('./pages/modules/TimeOffPage').then(m => ({ default: m.TimeOffPage })));
const TodoPage = lazyWithRetry(() => import('./pages/modules/TodoPage').then(m => ({ default: m.TodoPage })));
const WhatsAppPage = lazyWithRetry(() => import('./pages/modules/WhatsAppPage').then(m => ({ default: m.WhatsAppPage })));
const EmailMarketingPage = lazyWithRetry(() => import('./pages/modules/EmailMarketingPage').then(m => ({ default: m.EmailMarketingPage })));
const SubscriptionsPage = lazyWithRetry(() => import('./pages/modules/SubscriptionsPage').then(m => ({ default: m.SubscriptionsPage })));
const EcommercePage = lazyWithRetry(() => import('./pages/modules/EcommercePage').then(m => ({ default: m.EcommercePage })));
const DocSignsPage = lazyWithRetry(() => import('./pages/modules/DocSignsPage').then(m => ({ default: m.DocSignsPage })));
const AnalyticsPage = lazyWithRetry(() => import('./pages/modules/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const PlanningPage = lazyWithRetry(() => import('./pages/modules/PlanningPage').then(m => ({ default: m.PlanningPage })));

// Platform Admin 14 Responsibilities Pages
const ApplicationFunctionalityPage = React.lazy(() => import('./pages/platform/ApplicationFunctionalityPage').then(m => ({ default: m.ApplicationFunctionalityPage })));
const ApplicationCreatorPage = React.lazy(() => import('./pages/platform/ApplicationCreatorPage').then(m => ({ default: m.ApplicationCreatorPage })));
const TicketsRaisedPage = React.lazy(() => import('./pages/platform/TicketsRaisedPage').then(m => ({ default: m.TicketsRaisedPage })));
const PermissionsPage = React.lazy(() => import('./pages/platform/PermissionsPage').then(m => ({ default: m.PermissionsPage })));
const BackendConnectionPage = React.lazy(() => import('./pages/platform/BackendConnectionPage').then(m => ({ default: m.BackendConnectionPage })));
const AIConnectionPage = React.lazy(() => import('./pages/platform/AIConnectionPage').then(m => ({ default: m.AIConnectionPage })));
const RealTimeMonitoringPage = React.lazy(() => import('./pages/platform/RealTimeMonitoringPage').then(m => ({ default: m.RealTimeMonitoringPage })));
const ApplicationHealthPage = React.lazy(() => import('./pages/platform/ApplicationHealthPage').then(m => ({ default: m.ApplicationHealthPage })));
const ReportsAnalyticsPage = React.lazy(() => import('./pages/platform/ReportsAnalyticsPage').then(m => ({ default: m.ReportsAnalyticsPage })));

// Organization Admin 14 Responsibilities Pages
const OrgAdminDashboard = React.lazy(() => import('./pages/dashboards/OrgAdminDashboard').then(m => ({ default: m.OrgAdminDashboard })));
const OrgWorkforcePage = React.lazy(() => import('./pages/orgadmin/OrgWorkforcePage').then(m => ({ default: m.OrgWorkforcePage })));
const OrgRolesPermissionsPage = React.lazy(() => import('./pages/orgadmin/OrgRolesPermissionsPage').then(m => ({ default: m.OrgRolesPermissionsPage })));
const OrgCustomerDashboardPage = React.lazy(() => import('./pages/orgadmin/OrgCustomerDashboardPage').then(m => ({ default: m.OrgCustomerDashboardPage })));
const OrgLeadsSalesPage = React.lazy(() => import('./pages/orgadmin/OrgLeadsSalesPage').then(m => ({ default: m.OrgLeadsSalesPage })));
const OrgTasksWorkflowPage = React.lazy(() => import('./pages/orgadmin/OrgTasksWorkflowPage').then(m => ({ default: m.OrgTasksWorkflowPage })));
const OrgProductsPage = React.lazy(() => import('./pages/orgadmin/OrgProductsPage').then(m => ({ default: m.OrgProductsPage })));
const OrgOrdersPurchasesPage = React.lazy(() => import('./pages/orgadmin/OrgOrdersPurchasesPage').then(m => ({ default: m.OrgOrdersPurchasesPage })));
const OrgFinanceBillingPage = React.lazy(() => import('./pages/orgadmin/OrgFinanceBillingPage').then(m => ({ default: m.OrgFinanceBillingPage })));
const OrgProfitCommissionPage = React.lazy(() => import('./pages/orgadmin/OrgProfitCommissionPage').then(m => ({ default: m.OrgProfitCommissionPage })));
const OrgSupportTicketsPage = React.lazy(() => import('./pages/orgadmin/OrgSupportTicketsPage').then(m => ({ default: m.OrgSupportTicketsPage })));
const OrgReportsAnalyticsPage = React.lazy(() => import('./pages/orgadmin/OrgReportsAnalyticsPage').then(m => ({ default: m.OrgReportsAnalyticsPage })));
const OrgRealtimeActivityPage = React.lazy(() => import('./pages/orgadmin/OrgRealtimeActivityPage').then(m => ({ default: m.OrgRealtimeActivityPage })));
const OrgDocumentsPage = React.lazy(() => import('./pages/orgadmin/OrgDocumentsPage').then(m => ({ default: m.OrgDocumentsPage })));

// Department Manager 15 Responsibilities Pages
const DepartmentDashboardPage = React.lazy(() => import('./pages/department/DepartmentDashboardPage').then(m => ({ default: m.DepartmentDashboardPage })));
const DeptEmployeesPage = React.lazy(() => import('./pages/department/DeptEmployeesPage').then(m => ({ default: m.DeptEmployeesPage })));
const DeptHierarchyPage = React.lazy(() => import('./pages/department/DeptHierarchyPage').then(m => ({ default: m.DeptHierarchyPage })));
const CrmConfigurationPage = React.lazy(() => import('./pages/platform/CrmConfigurationPage').then(m => ({ default: m.CrmConfigurationPage })));
const DeptAttendancePage = React.lazy(() => import('./pages/department/DeptAttendancePage').then(m => ({ default: m.DeptAttendancePage })));
const DeptAssignmentsPage = React.lazy(() => import('./pages/department/DeptAssignmentsPage').then(m => ({ default: m.DeptAssignmentsPage })));
const DeptTasksPage = React.lazy(() => import('./pages/department/DeptTasksPage').then(m => ({ default: m.DeptTasksPage })));
const DeptLeadsSalesPage = React.lazy(() => import('./pages/department/DeptLeadsSalesPage').then(m => ({ default: m.DeptLeadsSalesPage })));
const DeptCustomersPage = React.lazy(() => import('./pages/department/DeptCustomersPage').then(m => ({ default: m.DeptCustomersPage })));
const DeptOrdersProductsPage = React.lazy(() => import('./pages/department/DeptOrdersProductsPage').then(m => ({ default: m.DeptOrdersProductsPage })));
const DeptPerformancePage = React.lazy(() => import('./pages/department/DeptPerformancePage').then(m => ({ default: m.DeptPerformancePage })));
const DeptSupportTicketsPage = React.lazy(() => import('./pages/department/DeptSupportTicketsPage').then(m => ({ default: m.DeptSupportTicketsPage })));
const DeptReportsPage = React.lazy(() => import('./pages/department/DeptReportsPage').then(m => ({ default: m.DeptReportsPage })));
const DeptFinancePage = React.lazy(() => import('./pages/department/DeptFinancePage').then(m => ({ default: m.DeptFinancePage })));
const DeptDocumentsPage = React.lazy(() => import('./pages/department/DeptDocumentsPage').then(m => ({ default: m.DeptDocumentsPage })));
const DeptAuditLogsPage = React.lazy(() => import('./pages/department/DeptAuditLogsPage').then(m => ({ default: m.DeptAuditLogsPage })));

// Regional Manager 15 Modules Pages
const RegionalDashboardPage = React.lazy(() => import('./pages/regional/RegionalDashboardPage').then(m => ({ default: m.RegionalDashboardPage })));
const RegionalSalesCustomersPage = React.lazy(() => import('./pages/regional/RegionalSalesCustomersPage').then(m => ({ default: m.RegionalSalesCustomersPage })));
const RegionalCustomerIntelligencePage = React.lazy(() => import('./pages/regional/RegionalCustomerIntelligencePage').then(m => ({ default: m.RegionalCustomerIntelligencePage })));
const RegionalBranchesTerritoriesPage = React.lazy(() => import('./pages/regional/RegionalBranchesTerritoriesPage').then(m => ({ default: m.RegionalBranchesTerritoriesPage })));
const RegionalTargetsPlanningPage = React.lazy(() => import('./pages/regional/RegionalTargetsPlanningPage').then(m => ({ default: m.RegionalTargetsPlanningPage })));
const RegionalTeamsPerformancePage = React.lazy(() => import('./pages/regional/RegionalTeamsPerformancePage').then(m => ({ default: m.RegionalTeamsPerformancePage })));
const RegionalWorkforcePage = React.lazy(() => import('./pages/regional/RegionalWorkforcePage').then(m => ({ default: m.RegionalWorkforcePage })));
const RegionalTicketsSupportPage = React.lazy(() => import('./pages/regional/RegionalTicketsSupportPage').then(m => ({ default: m.RegionalTicketsSupportPage })));
const RegionalApprovalsPage = React.lazy(() => import('./pages/regional/RegionalApprovalsPage').then(m => ({ default: m.RegionalApprovalsPage })));
const RegionalOperationsPage = React.lazy(() => import('./pages/regional/RegionalOperationsPage').then(m => ({ default: m.RegionalOperationsPage })));
const RegionalReportsPage = React.lazy(() => import('./pages/regional/RegionalReportsPage').then(m => ({ default: m.RegionalReportsPage })));
const RegionalAIInsightsPage = React.lazy(() => import('./pages/regional/RegionalAIInsightsPage').then(m => ({ default: m.RegionalAIInsightsPage })));
const RegionalNotificationsPage = React.lazy(() => import('./pages/regional/RegionalNotificationsPage').then(m => ({ default: m.RegionalNotificationsPage })));
const RegionalAuditPage = React.lazy(() => import('./pages/regional/RegionalAuditPage').then(m => ({ default: m.RegionalAuditPage })));
const RegionalAdministrationPage = React.lazy(() => import('./pages/regional/RegionalAdministrationPage').then(m => ({ default: m.RegionalAdministrationPage })));

// Sales Manager 20 Modules Pages
const SalesDashboardPage = React.lazy(() => import('./pages/sales/SalesDashboardPage').then(m => ({ default: m.SalesDashboardPage })));
const SalesLeadsPage = React.lazy(() => import('./pages/sales/SalesLeadsPage').then(m => ({ default: m.SalesLeadsPage })));
const SalesOpportunitiesPage = React.lazy(() => import('./pages/sales/SalesOpportunitiesPage').then(m => ({ default: m.SalesOpportunitiesPage })));
const SalesDealsPage = React.lazy(() => import('./pages/sales/SalesDealsPage').then(m => ({ default: m.SalesDealsPage })));
const SalesCustomersPage = React.lazy(() => import('./pages/sales/SalesCustomersPage').then(m => ({ default: m.SalesCustomersPage })));
const SalesTeamsPage = React.lazy(() => import('./pages/sales/SalesTeamsPage').then(m => ({ default: m.SalesTeamsPage })));
const SalesTargetsPage = React.lazy(() => import('./pages/sales/SalesTargetsPage').then(m => ({ default: m.SalesTargetsPage })));
const SalesPipelinePage = React.lazy(() => import('./pages/sales/SalesPipelinePage').then(m => ({ default: m.SalesPipelinePage })));
const SalesPerformancePage = React.lazy(() => import('./pages/sales/SalesPerformancePage').then(m => ({ default: m.SalesPerformancePage })));
const SalesApprovalsPage = React.lazy(() => import('./pages/sales/SalesApprovalsPage').then(m => ({ default: m.SalesApprovalsPage })));
const SalesQuotationsPage = React.lazy(() => import('./pages/sales/SalesQuotationsPage').then(m => ({ default: m.SalesQuotationsPage })));
const SalesFollowupsPage = React.lazy(() => import('./pages/sales/SalesFollowupsPage').then(m => ({ default: m.SalesFollowupsPage })));
const SalesReportsPage = React.lazy(() => import('./pages/sales/SalesReportsPage').then(m => ({ default: m.SalesReportsPage })));
const SalesForecastingPage = React.lazy(() => import('./pages/sales/SalesForecastingPage').then(m => ({ default: m.SalesForecastingPage })));
const SalesEscalationsPage = React.lazy(() => import('./pages/sales/SalesEscalationsPage').then(m => ({ default: m.SalesEscalationsPage })));
const SalesNotificationsPage = React.lazy(() => import('./pages/sales/SalesNotificationsPage').then(m => ({ default: m.SalesNotificationsPage })));
const SalesAIInsightsPage = React.lazy(() => import('./pages/sales/SalesAIInsightsPage').then(m => ({ default: m.SalesAIInsightsPage })));
const SalesPermissionsPage = React.lazy(() => import('./pages/sales/SalesPermissionsPage').then(m => ({ default: m.SalesPermissionsPage })));
const SalesActivitiesPage = React.lazy(() => import('./pages/sales/SalesActivitiesPage').then(m => ({ default: m.SalesActivitiesPage })));
const SalesAuditPage = React.lazy(() => import('./pages/sales/SalesAuditPage').then(m => ({ default: m.SalesAuditPage })));

// Team Lead / Team Manager 15 Modules Pages
const TeamOverviewPage = React.lazy(() => import('./pages/team/TeamOverviewPage').then(m => ({ default: m.TeamOverviewPage })));
const TeamTasksPage = React.lazy(() => import('./pages/team/TeamTasksPage').then(m => ({ default: m.TeamTasksPage })));
const TeamLeadsOppsPage = React.lazy(() => import('./pages/team/TeamLeadsOppsPage').then(m => ({ default: m.TeamLeadsOppsPage })));
const TeamCustomersPage = React.lazy(() => import('./pages/team/TeamCustomersPage').then(m => ({ default: m.TeamCustomersPage })));
const TeamTicketsPage = React.lazy(() => import('./pages/team/TeamTicketsPage').then(m => ({ default: m.TeamTicketsPage })));
const TeamPerformancePage = React.lazy(() => import('./pages/team/TeamPerformancePage').then(m => ({ default: m.TeamPerformancePage })));
const TeamReportsPage = React.lazy(() => import('./pages/team/TeamReportsPage').then(m => ({ default: m.TeamReportsPage })));
const TeamAIInsightsPage = React.lazy(() => import('./pages/team/TeamAIInsightsPage').then(m => ({ default: m.TeamAIInsightsPage })));
const TeamNotificationsPage = React.lazy(() => import('./pages/team/TeamNotificationsPage').then(m => ({ default: m.TeamNotificationsPage })));
const TeamCalendarPage = React.lazy(() => import('./pages/team/TeamCalendarPage').then(m => ({ default: m.TeamCalendarPage })));
const TeamWorkAssignmentPage = React.lazy(() => import('./pages/team/TeamWorkAssignmentPage').then(m => ({ default: m.TeamWorkAssignmentPage })));
const TeamApprovalsPage = React.lazy(() => import('./pages/team/TeamApprovalsPage').then(m => ({ default: m.TeamApprovalsPage })));
const TeamCommunicationPage = React.lazy(() => import('./pages/team/TeamCommunicationPage').then(m => ({ default: m.TeamCommunicationPage })));
const TeamActivityAuditPage = React.lazy(() => import('./pages/team/TeamActivityAuditPage').then(m => ({ default: m.TeamActivityAuditPage })));
const TeamDocumentsPage = React.lazy(() => import('./pages/team/TeamDocumentsPage').then(m => ({ default: m.TeamDocumentsPage })));

// Sales Executive 20 Modules Pages
const SalesExecutiveDashboard = React.lazy(() => import('./pages/dashboards/SalesExecutiveDashboard').then(m => ({ default: m.SalesExecutiveDashboard })));
const ExecutiveCalendarPage = React.lazy(() => import('./pages/executive/ExecutiveCalendarPage').then(m => ({ default: m.ExecutiveCalendarPage })));
const ExecutivePipelinePage = React.lazy(() => import('./pages/executive/ExecutivePipelinePage').then(m => ({ default: m.ExecutivePipelinePage })));
const ExecutiveContactsPage = React.lazy(() => import('./pages/executive/ExecutiveContactsPage').then(m => ({ default: m.ExecutiveContactsPage })));
const ExecutiveQuotationsPage = React.lazy(() => import('./pages/executive/ExecutiveQuotationsPage').then(m => ({ default: m.ExecutiveQuotationsPage })));
const ExecutiveActivitiesPage = React.lazy(() => import('./pages/executive/ExecutiveActivitiesPage').then(m => ({ default: m.ExecutiveActivitiesPage })));
const ExecutiveCommunicationPage = React.lazy(() => import('./pages/executive/ExecutiveCommunicationPage').then(m => ({ default: m.ExecutiveCommunicationPage })));
const ExecutiveDocumentsPage = React.lazy(() => import('./pages/executive/ExecutiveDocumentsPage').then(m => ({ default: m.ExecutiveDocumentsPage })));
const ExecutivePerformancePage = React.lazy(() => import('./pages/executive/ExecutivePerformancePage').then(m => ({ default: m.ExecutivePerformancePage })));
const ExecutiveHistoryPage = React.lazy(() => import('./pages/executive/ExecutiveHistoryPage').then(m => ({ default: m.ExecutiveHistoryPage })));
const ExecutiveProfilePage = React.lazy(() => import('./pages/executive/ExecutiveProfilePage').then(m => ({ default: m.ExecutiveProfilePage })));
const ExecutivePermissionsPage = React.lazy(() => import('./pages/executive/ExecutivePermissionsPage').then(m => ({ default: m.ExecutivePermissionsPage })));
const ExecutiveLeadsPage = React.lazy(() => import('./pages/executive/ExecutiveLeadsPage').then(m => ({ default: m.ExecutiveLeadsPage })));
const ExecutiveDealsPage = React.lazy(() => import('./pages/executive/ExecutiveDealsPage').then(m => ({ default: m.ExecutiveDealsPage })));
const ExecutiveCustomersPage = React.lazy(() => import('./pages/executive/ExecutiveCustomersPage').then(m => ({ default: m.ExecutiveCustomersPage })));
const ExecutiveTasksPage = React.lazy(() => import('./pages/executive/ExecutiveTasksPage').then(m => ({ default: m.ExecutiveTasksPage })));
const ExecutiveTicketsPage = React.lazy(() => import('./pages/executive/ExecutiveTicketsPage').then(m => ({ default: m.ExecutiveTicketsPage })));
const ExecutiveReportsPage = React.lazy(() => import('./pages/executive/ExecutiveReportsPage').then(m => ({ default: m.ExecutiveReportsPage })));
const ExecutiveAIAssistantPage = React.lazy(() => import('./pages/executive/ExecutiveAIAssistantPage').then(m => ({ default: m.ExecutiveAIAssistantPage })));
const ExecutiveNotificationsPage = React.lazy(() => import('./pages/executive/ExecutiveNotificationsPage').then(m => ({ default: m.ExecutiveNotificationsPage })));

// Customer Account & Customer 360 Pages
const CustomerAccountListPage = React.lazy(() => import('./pages/customer/CustomerAccountListPage').then(m => ({ default: m.CustomerAccountListPage })));
const Customer360WorkspacePage = React.lazy(() => import('./pages/customer/Customer360WorkspacePage').then(m => ({ default: m.Customer360WorkspacePage })));
const AboutPage = React.lazy(() => import('./pages/public/AboutPage').then(m => ({ default: m.AboutPage })));
const CareersPage = React.lazy(() => import('./pages/public/CareersPage').then(m => ({ default: m.CareersPage })));
const PrivacyPage = React.lazy(() => import('./pages/public/PrivacyPage').then(m => ({ default: m.PrivacyPage })));
const SupportDeskPage = React.lazy(() => import('./pages/public/SupportDeskPage').then(m => ({ default: m.SupportDeskPage })));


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
  const { isAuthenticated, isLoading, currentUser } = useAuth();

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
    return <Navigate to={isCustomerRole(currentUser?.role) ? '/app/dashboard' : '/app/apps'} replace />;
  }

  return children;
};

const AppLayout: React.FC = () => {
  const location = useLocation();
  const isAppHome = location.pathname === '/app/apps';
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
      {isSidebarOpen && !isAppHome && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Dynamic Role-Based Sidebar (hidden on App Home) */}
      {!isAppHome && (
        <div
          className={`fixed inset-y-0 left-0 z-40 md:relative transition-all duration-300 ease-in-out flex-shrink-0 overflow-hidden ${
            isSidebarOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full'
          }`}
        >
          <div className="w-64 h-full">
            <RoleSidebar />
          </div>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar
          onOpenNLQuery={() => setIsNLQueryOpen(true)}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />
        {!isAppHome && <WorkspaceAppMenuBar />}
        <main className={`flex-1 overflow-y-auto scroll-smooth w-full ${isAppHome ? 'p-0' : 'p-3.5 sm:p-5 lg:p-6 pb-20'}`}>
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
        {!isAppHome && (
          <React.Suspense fallback={null}>
            <SmartAppDock />
          </React.Suspense>
        )}
      </div>

      {/* Global Compact CRM Unified Search Dropdown — loaded on demand */}
      {isNLQueryOpen && (
        <React.Suspense fallback={null}>
          <CompactGlobalSearch isOpen={isNLQueryOpen} onClose={() => setIsNLQueryOpen(false)} />
        </React.Suspense>
      )}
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
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#07111F]">
          <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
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
        <Route index element={<Navigate to="/app/apps" replace />} />
        <Route path="apps" element={<AppsLauncherPage />} />
        <Route path="dashboard" element={<DashboardDispatcher />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="unauthorized" element={<AccessRestricted />} />

        {/* Internal Core CRM Modules (Strict Role Guarded) */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Lead Management" />}>
          <Route path="leads" element={<LeadsPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Customer & Pipeline" />}>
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
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="purchase" element={<PurchasePage />} />
          <Route path="timesheets" element={<TimesheetsPage />} />
          <Route path="time-off" element={<TimeOffPage />} />
          <Route path="todo" element={<TodoPage />} />
          <Route path="whatsapp" element={<WhatsAppPage />} />
          <Route path="email-marketing" element={<EmailMarketingPage />} />
          <Route path="subscriptions" element={<SubscriptionsPage />} />
          <Route path="ecommerce" element={<EcommercePage />} />
          <Route path="doc-signs" element={<DocSignsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="planning" element={<PlanningPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="communications" element={<CommunicationsPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead']} moduleName="Employee Directory" />}>
          <Route path="employees" element={<EmployeesPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Finance & Proposals" />}>
          <Route path="quotations" element={<QuotationsProposalsPage />} />
          <Route path="orders" element={<OrdersBillingPage />} />
        </Route>

        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead', 'Team Manager', 'Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE']} moduleName="Intelligence & Performance" />}>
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
          <Route path="platform/crm-configuration" element={<CrmConfigurationPage />} />
          <Route path="platform-admin" element={<PlatformAdminDashboard />} />
          <Route path="platform-admin/*" element={<PlatformAdminDashboard />} />
        </Route>

        {/* Organization Admin 14 Responsibilities Routes */}
        <Route element={<RoleGuardLayout allowedRoles={['Platform Admin', 'Organization Admin']} moduleName="Organization Administration" />}>
          <Route path="org/dashboard" element={<OrgAdminDashboard />} />
          <Route path="org/workforce" element={<OrgWorkforcePage />} />
          <Route path="org/permissions" element={<OrgRolesPermissionsPage />} />
          <Route path="org/crm-configuration" element={<CrmConfigurationPage />} />
          <Route path="crm-configuration" element={<CrmConfigurationPage />} />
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
    </React.Suspense>
  );
};

export default App;
