import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import {
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AuthBackground } from '../../components/auth/AuthBackground';
import { AuthHeroPanel } from '../../components/auth/AuthHeroPanel';
import { AuthCardNavbar } from '../../components/auth/AuthCardNavbar';
import { EmailOtpVerification } from '../../components/auth/EmailOtpVerification';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, verifyOtp, resendOtp, googleLogin } = useAuth();

  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otpChallenge, setOtpChallenge] = useState<{
    challengeId: string;
    maskedEmail: string;
    expiresInSeconds: number;
    resendCooldownSeconds: number;
  } | null>(null);
  const [otpInfoMsg, setOtpInfoMsg] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);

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
  const rawRedirect = queryParams.get('redirect');
  const redirectTarget = rawRedirect && /^\/(?!\/)/.test(rawRedirect) ? rawRedirect : '/app/apps';

  useEffect(() => {
    const tokenParam = queryParams.get('token') || queryParams.get('resetToken');
    if (tokenParam) {
      setResetToken(tokenParam);
    }
  }, [location.search]);

  // Live Server Health Connectivity Check
  const checkServerHealth = useCallback(async (isManual: boolean = false) => {
    if (isManual || serverStatus === 'offline') {
      setServerStatus('checking');
    }
    const start = performance.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const res = await fetch('/api/health', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const latency = Math.round(performance.now() - start);

      if (res.ok || res.status === 503) {
        setServerStatus('online');
        setServerLatencyMs(latency);
        return;
      }

      try {
        const liveRes = await fetch('/api/health/live', { cache: 'no-store' });
        if (liveRes.ok) {
          setServerStatus('online');
          setServerLatencyMs(Math.round(performance.now() - start));
          return;
        }
      } catch (_) { }

      setServerStatus('offline');
    } catch {
      clearTimeout(timeoutId);
      try {
        const liveRes = await fetch('/api/health/live', { cache: 'no-store' });
        if (liveRes.ok) {
          setServerStatus('online');
          setServerLatencyMs(Math.round(performance.now() - start));
          return;
        }
      } catch (_) { }
      setServerStatus('offline');
    }
  }, [serverStatus]);

  useEffect(() => {
    checkServerHealth(false);
    const interval = setInterval(() => checkServerHealth(false), 20000);
    return () => clearInterval(interval);
  }, [checkServerHealth]);

  const isEmailFormatValid =
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim()) ||
    /^\+?[\d\s\-()]{7,20}$/.test(email.trim());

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
      setErrorMsg('Please enter your work email or mobile number.');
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
      if (res.requiresOtp && res.challengeId) {
        setOtpChallenge({
          challengeId: res.challengeId,
          maskedEmail: res.maskedEmail || email.trim(),
          expiresInSeconds: res.expiresInSeconds || 300,
          resendCooldownSeconds: res.resendCooldownSeconds || 60,
        });
        setOtpInfoMsg('A 6-digit verification code has been sent to your email.');
      } else if (res.success) {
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

  const handleVerifyOtp = async (otp: string) => {
    if (!otpChallenge) return;
    setIsVerifyingOtp(true);
    setErrorMsg('');
    setOtpInfoMsg('');
    try {
      const res = await verifyOtp(otpChallenge.challengeId, otp);
      if (res.success) {
        navigate(redirectTarget);
      } else {
        setErrorMsg(res.error || 'Invalid or expired verification code.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!otpChallenge) return;
    setIsResendingOtp(true);
    setErrorMsg('');
    setOtpInfoMsg('');
    try {
      const res = await resendOtp(otpChallenge.challengeId);
      if (res.success && res.challengeId) {
        setOtpChallenge({
          challengeId: res.challengeId,
          maskedEmail: res.maskedEmail || otpChallenge.maskedEmail,
          expiresInSeconds: res.expiresInSeconds || 300,
          resendCooldownSeconds: res.resendCooldownSeconds || 60,
        });
        setOtpInfoMsg('A fresh 6-digit verification code has been sent.');
      } else {
        setErrorMsg(res.error || 'Unable to resend verification code.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to resend verification code.');
    } finally {
      setIsResendingOtp(false);
    }
  };

  // Handle Google OAuth Redirect Token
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

  // Launch live Google OAuth 2.0 popup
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

    const redirectUri = `${window.location.origin}/login`;
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      clientId
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=token%20id_token&scope=openid%20email%20profile&prompt=select_account&nonce=${Date.now()}`;

    window.location.href = googleAuthUrl;
  };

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
    <div className="min-h-screen flex flex-col justify-between items-center py-6 sm:py-10 px-4 relative font-sans selection:bg-[#0073ea] selection:text-white">
      {/* Clean Geometric Faceted Background */}
      <AuthBackground />

      {/* Main Dual-Pane White Card */}
      <div className="relative z-10 w-full max-w-[940px] bg-white rounded-[28px] shadow-[0_24px_60px_-15px_rgba(11,31,58,0.12),0_4px_16px_-4px_rgba(0,0,0,0.04)] border border-slate-200/80 p-3 sm:p-4 overflow-hidden my-auto grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {/* Left Column: Branded Executive Hero Panel */}
        <AuthHeroPanel variant="login" />

        {/* Right Column: Sign In Form */}
        <div className="p-5 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Top Row: HRX Logo + Live Gateway Status & Right-End Card Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5">
              <div className="flex items-center gap-2 shrink-0">
                <Link to="/" className="shrink-0 group transition-transform duration-200 hover:scale-[1.02]">
                  <img
                    src="/hrx-logo.png"
                    alt="HRX Tech Solutions"
                    className="h-8 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </Link>
                <div
                  title={
                    serverStatus === 'online'
                      ? `Authentication Gateway Live • ${serverLatencyMs ? `${serverLatencyMs}ms` : 'Connected'}`
                      : serverStatus === 'checking'
                        ? 'Connecting to Gateway...'
                        : 'Gateway Offline (Click to retry)'
                  }
                  onClick={() => checkServerHealth(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200/70 text-[10px] font-medium text-slate-500 select-none hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full transition-all ${serverStatus === 'online'
                      ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)] animate-pulse'
                      : serverStatus === 'checking'
                        ? 'bg-amber-400 animate-ping'
                        : 'bg-rose-400'
                      }`}
                  />
                  <span>
                    {serverStatus === 'online' ? 'Live' : serverStatus === 'checking' ? 'Sync' : 'Offline'}
                  </span>
                </div>
              </div>

              <AuthCardNavbar variant="login" />
            </div>

            {otpChallenge ? (
              <EmailOtpVerification
                maskedEmail={otpChallenge.maskedEmail}
                initialExpiresInSeconds={otpChallenge.expiresInSeconds}
                initialResendCooldownSeconds={otpChallenge.resendCooldownSeconds}
                isVerifying={isVerifyingOtp}
                isResending={isResendingOtp}
                errorMsg={errorMsg}
                infoMsg={otpInfoMsg}
                onClearMessages={() => {
                  setErrorMsg('');
                  setOtpInfoMsg('');
                }}
                onVerify={handleVerifyOtp}
                onResend={handleResendOtp}
                onBackToLogin={() => {
                  setOtpChallenge(null);
                  setErrorMsg('');
                  setOtpInfoMsg('');
                }}
              />
            ) : (
            <>
            {/* Centered Heading & Subtitle */}
            <div className="mb-6 text-center">
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight font-heading">
                Welcome Back
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
                Please login to your account
              </p>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in duration-200 shadow-2xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span className="flex-1 font-medium">{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg('')}
                  className="hover:text-rose-900 font-bold leading-none cursor-pointer p-0.5"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
              {/* Email or Mobile Number Input */}
              <div className="space-y-1">
                <div className="relative group">
                  <input
                    id="login-email"
                    name="email"
                    type="text"
                    required
                    autoComplete="username"
                    aria-label="Email address or mobile number"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="Email address or mobile number"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all"
                  />
                  {email.trim().length > 0 && isEmailFormatValid && (
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none animate-in zoom-in-75">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                </div>
                {emailTouched && email.trim().length > 0 && !isEmailFormatValid && (
                  <p className="text-[11px] text-amber-600 pl-1 animate-in fade-in">
                    Please enter a valid email format (e.g. name@domain.com)
                  </p>
                )}
              </div>

              {/* Password Input */}
              <div className="space-y-1">
                <div className="relative group">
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
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Real-time Caps Lock warning banner */}
                {capsLockOn && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] animate-in fade-in">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                    <span><strong>Caps Lock is ON</strong> — check your capitalization.</span>
                  </div>
                )}
              </div>

              {/* Remember Me & Forgot Password Row */}
              <div className="flex items-center justify-between text-xs pt-0.5 pb-1">
                <label className="flex items-center gap-2 cursor-pointer group text-slate-600 select-none">
                  <input
                    type="checkbox"
                    id="remember"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#0073ea] focus:ring-[#0073ea]/20 cursor-pointer accent-[#0073ea]"
                  />
                  <span className="font-normal group-hover:text-slate-900 transition-colors">
                    Remember me
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setForgotModalOpen(true)}
                  className="text-slate-500 hover:text-[#0073ea] hover:underline font-medium cursor-pointer transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {/* Primary Action Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0B1F3A] via-[#0F3468] to-[#0073EA] hover:from-[#0E294D] hover:to-[#0060C4] text-white font-semibold text-sm shadow-lg shadow-blue-900/20 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Login</span>
                )}
              </button>
            </form>
            </>
            )}
          </div>

          {/* Bottom Register Link */}
          <div className="text-center mt-6 pt-4 border-t border-slate-100 text-xs sm:text-[13px] text-slate-500">
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              className="text-[#0073ea] hover:text-[#005bb5] hover:underline font-semibold ml-0.5 transition-colors"
            >
              Signup
            </Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal (Clean 3D White Card Style) */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl p-7 sm:p-8 border border-slate-200 shadow-2xl text-left space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between text-slate-900">
              <h3 className="text-lg font-bold tracking-tight font-heading">Reset Password</h3>
              <button
                type="button"
                onClick={() => {
                  setForgotModalOpen(false);
                  setForgotSent(false);
                  setForgotError('');
                }}
                className="text-slate-400 hover:text-slate-600 text-2xl font-light leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {forgotSent ? (
              <div className="space-y-4 text-center py-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h4 className="font-bold text-base text-slate-900">Check Your Email</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  If an account exists, secure reset instructions have been sent to your email address.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setForgotModalOpen(false);
                    setForgotSent(false);
                  }}
                  className="w-full py-2.5 mt-2 rounded-lg font-semibold text-xs text-white bg-gradient-to-b from-[#0082f6] to-[#006cd9] hover:from-[#0b8bf9] hover:to-[#0062c4] shadow-sm transition-all cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-slate-600">
                  Enter your corporate email address to receive a secure password reset link.
                </p>
                {forgotError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#f8fafc] border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white text-xs shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                />
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isForgotLoading}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-b from-[#0082f6] to-[#006cd9] hover:from-[#0b8bf9] hover:to-[#0062c4] transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                  >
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl p-7 sm:p-8 border border-slate-200 shadow-2xl text-left space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between text-slate-900">
              <h3 className="text-lg font-bold tracking-tight font-heading">Set New Password</h3>
              <button
                type="button"
                onClick={() => setResetToken(null)}
                className="text-slate-400 hover:text-slate-600 text-2xl font-light leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {resetSuccess ? (
              <div className="space-y-4 text-center py-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h4 className="font-bold text-base text-slate-900">Password Reset Complete</h4>
                <p className="text-xs text-slate-600">
                  Your password has been securely updated. You can now log in with your new password.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setResetToken(null);
                    navigate('/login');
                  }}
                  className="w-full py-2.5 mt-2 rounded-lg font-semibold text-xs text-white bg-gradient-to-b from-[#0082f6] to-[#006cd9] hover:from-[#0b8bf9] hover:to-[#0062c4] transition-all shadow-sm cursor-pointer"
                >
                  Proceed to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <p className="text-xs text-slate-600">Enter your new secure password (minimum 8 characters).</p>
                {resetError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}
                <div>
                  <label className="text-xs text-slate-700 font-medium mb-1 block">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#f8fafc] border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white text-xs shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 font-medium mb-1 block">Confirm Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#f8fafc] border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white text-xs shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setResetToken(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isResetLoading}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-b from-[#0082f6] to-[#006cd9] hover:from-[#0b8bf9] hover:to-[#0062c4] transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                  >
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
