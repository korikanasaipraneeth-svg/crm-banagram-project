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

const TOKEN_KEY = 'arsp_auth_jwt_token';
const USER_KEY = 'arsp_auth_user';

async function safeParseResponse<T = any>(res: Response): Promise<{ ok: boolean; data: T | null; error?: string }> {
  try {
    const text = await res.text();
    if (!text || !text.trim()) {
      return { ok: res.ok, data: null, error: res.ok ? undefined : `Server returned empty response (${res.status})` };
    }
    try {
      const data = JSON.parse(text) as T;
      return { ok: res.ok, data, error: !res.ok ? ((data as any)?.message || `Request failed with status ${res.status}`) : undefined };
    } catch {
      return { ok: false, data: null, error: `Invalid response format from server (${res.status})` };
    }
  } catch (netErr: any) {
    return { ok: false, data: null, error: netErr?.message || 'Network error' };
  }
}

export const authApi = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  setSession(token: string, user: AuthUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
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
      if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('Network error'))) {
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

    try {
      const res = await fetch('/api/v1/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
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
