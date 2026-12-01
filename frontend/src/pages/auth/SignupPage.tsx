import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Check,
  Building2,
  Globe,
  Calendar,
  Mail,
} from 'lucide-react';
import { AuthBackground } from '../../components/auth/AuthBackground';
import { AuthHeroPanel } from '../../components/auth/AuthHeroPanel';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();

  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const initialEmail = queryParams.get('email') || '';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [domainName, setDomainName] = useState('');
  const [establishmentDate, setEstablishmentDate] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  // Password criteria evaluations
  const criteria = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
      passwordsMatch: password.length > 0 && password === confirmPassword,
    };
  }, [password, confirmPassword]);

  // Overall strength score (0 to 5)
  const strengthScore = useMemo(() => {
    let score = 0;
    if (criteria.minLength) score += 1;
    if (criteria.hasUpper) score += 1;
    if (criteria.hasLower) score += 1;
    if (criteria.hasNumber) score += 1;
    if (criteria.hasSpecial) score += 1;
    return score;
  }, [criteria]);

  const allCriteriaMet =
    criteria.minLength &&
    criteria.hasUpper &&
    criteria.hasLower &&
    criteria.hasNumber &&
    criteria.hasSpecial &&
    criteria.passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!companyName.trim()) {
      setErrorMsg('Please enter your company name.');
      return;
    }
    if (!domainName.trim()) {
      setErrorMsg('Please enter your company domain name.');
      return;
    }
    if (!establishmentDate) {
      setErrorMsg('Please select your company establishment date.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please provide a valid corporate email address.');
      return;
    }
    if (!allCriteriaMet) {
      setErrorMsg('Please ensure all password criteria are satisfied and passwords match.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('You must agree to the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        companyName: companyName.trim(),
        domainName: domainName.trim(),
        establishmentDate,
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.success) {
        navigate('/app/dashboard');
      } else {
        setErrorMsg(res.error || 'Registration failed. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during registration.');
    } finally {
      setIsLoading(false);
    }
  };

  const getStrengthBarColor = () => {
    if (strengthScore <= 2) return 'bg-rose-500';
    if (strengthScore <= 3) return 'bg-amber-500';
    if (strengthScore <= 4) return 'bg-blue-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="min-h-screen flex flex-col justify-between items-center py-6 sm:py-10 px-4 relative font-sans selection:bg-[#0073ea] selection:text-white">
      {/* Clean Geometric Faceted Background */}
      <AuthBackground />

      {/* Main Dual-Pane White Card */}
      <div className="relative z-10 w-full max-w-[1000px] bg-white rounded-[28px] shadow-[0_24px_60px_-15px_rgba(11,31,58,0.12),0_4px_16px_-4px_rgba(0,0,0,0.04)] border border-slate-200/80 p-3 sm:p-4 overflow-hidden my-auto grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
        {/* Left Column: Branded Executive Hero Panel (5 cols on md) */}
        <div className="hidden md:flex md:col-span-5">
          <AuthHeroPanel variant="signup" />
        </div>

        {/* Right Column: Sign Up Form (7 cols on md) */}
        <div className="md:col-span-7 p-5 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Top Row: HRX Logo & Trial Pill */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <Link to="/" className="shrink-0 group">
                <img
                  src="/hrx-logo.png"
                  alt="HRX Tech Solutions"
                  className="h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </Link>
              <span className="text-[11px] font-medium text-slate-500 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-full select-none whitespace-nowrap">
                30-day Free Enterprise Trial
              </span>
            </div>

            {/* Centered Heading & Subtitle */}
            <div className="mb-5 text-center">
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight font-heading">
                Create Account
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
                to access CRM and set up your organization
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
            <form onSubmit={handleSubmit} className="space-y-3 text-left">

              {/* First & Last Name Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First Name"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last Name"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                </div>
              </div>

              {/* Company Name & Domain Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company Name"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={domainName}
                    onChange={(e) => setDomainName(e.target.value)}
                    placeholder="Domain (e.g. acme.com)"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {/* Corporate Email & Establishment Date Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Corporate Email"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="date"
                    required
                    value={establishmentDate}
                    onChange={(e) => setEstablishmentDate(e.target.value)}
                    title="Company Establishment Date"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {/* Password & Confirm Password Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="w-full bg-[#F4F6F9] border border-slate-200/70 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0073ea] focus:bg-white focus:ring-2 focus:ring-[#0073ea]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Password Strength Indicator & Checklist */}
              {password && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-1.5 animate-in fade-in duration-200 shadow-2xs">
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden shadow-inner">
                    <div
                      className={`h-full transition-all duration-300 ${getStrengthBarColor()}`}
                      style={{ width: `${(strengthScore / 5) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[10px] text-slate-500 pt-0.5">
                    <div className={`flex items-center gap-1 ${criteria.minLength ? 'text-emerald-600 font-semibold' : ''}`}>
                      {criteria.minLength ? <Check className="w-3 h-3 text-emerald-500" /> : <span>•</span>}
                      <span>8+ chars</span>
                    </div>
                    <div className={`flex items-center gap-1 ${criteria.hasUpper ? 'text-emerald-600 font-semibold' : ''}`}>
                      {criteria.hasUpper ? <Check className="w-3 h-3 text-emerald-500" /> : <span>•</span>}
                      <span>Uppercase</span>
                    </div>
                    <div className={`flex items-center gap-1 ${criteria.hasLower ? 'text-emerald-600 font-semibold' : ''}`}>
                      {criteria.hasLower ? <Check className="w-3 h-3 text-emerald-500" /> : <span>•</span>}
                      <span>Lowercase</span>
                    </div>
                    <div className={`flex items-center gap-1 ${criteria.hasNumber ? 'text-emerald-600 font-semibold' : ''}`}>
                      {criteria.hasNumber ? <Check className="w-3 h-3 text-emerald-500" /> : <span>•</span>}
                      <span>Number</span>
                    </div>
                    <div className={`flex items-center gap-1 ${criteria.hasSpecial ? 'text-emerald-600 font-semibold' : ''}`}>
                      {criteria.hasSpecial ? <Check className="w-3 h-3 text-emerald-500" /> : <span>•</span>}
                      <span>Special char</span>
                    </div>
                    <div className={`flex items-center gap-1 ${criteria.passwordsMatch ? 'text-emerald-600 font-semibold' : ''}`}>
                      {criteria.passwordsMatch ? <Check className="w-3 h-3 text-emerald-500" /> : <span>•</span>}
                      <span>Match</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Terms Checkbox */}
              <div className="pt-1 text-xs text-slate-600">
                <label className="flex items-start gap-2 cursor-pointer group select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0073ea] focus:ring-[#0073ea]/20 cursor-pointer accent-[#0073ea] shrink-0"
                  />
                  <span className="text-[11px] leading-tight text-slate-500 group-hover:text-slate-700 transition-colors">
                    I agree to the Tenant CRM{' '}
                    <span className="text-[#0073ea] font-medium hover:underline">Master Services Agreement</span>{' '}
                    and <span className="text-[#0073ea] font-medium hover:underline">Privacy Policy</span>.
                  </span>
                </label>
              </div>

              {/* Primary Submit Button */}
              <button
                type="submit"
                disabled={isLoading || !allCriteriaMet || !agreeTerms || !companyName.trim() || !domainName.trim() || !establishmentDate}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0B1F3A] via-[#0F3468] to-[#0073EA] hover:from-[#0E294D] hover:to-[#0060C4] text-white font-semibold text-sm shadow-lg shadow-blue-900/20 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <span>Create Account</span>
                )}
              </button>
            </form>

            {/* Minimalist Divider */}
            <div className="relative my-4 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[11px] font-medium text-slate-400 shrink-0 select-none whitespace-nowrap">
                Or Sign up with
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            {/* Sign up with Google Button (No Facebook) */}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2.5 shadow-2xs hover:shadow-sm hover:border-slate-300 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              <span>Google</span>
            </button>
          </div>

          {/* Bottom Login Link */}
          <div className="text-center mt-5 pt-3 border-t border-slate-100 text-xs sm:text-[13px] text-slate-500">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-[#0073ea] hover:text-[#005bb5] hover:underline font-semibold ml-0.5 transition-colors"
            >
              Sign in now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
