import React, { lazy, Suspense } from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../utils/roleUtils';
import { ShieldAlert } from 'lucide-react';

const PlatformAdminDashboard = lazy(() => import('./PlatformAdminDashboard').then(m => ({ default: m.PlatformAdminDashboard })));
const OrgAdminDashboard = lazy(() => import('./OrgAdminDashboard').then(m => ({ default: m.OrgAdminDashboard })));
const DepartmentHeadDashboard = lazy(() => import('./DepartmentHeadDashboard').then(m => ({ default: m.DepartmentHeadDashboard })));
const RegionalManagerDashboard = lazy(() => import('./RegionalManagerDashboard').then(m => ({ default: m.RegionalManagerDashboard })));
const SalesManagerDashboard = lazy(() => import('./SalesManagerDashboard').then(m => ({ default: m.SalesManagerDashboard })));
const TeamLeadDashboard = lazy(() => import('./TeamLeadDashboard').then(m => ({ default: m.TeamLeadDashboard })));
const SalesExecutiveDashboard = lazy(() => import('./SalesExecutiveDashboard').then(m => ({ default: m.SalesExecutiveDashboard })));
const BDEDashboard = lazy(() => import('./BDEDashboard').then(m => ({ default: m.BDEDashboard })));
const CustomerPortal = lazy(() => import('./CustomerPortal').then(m => ({ default: m.CustomerPortal })));

export const DashboardDispatcher: React.FC = () => {
  const { currentUser } = useAuth();
  const normalizedRole = normalizeRole(currentUser?.role);

  return (
    <Suspense fallback={<div className="min-h-[50vh] flex items-center justify-center p-6 text-slate-400">Loading dashboard...</div>}>
      {(() => {
        switch (normalizedRole) {
          case 'Platform Admin':
            return <PlatformAdminDashboard />;

          case 'Organization Admin':
            return <OrgAdminDashboard />;

          case 'Department Head':
            return <DepartmentHeadDashboard />;

          case 'Regional Manager':
            return <RegionalManagerDashboard />;

          case 'Sales Manager':
            return <SalesManagerDashboard />;

          case 'Team Lead':
            return <TeamLeadDashboard />;

          case 'Sales Executive':
            return <SalesExecutiveDashboard />;

          case 'Business Development Executive':
            return <BDEDashboard />;

          case 'Customer':
            return <CustomerPortal />;

          default:
            return (
              <div className="min-h-[70vh] flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-slate-900/80 border border-red-500/30 rounded-2xl p-8 text-center backdrop-blur-xl shadow-2xl">
                  <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4 text-red-400">
                    <ShieldAlert className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Access Restricted</h2>
                  <p className="text-slate-400 text-sm mb-6">
                    Your assigned role <span className="font-semibold text-slate-200">({currentUser?.role || 'Unspecified'})</span> does not have a designated default dashboard workspace. Please contact your organization administrator.
                  </p>
                </div>
              </div>
            );
        }
      })()}
    </Suspense>
  );
};
