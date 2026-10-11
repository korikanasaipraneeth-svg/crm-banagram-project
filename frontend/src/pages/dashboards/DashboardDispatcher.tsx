import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { PlatformAdminDashboard } from './PlatformAdminDashboard';
import { OrgAdminDashboard } from './OrgAdminDashboard';
import { DepartmentHeadDashboard } from './DepartmentHeadDashboard';
import { RegionalManagerDashboard } from './RegionalManagerDashboard';
import { SalesManagerDashboard } from './SalesManagerDashboard';
import { TeamLeadDashboard } from './TeamLeadDashboard';
import { SalesExecutiveDashboard } from './SalesExecutiveDashboard';
import { BDEDashboard } from './BDEDashboard';
import { CustomerPortal } from './CustomerPortal';
import { ShieldAlert } from 'lucide-react';

export const DashboardDispatcher: React.FC = () => {
  const { currentUser } = useAuth();
  const role = currentUser?.role;

  switch (role as string) {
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
    case 'Team Manager':
      return <TeamLeadDashboard />;

    case 'Sales Executive':
    case 'Sales Representative':
      return <SalesExecutiveDashboard />;

    case 'Business Development Executive':
    case 'BDE':
      return <BDEDashboard />;

    case 'Customer':
    case 'Customer / Client':
    case 'Customer Account':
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
              Your assigned role <span className="font-semibold text-slate-200">({role || 'Unspecified'})</span> does not have a designated default dashboard workspace. Please contact your organization administrator.
            </p>
          </div>
        </div>
      );
  }
};
