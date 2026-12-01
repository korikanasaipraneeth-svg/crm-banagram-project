import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, ArrowLeft, RefreshCw, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';

export interface EmailOtpVerificationProps {
  maskedEmail: string;
  initialExpiresInSeconds: number;
  initialResendCooldownSeconds: number;
  isVerifying: boolean;
  isResending: boolean;
  errorMsg: string;
  infoMsg: string;
  onClearMessages: () => void;
  onVerify: (otp: string) => void;
  onResend: () => void;
  onBackToLogin: () => void;
}

export const EmailOtpVerification: React.FC<EmailOtpVerificationProps> = ({
  maskedEmail,
  initialExpiresInSeconds,
  initialResendCooldownSeconds,
  isVerifying,
  isResending,
  errorMsg,
  infoMsg,
  onClearMessages,
  onVerify,
  onResend,
  onBackToLogin,
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [expiresLeft, setExpiresLeft] = useState<number>(initialExpiresInSeconds);
  const [cooldownLeft, setCooldownLeft] = useState<number>(initialResendCooldownSeconds);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setExpiresLeft(initialExpiresInSeconds);
  }, [initialExpiresInSeconds]);

  useEffect(() => {
    setCooldownLeft(initialResendCooldownSeconds);
  }, [initialResendCooldownSeconds]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setExpiresLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setCooldownLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const otpValue = digits.join('');
  const isComplete = otpValue.length === 6 && /^\d{6}$/.test(otpValue);
  const isExpired = expiresLeft <= 0;

  const handleDigitChange = (index: number, rawVal: string) => {
    onClearMessages();
    const cleaned = rawVal.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setDigits(next);
      const focusIdx = Math.min(5, chars.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    onClearMessages();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((c, idx) => {
      next[idx] = c;
    });
    setDigits(next);
    const focusIdx = Math.min(5, pasted.length);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isComplete && !isExpired && !isVerifying) {
      onVerify(otpValue);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="text-center space-y-1.5">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0073ea]/10 text-[#0073ea]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight font-heading">
          Two-Factor Verification
        </h1>
        <p className="text-xs sm:text-[13px] text-slate-500">
          Enter the 6-digit code sent to{' '}
          <span className="font-semibold text-slate-700">{maskedEmail}</span>
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <span className="flex-1 font-medium">{errorMsg}</span>
        </div>
      )}

      {infoMsg && !errorMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
          <span className="flex-1 font-medium">{infoMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-center gap-2 sm:gap-2.5" role="group" aria-label="Six-digit verification code">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              maxLength={6}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              aria-label={`Verification code digit ${idx + 1}`}
              className="h-12 w-10 sm:h-13 sm:w-11 rounded-xl border border-slate-200 bg-[#F4F6F9] text-center font-mono text-lg font-bold text-slate-900 focus:border-[#0073ea] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0073ea]/20 transition-all"
            />
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
          <span className={`inline-flex items-center gap-1 font-medium ${isExpired ? 'text-rose-600' : 'text-slate-500'}`}>
            <Clock className="w-3.5 h-3.5" />
            {isExpired ? 'Code expired — request a new one' : `Expires in ${formatTime(expiresLeft)}`}
          </span>

          <button
            type="button"
            disabled={cooldownLeft > 0 || isResending}
            onClick={() => {
              setDigits(['', '', '', '', '', '']);
              onResend();
            }}
            className="inline-flex items-center gap-1 font-semibold text-[#0073ea] hover:text-[#005bb5] disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
            {cooldownLeft > 0 ? `Resend in ${cooldownLeft}s` : isResending ? 'Sending...' : 'Resend OTP'}
          </button>
        </div>

        <button
          type="submit"
          disabled={!isComplete || isExpired || isVerifying}
          className="w-full py-3 px-4 rounded-xl text-white font-semibold text-sm shadow-lg shadow-[#0073ea]/25 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: 'linear-gradient(90deg, #021d49 0%, #004599 55%, #0073ea 100%)',
          }}
        >
          {isVerifying ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <span>Verify &amp; Sign In</span>
          )}
        </button>
      </form>

      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Login</span>
        </button>
      </div>
    </div>
  );
};
