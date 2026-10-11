export type UserRole =
  | 'Platform Admin'
  | 'Organization Admin'
  | 'Department Head'
  | 'Regional Manager'
  | 'Sales Manager'
  | 'Team Lead'
  | 'Team Manager'
  | 'Sales Executive'
  | 'Sales Representative'
  | 'Business Development Executive'
  | 'BDE'
  | 'Customer / Client'
  | 'Customer Account'
  | 'Customer';

export interface User {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  email: string;
  role: UserRole;
  organizationId: string;
  organizationName: string;
  departmentId?: string;
  departmentName?: string;
  department?: string;
  regionId?: string;
  regionName?: string;
  region?: string;
  teamId?: string;
  teamName?: string;
  avatar?: string;
  status: 'ACTIVE' | 'INACTIVE';
  customerId?: string; // For Customer / Client role
}

export interface Organization {
  id: string;
  name: string;
  domain: string;
  tier: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL';
  maxUsers: number;
  activeUsersCount: number;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  region: string;
}
