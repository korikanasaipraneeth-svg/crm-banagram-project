import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import {
  Mail,
  Lock,
  ArrowLeft,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  UserPlus
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, googleLogin } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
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

  // Real-Time Google SSO Authentication Dialog
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [isOauthProcessing, setIsOauthProcessing] = useState(false);

  // No Account Found Modal state
  const [noAccountModal, setNoAccountModal] = useState<{
    isOpen: boolean;
    email: string;
    provider: string;
    message: string;
  }>({
    isOpen: false,
    email: '',
    provider: '',
    message: '',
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

  const handleOAuthSubmit = async (selectedEmail: string) => {
    if (!selectedEmail || !selectedEmail.trim()) return;
    const targetEmail = selectedEmail.trim().toLowerCase();
    
    setIsOauthProcessing(true);
    setErrorMsg('');

    try {
      const res = await googleLogin(targetEmail, 'Google User');
      
      setIsOauthProcessing(false);
      setGoogleModalOpen(false);

      if (res.success && res.accountExists) {
        // Account exists -> Redirect to dashboard
        navigate(redirectTarget);
      } else {
        // Account does NOT exist -> Open in-app popup modal to prompt user to create account
        setNoAccountModal({
          isOpen: true,
          email: targetEmail,
          provider: 'Google',
          message: res.error || 'No existing account found. Create your account',
        });
      }
    } catch (err: any) {
      setIsOauthProcessing(false);
      setGoogleModalOpen(false);
      setErrorMsg(err.message || 'Failed to authenticate with Google.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center relative selection:bg-purple-500 selection:text-white overflow-hidden bg-[#12002b]">
      {/* Animative background image */}
      <div 
        className="absolute inset-0 z-0 animate-[pulse_20s_ease-in-out_infinite] scale-110 opacity-70"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2560&q=80')",
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      {/* Fallback gradient overlay to ensure it's purplish and readable */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-950/70 via-purple-900/80 to-[#12002b]/95 z-0" />
      
      {/* Top Navbar */}
      <header className="absolute top-0 w-full h-20 px-6 sm:px-12 flex items-center justify-between z-30 text-white">
        <Link to="/" className="flex items-center gap-2.5 group hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-sm tracking-wider shadow-sm border border-white/20">
            A
          </div>
          <span className="font-extrabold text-base tracking-tight font-heading">
            ARSP CRM
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="px-4 py-2 rounded-full text-xs font-semibold text-white border border-white/20 hover:bg-white/10 transition-all flex items-center gap-1.5 backdrop-blur-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </Link>
        </div>
      </header>

      {/* Main Glassmorphic Login Card */}
      <div className="relative z-10 w-full max-w-md p-8 sm:p-10 rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_0_40px_rgba(168,85,247,0.2)] hover:shadow-[0_15px_60px_rgba(192,132,252,0.4)] transition-all duration-500 ease-out my-12">
        
        <h1 className="text-3xl font-extrabold text-white text-center mb-8 tracking-wide drop-shadow-sm font-heading">
          Login
        </h1>

        {errorMsg && (
          <div className="mb-6 p-3 rounded-2xl bg-rose-500/20 backdrop-blur-md border border-rose-500/50 flex items-start gap-3 text-xs text-rose-100 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
            <span className="flex-1 font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="hover:text-white font-bold"
            >
              &times;
            </button>
          </div>
        )}

        {/* Continue with Google Button */}
        <div className="mb-4">
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setGoogleModalOpen(true);
            }}
            className="w-full py-3.5 px-4 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-3 backdrop-blur-md shadow-sm hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Quick Demo Role Selector */}
        <div className="mb-6 p-3.5 rounded-2xl bg-black/25 border border-purple-400/30 backdrop-blur-md">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold text-purple-200 uppercase tracking-wider">Demo Quick Access</span>
            <span className="text-[11px] text-white/80">Pass: <code className="bg-purple-950/80 px-1.5 py-0.5 rounded text-amber-300 font-mono font-bold">Password123!</code></span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setEmail('diana.vance@arsp.internal');
                setPassword('Password123!');
                setErrorMsg('');
              }}
              className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium text-left truncate transition-all hover:scale-[1.02] flex items-center justify-between cursor-pointer"
              title="Platform Admin / Super Admin (diana.vance@arsp.internal)"
            >
              <span>Platform Admin</span>
              <span className="text-[10px] text-purple-300">Admin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('arthur.p@acme.com');
                setPassword('Password123!');
                setErrorMsg('');
              }}
              className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium text-left truncate transition-all hover:scale-[1.02] flex items-center justify-between cursor-pointer"
              title="Agency / Org Admin (arthur.p@acme.com)"
            >
              <span>Agency Admin</span>
              <span className="text-[10px] text-purple-300">Admin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('team.lead@acme.com');
                setPassword('Password123!');
                setErrorMsg('');
              }}
              className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium text-left truncate transition-all hover:scale-[1.02] flex items-center justify-between cursor-pointer"
              title="Team Lead (team.lead@acme.com)"
            >
              <span>Team Lead</span>
              <span className="text-[10px] text-purple-300">Lead</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('sales.exec@acme.com');
                setPassword('Password123!');
                setErrorMsg('');
              }}
              className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium text-left truncate transition-all hover:scale-[1.02] flex items-center justify-between cursor-pointer"
              title="Sales Executive / Agent (sales.exec@acme.com)"
            >
              <span>Sales Agent</span>
              <span className="text-[10px] text-purple-300">Agent</span>
            </button>
          </div>
        </div>

        {/* Divider */}
        <div className="relative my-6 flex items-center justify-center">
          <div className="border-t border-white/20 w-full" />
          <span className="bg-[#240a45]/80 backdrop-blur-md px-3 text-xs font-semibold text-white/70 uppercase tracking-widest shrink-0 rounded-full border border-white/10">
            or work email
          </span>
          <div className="border-t border-white/20 w-full" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username / Email */}
          <div className="relative group">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Username or Email"
              className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm"
            />
            <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none text-white/70 group-focus-within:text-white transition-all">
              <Mail className="w-4 h-4" />
            </div>
          </div>

          {/* Password */}
          <div className="relative group">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-5 flex items-center text-white/70 hover:text-white focus:text-white transition-all cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-purple-200/90 px-3 -mt-2">
            Demo account password: <span className="font-mono text-amber-300 font-bold">Password123!</span>
          </p>

          {/* Options */}
          <div className="flex items-center justify-between px-1 text-sm text-white/90">
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded-sm border-white/40 bg-white/20 text-purple-600 focus:ring-purple-500 transition-all cursor-pointer"
              />
              <span className="group-hover:text-white transition-all text-xs sm:text-sm">Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => setForgotModalOpen(true)}
              className="hover:text-white transition-all hover:underline text-xs sm:text-sm"
            >
              Forgot password?
            </button>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 mt-4 rounded-full font-bold text-sm text-purple-950 bg-white hover:bg-purple-50 hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:shadow-[0_0_35px_rgba(255,255,255,0.7)] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-purple-900 border-t-transparent rounded-full animate-spin" />
            ) : (
              'Login'
            )}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-white/90">
          Don&apos;t have an account?{' '}
          <Link
            to="/signup"
            className="font-bold text-white hover:underline underline-offset-4"
          >
            Register
          </Link>
        </div>
      </div>

      {/* Real-Time Google SSO Authentication Dialog */}
      {googleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-[#1a0836]/95 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 border border-purple-500/30 shadow-[0_0_50px_rgba(168,85,247,0.3)] text-left space-y-6 text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <svg className="w-7 h-7 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z"/>
                </svg>
                <div>
                  <h3 className="text-xl font-bold tracking-wide">
                    Sign in with Google
                  </h3>
                  <p className="text-xs text-white/70">
                    Enter your Google account email to authenticate
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setGoogleModalOpen(false)} 
                className="text-white/60 hover:text-white text-2xl font-bold leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Direct Real-Time Google Email Authentication */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (googleEmailInput) {
                  handleOAuthSubmit(googleEmailInput);
                }
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label className="text-xs font-semibold text-purple-200 uppercase tracking-wider">
                  Google Account Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="username@gmail.com"
                  value={googleEmailInput}
                  onChange={(e) => setGoogleEmailInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/20 text-white placeholder-white/50 text-sm focus:outline-none focus:border-purple-400 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isOauthProcessing || !googleEmailInput.trim()}
                className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-sm text-white transition-all disabled:opacity-50 cursor-pointer shadow-lg flex items-center justify-center gap-2"
              >
                {isOauthProcessing ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Continue with Google'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* No Account Found In-App Pop-up Modal (Triggered when authenticated Google email doesn't exist in DB) */}
      {noAccountModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-[#1e0a3c] backdrop-blur-2xl rounded-3xl p-8 border border-purple-500/40 shadow-[0_0_60px_rgba(168,85,247,0.4)] text-left space-y-6">
            <div className="flex items-center gap-3.5 text-amber-400">
              <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/40 shadow-inner">
                <AlertCircle className="w-8 h-8 text-amber-300" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white tracking-wide font-heading">
                  Account Not Found
                </h3>
                <span className="text-xs text-amber-300 font-semibold uppercase tracking-wider">
                  {noAccountModal.provider} Authentication
                </span>
              </div>
            </div>

            <div className="space-y-3 bg-white/5 p-4 rounded-2xl border border-white/10 text-sm text-white/90">
              <p className="font-bold text-purple-200 text-base">
                &quot;{noAccountModal.message}&quot;
              </p>
              <p className="text-xs text-white/80 leading-relaxed">
                There is no registered CRM account associated with <span className="text-amber-300 font-mono font-bold">{noAccountModal.email}</span> in the database. You must create an account first.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setNoAccountModal({ isOpen: false, email: '', provider: '', message: '' });
                  navigate(`/signup?email=${encodeURIComponent(noAccountModal.email)}&provider=${encodeURIComponent(noAccountModal.provider)}`);
                }}
                className="w-full py-4 rounded-full font-extrabold text-sm text-purple-950 bg-white hover:bg-purple-100 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 shadow-[0_0_25px_rgba(255,255,255,0.5)] flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Your Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setNoAccountModal({ isOpen: false, email: '', provider: '', message: '' });
                  setGoogleModalOpen(true);
                }}
                className="w-full py-3 rounded-full font-semibold text-xs text-white/80 hover:text-white bg-white/10 hover:bg-white/20 transition-all border border-white/10 cursor-pointer"
              >
                Try Another Google Account
              </button>
            </div>
          </div>
        </div>
      )}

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
