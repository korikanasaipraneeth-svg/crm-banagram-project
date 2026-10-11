import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
  Building2,
  Globe,
  Calendar
} from 'lucide-react';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();

  // Extract pre-filled query params if redirected from Google OAuth or email link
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
    <div className="min-h-screen flex flex-col justify-center items-center relative selection:bg-purple-500 selection:text-white overflow-hidden bg-[#12002b]">
      {/* Animative background image */}
      <div 
        className="absolute inset-0 z-0 animate-[pulse_20s_ease-in-out_infinite] scale-110"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2560&q=80')",
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      {/* Fallback gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-900/40 via-purple-900/60 to-[#12002b]/90 z-0" />
      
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
            to="/login"
            className="px-4 py-2 rounded-full text-xs font-semibold text-white border border-white/20 hover:bg-white/10 transition-all flex items-center gap-1.5 backdrop-blur-md"
          >
            <span className="hidden sm:inline">Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Glassmorphic Sign Up Card */}
      <div className="relative z-10 w-full max-w-lg p-8 sm:p-10 rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_0_40px_rgba(168,85,247,0.2)] hover:shadow-[0_15px_60px_rgba(192,132,252,0.4)] transition-all duration-500 ease-out my-20 max-h-[88vh] overflow-y-auto custom-scrollbar">
        
        <h1 className="text-3xl font-extrabold text-white text-center mb-8 tracking-wide drop-shadow-sm font-heading">
          Register
        </h1>

        {errorMsg && (
          <div className="mb-6 p-3 rounded-2xl bg-rose-500/20 backdrop-blur-md border border-rose-500/50 flex items-start gap-3 text-xs text-rose-100 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
            <span className="flex-1 font-medium">{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg('')} className="hover:text-white font-bold">&times;</button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* First & Last Name Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative group">
              <input
                type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First Name"
                className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm"
              />
            </div>
            <div className="relative group">
              <input
                type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last Name"
                className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm"
              />
            </div>
          </div>

          {/* Company Name */}
          <div className="relative group">
            <input
              type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name"
              className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-12"
            />
            <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none text-white/70 group-focus-within:text-white transition-all">
              <Building2 className="w-4 h-4" />
            </div>
          </div>

          {/* Domain Name & Establishment Date Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Domain Name */}
            <div className="relative group">
              <input
                type="text" required value={domainName} onChange={(e) => setDomainName(e.target.value)} placeholder="Domain (e.g. acme.com)"
                className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-12"
              />
              <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none text-white/70 group-focus-within:text-white transition-all">
                <Globe className="w-4 h-4" />
              </div>
            </div>

            {/* Establishment Date */}
            <div className="relative group">
              <input
                type="date" required value={establishmentDate} onChange={(e) => setEstablishmentDate(e.target.value)} placeholder="Establishment Date"
                title="Company Establishment Date"
                className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-10 [color-scheme:dark]"
              />
              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-white/70 group-focus-within:text-white transition-all">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Email */}
          <div className="relative group">
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Corporate Email"
              className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-12"
            />
            <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none text-white/70 group-focus-within:text-white transition-all">
              <Mail className="w-4 h-4" />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <div className="relative group">
              <input
                type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password"
                className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-12"
              />
              <button
                type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-5 flex items-center text-white/70 hover:text-white focus:text-white transition-all cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </button>
            </div>
            {password && (
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mt-2 mx-1 shadow-[0_0_5px_rgba(255,255,255,0.2)]">
                <div className={`h-full transition-all duration-300 ${getStrengthBarColor()}`} style={{ width: `${(strengthScore / 5) * 100}%` }} />
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="relative group">
            <input
              type={showConfirmPassword ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm Password"
              className="w-full px-5 py-3.5 rounded-full bg-transparent border border-white/30 text-white placeholder-white/70 focus:outline-none focus:border-white focus:bg-white/10 focus:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all duration-300 text-sm pr-12"
            />
            <button
              type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 pr-5 flex items-center text-white/70 hover:text-white focus:text-white transition-all cursor-pointer"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </button>
          </div>

          {/* Password Requirements Checklist */}
          {password && (
            <div className="p-4 rounded-2xl bg-black/20 border border-white/10 text-left space-y-2 animate-in fade-in duration-300">
              <div className="grid grid-cols-2 gap-2 text-[10px] text-white/70">
                <div className={`flex items-center gap-1.5 ${criteria.minLength ? 'text-emerald-400 font-semibold' : ''}`}>
                  {criteria.minLength ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 flex items-center justify-center">•</span>}
                  <span>8+ characters</span>
                </div>
                <div className={`flex items-center gap-1.5 ${criteria.hasUpper ? 'text-emerald-400 font-semibold' : ''}`}>
                  {criteria.hasUpper ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 flex items-center justify-center">•</span>}
                  <span>Uppercase</span>
                </div>
                <div className={`flex items-center gap-1.5 ${criteria.hasLower ? 'text-emerald-400 font-semibold' : ''}`}>
                  {criteria.hasLower ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 flex items-center justify-center">•</span>}
                  <span>Lowercase</span>
                </div>
                <div className={`flex items-center gap-1.5 ${criteria.hasNumber ? 'text-emerald-400 font-semibold' : ''}`}>
                  {criteria.hasNumber ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 flex items-center justify-center">•</span>}
                  <span>Number</span>
                </div>
                <div className={`flex items-center gap-1.5 ${criteria.hasSpecial ? 'text-emerald-400 font-semibold' : ''}`}>
                  {criteria.hasSpecial ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 flex items-center justify-center">•</span>}
                  <span>Special char</span>
                </div>
                <div className={`flex items-center gap-1.5 ${criteria.passwordsMatch ? 'text-emerald-400 font-semibold' : ''}`}>
                  {criteria.passwordsMatch ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 flex items-center justify-center">•</span>}
                  <span>Passwords match</span>
                </div>
              </div>
            </div>
          )}

          {/* Terms Checkbox */}
          <div className="px-1 text-sm text-white/90">
            <label className="flex items-start gap-2.5 cursor-pointer group">
              <input
                type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded-sm border-white/40 bg-white/20 text-purple-600 focus:ring-purple-500 transition-all cursor-pointer shrink-0"
              />
              <span className="text-[11px] text-white/70 leading-tight group-hover:text-white transition-all">
                I agree to the ARSP CRM{' '}
                <span className="text-white font-semibold hover:underline underline-offset-2">Master Services Agreement</span>{' '}
                and <span className="text-white font-semibold hover:underline underline-offset-2">Privacy Policy</span>.
              </span>
            </label>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isLoading || !allCriteriaMet || !agreeTerms || !companyName.trim() || !domainName.trim() || !establishmentDate}
            className="w-full py-3.5 mt-4 rounded-full font-bold text-sm text-purple-950 bg-white hover:bg-purple-50 hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-purple-900 border-t-transparent rounded-full animate-spin" />
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-white/90">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-white hover:underline underline-offset-4">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
