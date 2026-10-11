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

export const DashboardDispatcher: React.FC = () => {
  const { currentUser } = useAuth();

  switch (currentUser?.role) {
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
    case 'Customer / Client':
      return <CustomerPortal />;
    default:
      return <SalesExecutiveDashboard />;
  }
};
