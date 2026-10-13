export interface AuthUser {
  id: string;
  organizationId: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
  department?: string;
  region?: string;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: AuthUser;
}

const TOKEN_KEY = 'arsp_auth_token';
const USER_KEY = 'arsp_auth_user';

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: any;

  constructor(message: string, status: number, code?: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export async function handleApiResponse<T = any>(res: Response): Promise<T> {
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: { status: 401 } }));
    }
    let errorMsg = `Request failed with status ${res.status} (${res.statusText})`;
    let errorCode: string | undefined;
    let errorData: any;
    try {
      const json = await res.json();
      errorData = json;
      if (json.message) errorMsg = json.message;
      else if (json.error) errorMsg = json.error;
      if (json.code) errorCode = json.code;
    } catch {
      // Body is not JSON
    }
    throw new ApiError(errorMsg, res.status, errorCode, errorData);
  }
  return await res.json();
}

async function safeParseResponse<T = any>(res: Response): Promise<{ ok: boolean; data: T | null; error?: string }> {
  if (res.status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: { status: 401 } }));
  }
  try {
    const text = await res.text();
    if (!text || !text.trim()) {
      return { ok: res.ok, data: null, error: res.ok ? undefined : `Server returned empty response (${res.status})` };
    }
    try {
      const data = JSON.parse(text) as T;
      return { ok: res.ok, data, error: !res.ok ? ((data as any)?.message || (data as any)?.error || `Request failed with status ${res.status}`) : undefined };
    } catch {
      return { ok: false, data: null, error: `Invalid response format from server (${res.status})` };
    }
  } catch (netErr: any) {
    return { ok: false, data: null, error: netErr?.message || 'Network error' };
  }
}

export const authApi = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY) ||
           localStorage.getItem('arsp_auth_jwt_token') ||
           localStorage.getItem('arsp_auth_token') ||
           localStorage.getItem('token') ||
           localStorage.getItem('jwt') ||
           null;
  },

  getTenantId(): string | null {
    const user = this.getStoredUser();
    if (user?.organizationId) return user.organizationId;
    return localStorage.getItem('tenantId') ||
           localStorage.getItem('arsp_tenant_id') ||
           null;
  },

  getRole(): string | undefined {
    return this.getStoredUser()?.role;
  },

  isDemoSession(): boolean {
    const token = this.getToken();
    return !!(token && (token.startsWith('demo-') || token.startsWith('offline-')));
  },

  getAuthHeaders(tenantOverride?: string, customHeaders?: Record<string, string>): Record<string, string> {
    const token = this.getToken();
    const tenantId = tenantOverride || this.getTenantId();
    const user = this.getStoredUser();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...customHeaders,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (tenantId) {
      headers['x-tenant-id'] = tenantId;
    }
    if (user?.role) {
      headers['x-user-role'] = user.role;
    }
    if (user?.department) {
      headers['x-department-name'] = user.department;
    }
    if (user?.region) {
      headers['x-region-name'] = user.region;
    }
    if (user?.role) {
      headers['x-admin-role'] = user.role;
    }

    return headers;
  },

  setSession(token: string, user: AuthUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (user.organizationId) {
      localStorage.setItem('tenantId', user.organizationId);
      localStorage.setItem('arsp_tenant_id', user.organizationId);
    }
  },

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('tenantId');
    localStorage.removeItem('arsp_tenant_id');
    localStorage.removeItem('token');
    localStorage.removeItem('jwt');
    localStorage.removeItem('arsp_auth_token');

    // Purge tenant-scoped CRM cache entries to prevent multi-tenant data leakage between sessions
    if (typeof window !== 'undefined') {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('arsp_') && !k.startsWith('arsp_theme')) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
      } catch (e) {
        // storage cleanup fallback
      }
    }
  },

  getStoredUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async login(email: string, password?: string): Promise<AuthResponse> {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const { ok, data, error } = await safeParseResponse<AuthResponse>(res);

      if (!ok || !data) {
        throw new Error(error || data?.message || 'Invalid email or password.');
      }

      if (data.token && data.user) {
        this.setSession(data.token, data.user);
      }
      return data;
    } catch (err: any) {
      if (
        err.message &&
        (err.message.includes('Failed to fetch') ||
          err.message.includes('Network error') ||
          err.message.includes('temporarily offline') ||
          err.message.includes('502') ||
          err.message.includes('ECONNREFUSED'))
      ) {
        const normalizedEmail = (email || '').trim().toLowerCase();
        const demoAccounts: Record<string, { role: string; name: string; orgId: string; dept?: string; region?: string }> = {
          'diana.vance@arsp.internal': { role: 'Platform Admin', name: 'Diana Vance', orgId: 'tenant-acme', dept: 'Executive Infrastructure', region: 'Global' },
          'arthur.p@acme.com': { role: 'Organization Admin', name: 'Arthur Pendelton', orgId: 'tenant-acme', dept: 'Executive Governance', region: 'North America' },
          'team.lead@acme.com': { role: 'Team Lead', name: 'Elena Rostova', orgId: 'tenant-acme', dept: 'Direct Commercial Sales', region: 'North America' },
          'sales.exec@acme.com': { role: 'Sales Executive', name: 'Jordan Hayes', orgId: 'tenant-acme', dept: 'Enterprise Sales', region: 'North America' },
          'sales.mgr@acme.com': { role: 'Sales Manager', name: 'David Kim', orgId: 'tenant-acme', dept: 'Enterprise Sales', region: 'North America' },
          'dept.head@acme.com': { role: 'Department Head', name: 'Marcus Sterling', orgId: 'tenant-acme', dept: 'Enterprise Sales & Revenue', region: 'North America' },
          'regional.mgr@acme.com': { role: 'Regional Manager', name: 'Sophia Chen', orgId: 'tenant-acme', dept: 'Commercial Regional Operations', region: 'North America' },
          'lokeshashapu@gmail.com': { role: 'Organization Admin', name: 'Ashapu Lokesh', orgId: 'tenant-acme', dept: 'Enterprise Revenue & Strategy', region: 'North America' },
          'liam.c@acme.com': { role: 'Sales Executive', name: 'Liam Cooper', orgId: 'tenant-acme', dept: 'Direct Commercial Sales', region: 'North America' },
        };
        const demo = demoAccounts[normalizedEmail];
        const isDemoPassword = !password || password === 'Password123!' || password === 'Password123' || password === 'admin' || password === 'password';
        if (demo && isDemoPassword) {
          const offlineUser: AuthUser = {
            id: `u-${normalizedEmail.split('@')[0]}`,
            organizationId: demo.orgId,
            name: demo.name,
            firstName: demo.name.split(' ')[0],
            lastName: demo.name.split(' ').slice(1).join(' '),
            email: normalizedEmail,
            role: demo.role,
            department: demo.dept,
            region: demo.region,
            status: 'Active',
            createdAt: new Date().toISOString(),
          };
          const offlineToken = `offline-demo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
          this.setSession(offlineToken, offlineUser);
          return {
            success: true,
            message: 'Connected via resilient offline demo session.',
            token: offlineToken,
            user: offlineUser,
          };
        }
        throw new Error('Unable to connect to the authentication server. Please check connection.');
      }
      throw err;
    }
  },

  async googleLogin(payload: { email: string; name?: string; idToken?: string }): Promise<AuthResponse & { accountExists?: boolean }> {
    try {
      const res = await fetch('/api/v1/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const { data, error } = await safeParseResponse<AuthResponse & { accountExists?: boolean }>(res);

      if (data && data.token && data.user) {
        this.setSession(data.token, data.user);
      }
      return data || { success: false, message: error || 'Google login failed.' };
    } catch (err: any) {
      throw new Error(err.message || 'Unable to complete Google authentication.');
    }
  },

  async microsoftLogin(payload: { email: string; name?: string; idToken?: string }): Promise<AuthResponse & { accountExists?: boolean }> {
    try {
      const res = await fetch('/api/v1/auth/microsoft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const { data, error } = await safeParseResponse<AuthResponse & { accountExists?: boolean }>(res);

      if (data && data.token && data.user) {
        this.setSession(data.token, data.user);
      }
      return data || { success: false, message: error || 'Microsoft login failed.' };
    } catch (err: any) {
      throw new Error(err.message || 'Unable to complete Microsoft authentication.');
    }
  },

  async register(payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    companyName?: string;
    domainName?: string;
    establishmentDate?: string;
  }): Promise<AuthResponse> {
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const { ok, data, error } = await safeParseResponse<AuthResponse>(res);

      if (!ok || !data) {
        throw new Error(error || data?.message || 'Registration failed.');
      }

      if (data.token && data.user) {
        this.setSession(data.token, data.user);
      }
      return data;
    } catch (err: any) {
      throw new Error(err.message || 'Registration failed.');
    }
  },

  async getMe(): Promise<AuthUser | null> {
    const token = this.getToken();
    if (!token) return null;

    if (this.isDemoSession()) {
      return this.getStoredUser();
    }

    try {
      const res = await fetch('/api/v1/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        if (res.status >= 500 || this.isDemoSession()) {
          return this.getStoredUser();
        }
        this.clearSession();
        return null;
      }
      const { data } = await safeParseResponse<{ user?: AuthUser }>(res);
      if (data?.user) {
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        return data.user;
      }
      return null;
    } catch {
      return this.getStoredUser();
    }
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string; resetToken?: string }> {
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await handleApiResponse<{ success: boolean; message: string; resetToken?: string }>(res);
      return data;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to send password reset request.');
    }
  },

  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await handleApiResponse<{ success: boolean; message: string }>(res);
      return data;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to reset password.');
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const token = this.getToken();
    try {
      const res = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || ''}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await handleApiResponse<{ success: boolean; message: string }>(res);
      return data;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to update password.');
    }
  },

  async getRealtimeTicket(): Promise<string | null> {
    const token = this.getToken();
    if (!token) return null;
    try {
      const res = await fetch('/api/v1/realtime/ticket', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.ticket || null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    const token = this.getToken();
    try {
      if (token) {
        await fetch('/api/v1/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      this.clearSession();
    }
  },
};
