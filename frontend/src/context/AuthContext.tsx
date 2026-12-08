import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types/auth';
import { authApi } from '../services/authApi';
import { realtimeClient } from '../services/realtimeClient';
import { normalizeRole, isCustomerRole } from '../utils/roleUtils';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string, legacyRole?: UserRole) => Promise<{
    success: boolean;
    requiresOtp?: boolean;
    challengeId?: string;
    expiresInSeconds?: number;
    resendCooldownSeconds?: number;
    maskedEmail?: string;
    error?: string;
  }>;
  verifyOtp: (challengeId: string, otp: string) => Promise<{ success: boolean; error?: string }>;
  resendOtp: (challengeId: string) => Promise<{
    success: boolean;
    challengeId?: string;
    expiresInSeconds?: number;
    resendCooldownSeconds?: number;
    maskedEmail?: string;
    retryAfterSeconds?: number;
    error?: string;
  }>;
  googleLogin: (
    emailOrOptions: string | { email?: string; name?: string; idToken?: string; accessToken?: string },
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
  updateProfile: (data: { firstName?: string; lastName?: string; email?: string; profilePicture?: string }) => Promise<{ success: boolean; error?: string }>;
  switchRole: (role: UserRole) => Promise<void>;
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

// Removed getRoleDemoToken because demo authentication should use real JWTs in production/dev.

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allDemoUsers, setAllDemoUsers] = useState<User[]>([]);

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const stored = authApi.getStoredUser();
    if (stored) {
      return {
        id: stored.id,
        name: stored.name || 'Enterprise User',
        firstName: stored.firstName || (stored.name ? stored.name.split(' ')[0] : ''),
        lastName: stored.lastName || (stored.name ? stored.name.split(' ').slice(1).join(' ') : ''),
        email: stored.email,
        role: (stored.role as UserRole) || ('Unassigned' as UserRole),
        organizationId: stored.organizationId || 'tenant-acme',
        organizationName: 'Acme Enterprise Solutions',
        departmentName: stored.department || 'Commercial Sales',
        department: stored.department || 'Enterprise Sales & Revenue',
        regionName: stored.region || 'North America',
        avatar: (stored as any).profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        profilePicture: (stored as any).profilePicture || undefined,
        status: 'ACTIVE',
        customerId: stored.customerId,
      };
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    // Only block UI with loading spinner if a token exists without a cached user profile
    return !!authApi.getToken() && !authApi.getStoredUser();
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
          const verifiedPic = (verified as any).profilePicture;
          setCurrentUser({
            id: verified.id,
            name: verified.name || (matchDemo ? matchDemo.name : 'Enterprise User'),
            firstName: verified.firstName || (verified.name ? verified.name.split(' ')[0] : ''),
            lastName: verified.lastName || (verified.name ? verified.name.split(' ').slice(1).join(' ') : ''),
            email: verified.email,
            role: (verified.role as UserRole) || matchDemo?.role || ('Unassigned' as UserRole),
            organizationId: verified.organizationId || matchDemo?.organizationId || 'tenant-acme',
            organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
            departmentId: matchDemo?.departmentId,
            departmentName: verified.department || matchDemo?.departmentName || 'Commercial Sales',
            department: verified.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
            regionId: matchDemo?.regionId,
            regionName: verified.region || matchDemo?.regionName || 'North America',
            teamId: matchDemo?.teamId,
            teamName: matchDemo?.teamName,
            avatar: verifiedPic || matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            profilePicture: verifiedPic || undefined,
            status: 'ACTIVE',
            customerId: verified.customerId || matchDemo?.customerId,
          });
          const token = authApi.getToken();
          if (token) {
            authApi.setSession(token, verified);
          }
        } else {
          // Token is invalid/expired
          authApi.clearSession();
          if (isMounted) {
            setCurrentUser(null);
          }
        }
      } catch (err) {
        console.warn('[AUTH] Session verification failed, safely clearing session:', err);
        authApi.clearSession();
        if (isMounted) {
          setCurrentUser(null);
        }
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

  // Listen for global 401 unauthorized / session expired events
  useEffect(() => {
    const handleUnauthorized = () => {
      console.warn('[AUTH] Received 401 Unauthorized event. Session expired, clearing credentials.');
      authApi.clearSession();
      import('../services/crmStorage').then(({ crmStorage }) => crmStorage.invalidateCache()).catch(() => {});
      setCurrentUser(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      const token = authApi.getToken() || '';
      realtimeClient.connect(currentUser.organizationId || 'tenant-acme', token);
      import('../services/crmStorage').then(({ crmStorage }) => {
        if (allDemoUsers.length === 0) {
          setAllDemoUsers(crmStorage.getDemoUsers());
        }
        crmStorage.syncWithBackend(currentUser.organizationId || 'tenant-acme').catch(() => {});
      }).catch(() => {});
    } else {
      realtimeClient.disconnect();
    }
  }, [currentUser?.id, currentUser?.organizationId]);

  const mapApiUserToState = (apiUser: NonNullable<Awaited<ReturnType<typeof authApi.login>>['user']>): User => {
    const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === apiUser.email.toLowerCase());
    const apiPic = (apiUser as any).profilePicture;
    return {
      id: apiUser.id,
      name: apiUser.name || (matchDemo ? matchDemo.name : 'Enterprise User'),
      firstName: apiUser.firstName || (apiUser.name ? apiUser.name.split(' ')[0] : ''),
      lastName: apiUser.lastName || (apiUser.name ? apiUser.name.split(' ').slice(1).join(' ') : ''),
      email: apiUser.email,
      role: (apiUser.role as UserRole) || matchDemo?.role || ('Unassigned' as UserRole),
      organizationId: apiUser.organizationId || matchDemo?.organizationId || 'tenant-acme',
      organizationName: matchDemo?.organizationName || 'Acme Enterprise Solutions',
      departmentId: matchDemo?.departmentId,
      departmentName: apiUser.department || matchDemo?.departmentName || 'Commercial Sales',
      department: apiUser.department || matchDemo?.department || matchDemo?.departmentName || 'Enterprise Sales & Revenue',
      regionId: matchDemo?.regionId,
      regionName: apiUser.region || matchDemo?.regionName || 'North America',
      teamId: matchDemo?.teamId,
      teamName: matchDemo?.teamName,
      avatar: apiPic || matchDemo?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      profilePicture: apiPic || undefined,
      status: 'ACTIVE',
      customerId: apiUser.customerId || matchDemo?.customerId,
    };
  };

  const login = async (
    email: string,
    password?: string,
    _legacyRole?: UserRole
  ) => {
    try {
      const resp = await authApi.login(email, password);
      if (resp.requiresOtp && resp.challengeId) {
        return {
          success: true,
          requiresOtp: true,
          challengeId: resp.challengeId,
          expiresInSeconds: resp.expiresInSeconds || 300,
          resendCooldownSeconds: resp.resendCooldownSeconds || 60,
          maskedEmail: resp.maskedEmail,
        };
      }
      if (resp.user) {
        setCurrentUser(mapApiUserToState(resp.user));
        return { success: true };
      }
      return { success: false, error: 'Authentication failed.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Invalid credentials' };
    }
  };

  const verifyOtp = async (challengeId: string, otp: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const resp = await authApi.verifyLoginOtp(challengeId, otp);
      if (resp.user) {
        setCurrentUser(mapApiUserToState(resp.user));
        return { success: true };
      }
      return { success: false, error: 'OTP verification failed.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Invalid verification code.' };
    }
  };

  const resendOtp = async (challengeId: string) => {
    try {
      const resp = await authApi.resendLoginOtp(challengeId);
      return {
        success: true,
        challengeId: resp.challengeId,
        expiresInSeconds: resp.expiresInSeconds || 300,
        resendCooldownSeconds: resp.resendCooldownSeconds || 60,
        maskedEmail: resp.maskedEmail,
      };
    } catch (err: any) {
      return {
        success: false,
        retryAfterSeconds: err?.retryAfterSeconds,
        error: err.message || 'Unable to resend verification code.',
      };
    }
  };

  const googleLogin = async (
    emailOrOptions: string | { email?: string; name?: string; idToken?: string; accessToken?: string },
    name?: string,
    idToken?: string
  ): Promise<{ success: boolean; accountExists?: boolean; email?: string; provider?: string; error?: string }> => {
    const payload = typeof emailOrOptions === 'object'
      ? emailOrOptions
      : { email: emailOrOptions, name, idToken };

    try {
      const resp = await authApi.googleLogin(payload);
      if (resp.success && resp.user) {
        const matchDemo = allDemoUsers.find(u => u.email.toLowerCase() === resp.user!.email.toLowerCase());
        const userObj: User = {
          id: resp.user.id,
          name: resp.user.name || payload.name || (matchDemo ? matchDemo.name : 'Enterprise User'),
          email: resp.user.email,
          role: (resp.user.role as UserRole) || matchDemo?.role || ('Organization Admin' as UserRole),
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
          customerId: resp.user.customerId || matchDemo?.customerId,
        };
        setCurrentUser(userObj);
        return { success: true, accountExists: true };
      }

      return {
        success: false,
        accountExists: false,
        email: (payload.email || '').trim().toLowerCase(),
        provider: 'Google',
        error: resp.message || 'No existing account found. Create your account',
      };
    } catch (err: any) {
      return {
        success: false,
        accountExists: false,
        email: (payload.email || '').trim().toLowerCase(),
        provider: 'Google',
        error: err.message || 'Failed to authenticate with Google.',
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
          role: (resp.user.role as UserRole) || matchDemo?.role || ('Unassigned' as UserRole),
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
          customerId: resp.user.customerId || matchDemo?.customerId,
        };
        setCurrentUser(userObj);
        return { success: true, accountExists: true };
      }

      return {
        success: false,
        accountExists: false,
        email: email.trim().toLowerCase(),
        provider: 'Microsoft',
        error: 'No existing account found. Create your account',
      };
    } catch (err: any) {
      return {
        success: false,
        accountExists: false,
        email: email.trim().toLowerCase(),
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
          role: (resp.user.role as UserRole) || ('Unassigned' as UserRole),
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
    import('../services/crmStorage').then(({ crmStorage }) => crmStorage.invalidateCache()).catch(() => {});
    import('../components/navigation/SmartAppDock').then(({ clearSmartAppDockSession }) => clearSmartAppDockSession()).catch(() => {});
    setCurrentUser(null);
  };

  const updateProfile = async (data: { firstName?: string; lastName?: string; email?: string; profilePicture?: string }) => {
    try {
      const response = await fetch('/api/v1/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authApi.getToken()}`
        },
        body: JSON.stringify(data)
      });
      const resData = await response.json().catch(() => ({}));
      if (response.ok && resData.success && resData.user) {
        setCurrentUser(prev => {
          const mergedPic = resData.user.profilePicture ?? undefined;
          const updated: User = prev
            ? {
                ...prev,
                ...resData.user,
                profilePicture: mergedPic,
                avatar: mergedPic || prev.avatar,
              }
            : resData.user;
          try {
            localStorage.setItem('arsp_auth_user', JSON.stringify(resData.user));
          } catch {}
          return updated;
        });
        return { success: true };
      }
      return { success: false, error: resData.message || `Profile update failed (${response.status})` };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to update profile' };
    }
  };

  const switchRole = async (targetRole: UserRole) => {
    const { crmStorage } = await import('../services/crmStorage');
    const demoUsers = allDemoUsers.length > 0 ? allDemoUsers : crmStorage.getDemoUsers();
    const match = demoUsers.find(u => u.role === targetRole);
    if (match) {
      await login(match.email, 'Password123!');
      crmStorage.setActiveTenant(match.organizationId);
    }
  };

  const tenantId = currentUser?.organizationId || 'tenant-acme';
  const role = currentUser?.role;

  const value: AuthContextType = {
    currentUser,
    isAuthenticated: !!currentUser,
    isLoading,
    login,
    verifyOtp,
    resendOtp,
    googleLogin,
    microsoftLogin,
    register,
    logout,
    updateProfile,
    switchRole,
    tenantId,
    isPlatformAdmin: normalizeRole(role) === 'Platform Admin',
    isOrgAdmin: normalizeRole(role) === 'Organization Admin',
    isDepartmentHead: normalizeRole(role) === 'Department Head',
    isRegionalManager: normalizeRole(role) === 'Regional Manager',
    isSalesManager: normalizeRole(role) === 'Sales Manager',
    isTeamLead: normalizeRole(role) === 'Team Lead',
    isSalesExecutive: normalizeRole(role) === 'Sales Executive',
    isBDE: normalizeRole(role) === 'Business Development Executive',
    isCustomer: isCustomerRole(role),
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
