import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types/auth';
import { crmStorage } from '../services/crmStorage';
import { authApi } from '../services/authApi';
import { realtimeClient } from '../services/realtimeClient';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string, legacyRole?: UserRole) => Promise<{ success: boolean; error?: string }>;
  googleLogin: (
    email: string,
    name?: string,
    idToken?: string
  ) => Promise<{ success: boolean; accountExists?: boolean; email?: string; provider?: string; error?: string }>;
  microsoftLogin: (
    email: string,
    name?: string,
    idToken?: string
  ) => Promise<{ success: boolean; accountExists?: boolean; email?: string; provider?: string; error?: string }>;
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    companyName?: string;
    domainName?: string;
    establishmentDate?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (data: { firstName?: string; lastName?: string; profilePicture?: string }) => Promise<{ success: boolean; error?: string }>;
  switchRole: (role: UserRole) => void;
  tenantId: string;
  isPlatformAdmin: boolean;
  isOrgAdmin: boolean;
  isDepartmentHead: boolean;
  isRegionalManager: boolean;
  isSalesManager: boolean;
  isTeamLead: boolean;
  isSalesExecutive: boolean;
  isBDE: boolean;
  isCustomer: boolean;
  allDemoUsers: User[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const allDemoUsers = crmStorage.getUsers();

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const stored = authApi.getStoredUser();
    if (stored) {
      const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === stored.email.toLowerCase());
      return {
        id: stored.id,
        name: stored.name || (matchDemo ? matchDemo.name : 'Enterprise User'),
        email: stored.email,
        role: (stored.role as UserRole) || matchDemo?.role || 'Sales Executive',
        organizationId: stored.organizationId || matchDemo?.organizationId || 'tenant-acme',
        organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
        departmentId: matchDemo?.departmentId,
        departmentName: stored.department || matchDemo?.departmentName || 'Commercial Sales',
        department: stored.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
        regionId: matchDemo?.regionId,
        regionName: stored.region || matchDemo?.regionName || 'North America',
        teamId: matchDemo?.teamId,
        teamName: matchDemo?.teamName,
        avatar: matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        status: 'ACTIVE',
        customerId: matchDemo?.customerId,
      };
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    // Only show loading if a token exists that needs validation
    return !!authApi.getToken();
  });

  // Verify token on mount with /api/v1/auth/me
  useEffect(() => {
    let isMounted = true;
    const verifySession = async () => {
      const token = authApi.getToken();
      if (!token) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const verified = await authApi.getMe();
        if (!isMounted) return;

        if (verified) {
          const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === verified.email.toLowerCase());
          setCurrentUser({
            id: verified.id,
            name: verified.name || (matchDemo ? matchDemo.name : 'Enterprise User'),
            email: verified.email,
            role: (verified.role as UserRole) || matchDemo?.role || 'Sales Executive',
            organizationId: verified.organizationId || matchDemo?.organizationId || 'tenant-acme',
            organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
            departmentId: matchDemo?.departmentId,
            departmentName: verified.department || matchDemo?.departmentName || 'Commercial Sales',
            department: verified.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
            regionId: matchDemo?.regionId,
            regionName: verified.region || matchDemo?.regionName || 'North America',
            teamId: matchDemo?.teamId,
            teamName: matchDemo?.teamName,
            avatar: matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            status: 'ACTIVE',
            customerId: matchDemo?.customerId,
          });
        } else {
          // Token is invalid/expired
          authApi.clearSession();
          setCurrentUser(null);
        }
      } catch (err) {
        console.warn('[AUTH] Session verification error:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    verifySession();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      const token = authApi.getToken() || 'demo-switched-token';
      realtimeClient.connect(currentUser.organizationId || 'tenant-acme', token);
      crmStorage.syncWithBackend(currentUser.organizationId || 'tenant-acme').catch(() => {});
    } else {
      realtimeClient.disconnect();
    }
  }, [currentUser?.id, currentUser?.organizationId]);

  const login = async (
    email: string,
    password?: string,
    legacyRole?: UserRole
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const resp = await authApi.login(email, password);
      if (resp.user) {
        const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === resp.user!.email.toLowerCase());
        const userObj: User = {
          id: resp.user.id,
          name: resp.user.name || (matchDemo ? matchDemo.name : 'Enterprise User'),
          email: resp.user.email,
          role: (resp.user.role as UserRole) || matchDemo?.role || 'Sales Executive',
          organizationId: resp.user.organizationId || matchDemo?.organizationId || 'tenant-acme',
          organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
          departmentId: matchDemo?.departmentId,
          departmentName: resp.user.department || matchDemo?.departmentName || 'Commercial Sales',
          department: resp.user.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
          regionId: matchDemo?.regionId,
          regionName: resp.user.region || matchDemo?.regionName || 'North America',
          teamId: matchDemo?.teamId,
          teamName: matchDemo?.teamName,
          avatar: matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          status: 'ACTIVE',
          customerId: matchDemo?.customerId,
        };
        setCurrentUser(userObj);
        return { success: true };
      }
      return { success: false, error: 'Authentication failed.' };
    } catch (err: any) {
      // Fallback for offline demo mode
      const normalizedEmail = email.trim().toLowerCase();
      let match = allDemoUsers.find(u => u.email.toLowerCase() === normalizedEmail);
      if (!match && legacyRole) {
        match = allDemoUsers.find(u => u.role === legacyRole);
      }
      // Explicit fallback for platform admin and core demo accounts
      if (!match && (normalizedEmail === 'diana.vance@arsp.internal' || normalizedEmail === 'platform.admin@arspcrm.com')) {
        match = {
          id: 'u-1',
          organizationId: 'tenant-acme',
          organizationName: 'ARSP Platform Infrastructure',
          name: 'Diana Vance',
          email: 'diana.vance@arsp.internal',
          role: 'Platform Admin',
          department: 'Executive Infrastructure',
          departmentName: 'Executive Infrastructure',
          region: 'Global',
          regionName: 'Global',
          status: 'ACTIVE',
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        };
      }
      if (match) {
        setCurrentUser(match);
        authApi.setSession('offline-demo-token', {
          id: match.id,
          organizationId: match.organizationId,
          name: match.name,
          email: match.email,
          role: match.role,
          status: 'Active',
          createdAt: new Date().toISOString(),
        });
        return { success: true };
      }
      return { success: false, error: err.message || 'Invalid credentials' };
    }
  };

  const googleLogin = async (
    email: string,
    name?: string,
    idToken?: string
  ): Promise<{ success: boolean; accountExists?: boolean; email?: string; provider?: string; error?: string }> => {
    try {
      const resp = await authApi.googleLogin({ email, name, idToken });
      if (resp.success && resp.user) {
        const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === resp.user!.email.toLowerCase());
        const userObj: User = {
          id: resp.user.id,
          name: resp.user.name || name || (matchDemo ? matchDemo.name : 'Enterprise User'),
          email: resp.user.email,
          role: (resp.user.role as UserRole) || matchDemo?.role || 'Sales Executive',
          organizationId: resp.user.organizationId || matchDemo?.organizationId || 'tenant-acme',
          organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
          departmentId: matchDemo?.departmentId,
          departmentName: resp.user.department || matchDemo?.departmentName || 'Commercial Sales',
          department: resp.user.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
          regionId: matchDemo?.regionId,
          regionName: resp.user.region || matchDemo?.regionName || 'North America',
          teamId: matchDemo?.teamId,
          teamName: matchDemo?.teamName,
          avatar: matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          status: 'ACTIVE',
          customerId: matchDemo?.customerId,
        };
        setCurrentUser(userObj);
        return { success: true, accountExists: true };
      }

      // Demo fallback check if backend in offline mode
      const normalizedEmail = email.trim().toLowerCase();
      const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === normalizedEmail);
      if (matchDemo) {
        setCurrentUser(matchDemo);
        authApi.setSession('offline-demo-token', {
          id: matchDemo.id,
          organizationId: matchDemo.organizationId,
          name: matchDemo.name,
          email: matchDemo.email,
          role: matchDemo.role,
          status: 'Active',
          createdAt: new Date().toISOString(),
        });
        return { success: true, accountExists: true };
      }

      return {
        success: false,
        accountExists: false,
        email: normalizedEmail,
        provider: 'Google',
        error: 'No existing account found. Create your account',
      };
    } catch (err: any) {
      const normalizedEmail = email.trim().toLowerCase();
      const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === normalizedEmail);
      if (matchDemo) {
        setCurrentUser(matchDemo);
        authApi.setSession('offline-demo-token', {
          id: matchDemo.id,
          organizationId: matchDemo.organizationId,
          name: matchDemo.name,
          email: matchDemo.email,
          role: matchDemo.role,
          status: 'Active',
          createdAt: new Date().toISOString(),
        });
        return { success: true, accountExists: true };
      }
      return {
        success: false,
        accountExists: false,
        email: normalizedEmail,
        provider: 'Google',
        error: 'No existing account found. Create your account',
      };
    }
  };

  const microsoftLogin = async (
    email: string,
    name?: string,
    idToken?: string
  ): Promise<{ success: boolean; accountExists?: boolean; email?: string; provider?: string; error?: string }> => {
    try {
      const resp = await authApi.microsoftLogin({ email, name, idToken });
      if (resp.success && resp.user) {
        const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === resp.user!.email.toLowerCase());
        const userObj: User = {
          id: resp.user.id,
          name: resp.user.name || name || (matchDemo ? matchDemo.name : 'Enterprise User'),
          email: resp.user.email,
          role: (resp.user.role as UserRole) || matchDemo?.role || 'Sales Executive',
          organizationId: resp.user.organizationId || matchDemo?.organizationId || 'tenant-acme',
          organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
          departmentId: matchDemo?.departmentId,
          departmentName: resp.user.department || matchDemo?.departmentName || 'Commercial Sales',
          department: resp.user.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
          regionId: matchDemo?.regionId,
          regionName: resp.user.region || matchDemo?.regionName || 'North America',
          teamId: matchDemo?.teamId,
          teamName: matchDemo?.teamName,
          avatar: matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          status: 'ACTIVE',
          customerId: matchDemo?.customerId,
        };
        setCurrentUser(userObj);
        return { success: true, accountExists: true };
      }

      // Demo fallback check if backend in offline mode
      const normalizedEmail = email.trim().toLowerCase();
      const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === normalizedEmail);
      if (matchDemo) {
        setCurrentUser(matchDemo);
        authApi.setSession('offline-demo-token', {
          id: matchDemo.id,
          organizationId: matchDemo.organizationId,
          name: matchDemo.name,
          email: matchDemo.email,
          role: matchDemo.role,
          status: 'Active',
          createdAt: new Date().toISOString(),
        });
        return { success: true, accountExists: true };
      }

      return {
        success: false,
        accountExists: false,
        email: normalizedEmail,
        provider: 'Microsoft',
        error: 'No existing account found. Create your account',
      };
    } catch (err: any) {
      const normalizedEmail = email.trim().toLowerCase();
      const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === normalizedEmail);
      if (matchDemo) {
        setCurrentUser(matchDemo);
        authApi.setSession('offline-demo-token', {
          id: matchDemo.id,
          organizationId: matchDemo.organizationId,
          name: matchDemo.name,
          email: matchDemo.email,
          role: matchDemo.role,
          status: 'Active',
          createdAt: new Date().toISOString(),
        });
        return { success: true, accountExists: true };
      }
      return {
        success: false,
        accountExists: false,
        email: normalizedEmail,
        provider: 'Microsoft',
        error: 'No existing account found. Create your account',
      };
    }
  };

  const register = async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const resp = await authApi.register(payload);
      if (resp.user) {
        const userObj: User = {
          id: resp.user.id,
          name: `${payload.firstName} ${payload.lastName}`.trim(),
          email: resp.user.email,
          role: (resp.user.role as UserRole) || 'Sales Executive',
          organizationId: resp.user.organizationId || 'tenant-acme',
          organizationName: 'Acme Enterprise Solutions',
          departmentName: 'Enterprise Commercial Sales',
          regionName: 'North America',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          status: 'ACTIVE',
        };
        setCurrentUser(userObj);
        return { success: true };
      }
      return { success: false, error: 'Registration failed.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Registration failed.' };
    }
  };

  const logout = () => {
    authApi.logout();
    setCurrentUser(null);
  };

  const updateProfile = async (data: { firstName?: string; lastName?: string; profilePicture?: string }) => {
    try {
      const response = await fetch('/api/v1/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authApi.getToken()}`
        },
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (resData.success && resData.user) {
        setCurrentUser(prev => prev ? { ...prev, ...resData.user } : null);
        return { success: true };
      }
      return { success: false, error: resData.message };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to update profile' };
    }
  };

  const switchRole = (targetRole: UserRole) => {
    const match = allDemoUsers.find(u => u.role === targetRole);
    if (match) {
      setCurrentUser(match);
      authApi.setSession('demo-switched-token', {
        id: match.id,
        organizationId: match.organizationId,
        name: match.name,
        email: match.email,
        role: match.role,
        status: 'Active',
        createdAt: new Date().toISOString(),
      });
    }
  };

  const tenantId = currentUser?.organizationId || 'tenant-acme';
  const role = currentUser?.role;

  const value: AuthContextType = {
    currentUser,
    isAuthenticated: !!currentUser,
    isLoading,
    login,
    googleLogin,
    microsoftLogin,
    register,
    logout,
    updateProfile,
    switchRole,
    tenantId,
    isPlatformAdmin: role === 'Platform Admin',
    isOrgAdmin: role === 'Organization Admin',
    isDepartmentHead: role === 'Department Head',
    isRegionalManager: role === 'Regional Manager',
    isSalesManager: role === 'Sales Manager',
    isTeamLead: role === 'Team Lead',
    isSalesExecutive: role === 'Sales Executive',
    isBDE: role === 'Business Development Executive',
    isCustomer: role === 'Customer / Client',
    allDemoUsers,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
