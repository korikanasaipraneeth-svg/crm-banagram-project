import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import {
  User,
  Lock,
  ArrowLeft,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, googleLogin } = useAuth();

  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Live Server Health Connectivity Status
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [serverLatencyMs, setServerLatencyMs] = useState<number | null>(null);
  
  // Forgot Password Modal
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Reset Password Dialog (when url has ?token=...)
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');

  const isValidGoogleClientId = (id?: string | null): boolean => {
    if (!id) return false;
    const clean = id.trim();
    if (clean.includes('your-google-client-id') || clean.includes('test-client-id')) return false;
    return /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clean);
  };

  // Real-Time Google Identity Services (GSI)
  const [isOauthProcessing, setIsOauthProcessing] = useState(false);
  const [activeGoogleClientId, setActiveGoogleClientId] = useState<string>(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('arsp_google_client_id') : null;
    if (stored) {
      if (isValidGoogleClientId(stored)) return stored.trim();
      localStorage.removeItem('arsp_google_client_id');
    }
    const envVal = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
    if (isValidGoogleClientId(envVal)) return envVal.trim();
    return '';
  });


  // Extract redirect url and reset token from query params if any
  const queryParams = new URLSearchParams(location.search);
  const redirectTarget = queryParams.get('redirect') || '/app/dashboard';

  useEffect(() => {
    const tokenParam = queryParams.get('token') || queryParams.get('resetToken');
    if (tokenParam) {
      setResetToken(tokenParam);
    }
  }, [location.search]);

  // Live Server Health Connectivity Check
  const checkServerHealth = useCallback(async () => {
    setServerStatus('checking');
    const start = performance.now();
    try {
      const res = await fetch('/api/health', { method: 'GET', cache: 'no-store' });
      const latency = Math.round(performance.now() - start);
      if (res.ok) {
        setServerStatus('online');
        setServerLatencyMs(latency);
      } else {
        setServerStatus('offline');
      }
    } catch {
      setServerStatus('offline');
    }
  }, []);

  useEffect(() => {
    checkServerHealth();
    const interval = setInterval(checkServerHealth, 30000);
    return () => clearInterval(interval);
  }, [checkServerHealth]);

  const isEmailFormatValid = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim());

  const handlePasswordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handlePasswordKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setIsForgotLoading(true);
    setForgotError('');
    try {
      await authApi.forgotPassword(forgotEmail.trim());
      setForgotSent(true);
    } catch (err: any) {
      setForgotError(err.message || 'Failed to send password reset request.');
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken) return;
    if (newPassword.length < 8) {
      setResetError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }
    setIsResetLoading(true);
    setResetError('');
    try {
      await authApi.resetPassword(resetToken, newPassword);
      setResetSuccess(true);
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset password.');
    } finally {
      setIsResetLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter your work email.');
      return;
    }
    if (email.includes('@') && !isEmailFormatValid) {
      setErrorMsg('Please enter a valid email format (e.g., name@domain.com).');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await login(email.trim(), password);
      if (res.success) {
        navigate(redirectTarget);
      } else {
        setErrorMsg(res.error || 'Authentication failed: Invalid credentials or inactive account.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to connect to authentication server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Google OAuth Redirect Token (if redirected back with #access_token=... or ?code=...)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash.includes('access_token')) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const idToken = hashParams.get('id_token');
      if (accessToken || idToken) {
        setIsOauthProcessing(true);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        googleLogin({ accessToken: accessToken || undefined, idToken: idToken || undefined })
          .then((res) => {
            if (res.success) {
              navigate(redirectTarget);
            } else {
              setErrorMsg(res.error || 'Google authentication failed.');
            }
          })
          .catch((err) => {
            setErrorMsg(err.message || 'Google authentication failed.');
          })
          .finally(() => setIsOauthProcessing(false));
      }
    }
  }, [googleLogin, navigate, redirectTarget]);

  // Query configured Google Client ID from backend on mount
  useEffect(() => {
    authApi
      .getGoogleClientId()
      .then((res) => {
        if (res.isConfigured && res.clientId && isValidGoogleClientId(res.clientId)) {
          setActiveGoogleClientId(res.clientId);
          localStorage.setItem('arsp_google_client_id', res.clientId);
        } else {
          const envVal = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
          if (isValidGoogleClientId(envVal)) {
            setActiveGoogleClientId(envVal.trim());
          } else {
            setActiveGoogleClientId('');
            localStorage.removeItem('arsp_google_client_id');
          }
        }
      })
      .catch(() => {
        const envVal = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
        if (isValidGoogleClientId(envVal)) {
          setActiveGoogleClientId(envVal.trim());
        }
      });
  }, []);

  const isGoogleConfigured = isValidGoogleClientId(activeGoogleClientId);

  // Initialize live Google Identity Services (GSI)
  useEffect(() => {
    if (!isGoogleConfigured) return;

    const initGsi = () => {
      if (typeof window !== 'undefined' && (window as any).google?.accounts?.id && activeGoogleClientId) {
        try {
          (window as any).google.accounts.id.initialize({
            client_id: activeGoogleClientId,
            callback: async (response: any) => {
              if (response?.credential) {
                setIsOauthProcessing(true);
                try {
                  const res = await googleLogin({ idToken: response.credential });
                  if (res.success) {
                    navigate(redirectTarget);
                  } else {
                    setErrorMsg(res.error || 'Google authentication failed.');
                  }
                } catch (err: any) {
                  setErrorMsg(err.message || 'Google authentication failed.');
                } finally {
                  setIsOauthProcessing(false);
                }
              }
            },
            auto_select: false,
          });
        } catch (err) {
          console.warn('[GSI] Init error:', err);
        }
      }
    };

    initGsi();
    const timer = setTimeout(initGsi, 1000);
    return () => clearTimeout(timer);
  }, [activeGoogleClientId, isGoogleConfigured, googleLogin, navigate, redirectTarget]);

  // Launch live Google OAuth 2.0 (popup or redirect to accounts.google.com)
  const launchGooglePopup = (clientId: string) => {
    if (typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2) {
      try {
        const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          prompt: 'select_account',
          callback: async (tokenResponse: any) => {
            if (tokenResponse?.error) {
              setErrorMsg(`Google authentication error: ${tokenResponse.error_description || tokenResponse.error}`);
              return;
            }
            if (tokenResponse?.access_token) {
              setIsOauthProcessing(true);
              try {
                const res = await googleLogin({ accessToken: tokenResponse.access_token });
                if (res.success) {
                  navigate(redirectTarget);
                } else {
                  setErrorMsg(res.error || 'Google authentication failed.');
                }
              } catch (err: any) {
                setErrorMsg(err.message || 'Google authentication failed.');
              } finally {
                setIsOauthProcessing(false);
              }
            }
          },
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
        return;
      } catch (err) {
        console.warn('[GSI] Token client popup failed, redirecting to accounts.google.com:', err);
      }
    }

    // Direct Google OAuth 2.0 Web Authorization Endpoint (accounts.google.com)
    const redirectUri = `${window.location.origin}/login`;
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      clientId
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=token%20id_token&scope=openid%20email%20profile&prompt=select_account&nonce=${Date.now()}`;

    window.location.href = googleAuthUrl;
  };

  // Real Google Sign-In Trigger: launches Google OAuth directly against accounts.google.com
  const triggerGoogleSignIn = () => {
    setErrorMsg('');
    const clientId = activeGoogleClientId || (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
    if (!clientId || !isValidGoogleClientId(clientId)) {
      setErrorMsg('Real Google authentication requires a registered Google OAuth Client ID in your .env file (VITE_GOOGLE_CLIENT_ID).');
      return;
    }
    launchGooglePopup(clientId);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center relative selection:bg-amber-500 selection:text-white overflow-hidden bg-[#24132b]">
      {/* Sunset Boat Background Image from Image 1 */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/login-hero-bg.jpg')",
          backgroundPosition: 'center',
          backgroundSize: 'cover'
        }}
      />
      {/* Soft warm ambient overlay for crisp text contrast */}
      <div className="absolute inset-0 bg-black/15 backdrop-brightness-[0.96] z-0" />
      
      {/* Top Navbar */}
      <header className="absolute top-0 w-full h-20 px-6 sm:px-12 flex items-center justify-between z-30 text-white">
        <Link to="/" className="flex items-center gap-2.5 group hover:opacity-90 transition-opacity">
          <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-sm tracking-wider shadow-sm border border-white/30">
            A
          </div>
          <span className="font-extrabold text-base tracking-tight font-heading drop-shadow-sm">
            ARSP CRM
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="px-4 py-2 rounded-full text-xs font-semibold text-white border border-white/30 bg-white/10 hover:bg-white/20 transition-all flex items-center gap-1.5 backdrop-blur-md shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </Link>
        </div>
      </header>

      {/* Main Glassmorphic Login Card */}
      <div className="relative z-10 w-full max-w-[420px] p-8 sm:p-10 rounded-[28px] bg-white/[0.12] backdrop-blur-2xl border border-white/40 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] transition-all duration-300 my-12 text-white">
        
        {/* Enterprise & Live Server Status Header Badges */}
        <div className="flex items-center justify-between mb-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-white text-xs font-semibold backdrop-blur-md shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            <span>Enterprise Sign In</span>
          </div>
          
          <button
            type="button"
            onClick={checkServerHealth}
            title={
              serverStatus === 'online'
                ? `Authentication Gateway Live • ${serverLatencyMs ? `${serverLatencyMs}ms latency` : 'Connected'} (Click to refresh)`
                : serverStatus === 'checking'
                ? 'Connecting to Authentication Gateway...'
                : 'Authentication Gateway Offline (Click to retry connection)'
            }
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 hover:bg-black/35 border border-white/20 text-xs backdrop-blur-md transition-all cursor-pointer group shadow-sm"
          >
            <span
              className={`w-2 h-2 rounded-full transition-all ${
                serverStatus === 'online'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse'
                  : serverStatus === 'checking'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]'
              }`}
            />
            <span className="text-[11px] font-medium text-white/90 group-hover:text-white transition-colors">
              {serverStatus === 'online'
                ? 'Gateway Online'
                : serverStatus === 'checking'
                ? 'Checking...'
                : 'Gateway Offline'}
            </span>
          </button>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-white text-center mb-6 tracking-wide drop-shadow-md font-heading">
          Login
        </h1>

        {errorMsg && (
          <div className="mb-5 p-3 rounded-2xl bg-rose-500/30 backdrop-blur-md border border-rose-400/50 flex items-start gap-3 text-xs text-rose-50 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-200" />
            <span className="flex-1 font-medium leading-relaxed">{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="hover:text-white font-bold cursor-pointer text-base leading-none p-0.5"
            >
              &times;
            </button>
          </div>
        )}

        {/* Continue with Google SSO */}
        <div className="mb-3 space-y-2">

          <button
            type="button"
            onClick={triggerGoogleSignIn}
            disabled={isOauthProcessing}
            className="w-full py-3 px-4 rounded-full bg-white/20 hover:bg-white/30 border border-white/40 text-white font-medium text-sm transition-all duration-300 flex items-center justify-center gap-3 backdrop-blur-md shadow-sm hover:scale-[1.01] active:scale-[0.99] cursor-pointer disabled:opacity-50"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z"/>
            </svg>
            <span>{isOauthProcessing ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>
        </div>

        {/* Minimalist Divider */}
        <div className="relative my-4 flex items-center justify-center">
          <div className="border-t border-white/30 w-full" />
          <span className="bg-white/20 backdrop-blur-md px-3 py-0.5 text-[11px] font-semibold text-white/90 uppercase tracking-widest shrink-0 rounded-full border border-white/20 mx-2">
            or
          </span>
          <div className="border-t border-white/30 w-full" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Underline Field matching Image 1 */}
          <div className="space-y-1">
            <div className="relative border-b-2 border-white/70 focus-within:border-white transition-all py-2">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-white/90 shrink-0" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="Email"
                  className="w-full bg-transparent border-none text-white placeholder-white/80 focus:outline-none text-base"
                />
                {email.trim().length > 0 && isEmailFormatValid ? (
                  <span title="Valid email format" className="flex items-center shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 animate-in fade-in zoom-in-75" />
                  </span>
                ) : emailTouched && email.trim().length > 0 && !isEmailFormatValid ? (
                  <span title="Incomplete email format" className="flex items-center shrink-0">
                    <AlertCircle className="w-5 h-5 text-amber-300 animate-in fade-in" />
                  </span>
                ) : null}
              </div>
            </div>
            {emailTouched && email.trim().length > 0 && !isEmailFormatValid && (
              <p className="text-[11px] text-amber-300 pt-0.5">
                Please enter a valid email format (e.g. name@domain.com)
              </p>
            )}
          </div>

          {/* Password Underline Field matching Image 1 */}
          <div className="space-y-1">
            <div className="relative border-b-2 border-white/70 focus-within:border-white transition-all py-2">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-white/90 shrink-0" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  onKeyDown={handlePasswordKeyDown}
                  onKeyUp={handlePasswordKeyUp}
                  placeholder="Password"
                  className="w-full bg-transparent border-none text-white placeholder-white/80 focus:outline-none text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Real-time Caps Lock warning banner */}
            {capsLockOn && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/30 border border-amber-300/40 text-amber-100 text-xs backdrop-blur-md animate-in fade-in duration-200 mt-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span><strong>Caps Lock is ON</strong> — check your capitalization.</span>
              </div>
            )}
          </div>

          {/* Remember Me & Forget password Row matching Image 1 */}
          <div className="flex items-center justify-between text-sm text-white/95 pt-2 pb-1">
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-white/60 bg-white/20 text-white focus:ring-0 cursor-pointer accent-white"
              />
              <span className="font-medium text-xs sm:text-sm">Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => setForgotModalOpen(true)}
              className="text-white/95 hover:text-white hover:underline text-xs sm:text-sm font-medium cursor-pointer"
            >
              Forget password?
            </button>
          </div>

          {/* Pure White Submit Button matching Image 1 */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-lg font-bold text-base text-gray-900 bg-white hover:bg-white/90 active:scale-[0.99] shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-4"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <span>Login</span>
            )}
          </button>
        </form>

        {/* Register prompt with Yellow Highlight matching Image 1 */}
        <div className="text-center mt-6 text-sm text-white/95">
          Don&apos;t have an account ?{' '}
          <Link
            to="/signup"
            className="font-bold text-amber-300 hover:text-amber-200 hover:underline transition-colors ml-1"
          >
            Register
          </Link>
        </div>

        {/* Enterprise Security Footer */}
        <div className="mt-6 pt-3 border-t border-white/20 flex items-center justify-center gap-2 text-[11px] text-white/70">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
          <span>Encrypted TLS 1.3 • Multi-tenant Identity Verification</span>
        </div>
      </div>




      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-[#1a0836]/90 backdrop-blur-2xl rounded-3xl p-8 border border-white/20 shadow-2xl text-left space-y-6">
            <div className="flex items-center justify-between text-white">
              <h3 className="text-xl font-bold tracking-wide">Reset Password</h3>
              <button onClick={() => { setForgotModalOpen(false); setForgotSent(false); setForgotError(''); }} className="text-white/60 hover:text-white text-2xl font-bold leading-none">&times;</button>
            </div>

            {forgotSent ? (
              <div className="space-y-4 text-center py-4 text-white">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h4 className="font-bold text-lg">Check Your Email</h4>
                <p className="text-sm text-white/80">
                  If an account exists, secure reset instructions have been sent to your email address.
                </p>
                <button
                  onClick={() => { setForgotModalOpen(false); setForgotSent(false); }}
                  className="w-full py-3 mt-4 rounded-full font-bold text-sm text-purple-900 bg-white hover:bg-slate-100 transition-colors"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-5">
                <p className="text-sm text-white/80">Enter your corporate email address to receive a secure password reset link.</p>
                {forgotError && (
                  <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}
                <input
                  type="email" required value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-5 py-3.5 rounded-full bg-black/20 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:border-white/50 focus:bg-black/40 transition-all text-sm"
                />
                <div className="flex gap-3 justify-end pt-2">
                  <button type="button" onClick={() => setForgotModalOpen(false)} className="px-6 py-2.5 rounded-full text-sm font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors">Cancel</button>
                  <button type="submit" disabled={isForgotLoading} className="px-6 py-2.5 rounded-full text-sm font-bold text-purple-900 bg-white hover:bg-slate-100 transition-colors disabled:opacity-50">
                    {isForgotLoading ? 'Sending...' : 'Send Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reset Password Modal (When token is provided in URL) */}
      {resetToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-[#1a0836]/90 backdrop-blur-2xl rounded-3xl p-8 border border-white/20 shadow-2xl text-left space-y-6">
            <div className="flex items-center justify-between text-white">
              <h3 className="text-xl font-bold tracking-wide">Set New Password</h3>
              <button onClick={() => setResetToken(null)} className="text-white/60 hover:text-white text-2xl font-bold leading-none">&times;</button>
            </div>

            {resetSuccess ? (
              <div className="space-y-4 text-center py-4 text-white">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h4 className="font-bold text-lg">Password Reset Complete</h4>
                <p className="text-sm text-white/80">
                  Your password has been securely updated. You can now log in with your new password.
                </p>
                <button
                  onClick={() => { setResetToken(null); navigate('/login'); }}
                  className="w-full py-3 mt-4 rounded-full font-bold text-sm text-purple-900 bg-white hover:bg-slate-100 transition-colors"
                >
                  Proceed to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <p className="text-sm text-white/80">Enter your new secure password (minimum 8 characters).</p>
                {resetError && (
                  <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}
                <div>
                  <label className="text-xs text-white/70 mb-1 block">New Password</label>
                  <input
                    type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-5 py-3 rounded-full bg-black/20 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:border-white/50 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/70 mb-1 block">Confirm Password</label>
                  <input
                    type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full px-5 py-3 rounded-full bg-black/20 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:border-white/50 text-sm"
                  />
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <button type="button" onClick={() => setResetToken(null)} className="px-6 py-2.5 rounded-full text-sm font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors">Cancel</button>
                  <button type="submit" disabled={isResetLoading} className="px-6 py-2.5 rounded-full text-sm font-bold text-purple-900 bg-white hover:bg-slate-100 transition-colors disabled:opacity-50">
                    {isResetLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
