import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  X,
  Lock,
  Boxes,
  Zap,
  Check
} from 'lucide-react';
import { Button } from './Button';

export interface VerificationDetailItem {
  label: string;
  value: string | number;
  highlight?: boolean;
}

export interface TwoStepVerificationModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  targetName: string;
  targetType?: string;
  actionType?: 'suspend' | 'deploy' | 'config' | 'ticket' | 'create' | 'custom' | 'delete';
  variant?: 'danger' | 'warning' | 'success' | 'info' | 'primary';
  impactDescription: string;
  details?: VerificationDetailItem[];
  consequences?: string[];
  requireTextConfirmation?: boolean;
  confirmationKeyword?: string;
  confirmButtonText?: string;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const TwoStepVerificationModal: React.FC<TwoStepVerificationModalProps> = ({
  isOpen,
  title,
  subtitle = 'Two-Step Security Verification & Real-Time Impact Assessment',
  targetName,
  targetType = 'Resource',
  actionType = 'custom',
  variant = 'danger',
  impactDescription,
  details = [],
  consequences = [],
  requireTextConfirmation = false,
  confirmationKeyword = 'CONFIRM',
  confirmButtonText = 'Confirm & Execute Action',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [hasAcknowledged, setHasAcknowledged] = useState<boolean>(false);
  const [typedConfirmation, setTypedConfirmation] = useState<string>('');

  // Reset state when opening or closing
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setHasAcknowledged(false);
      setTypedConfirmation('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !isLoading) {
          onCancel();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';
  const isSuccess = variant === 'success';
  const isWarning = variant === 'warning';
  const isInfo = variant === 'info' || variant === 'primary';

  const accentColorClass = isDanger
    ? 'text-rose-600 dark:text-rose-400'
    : isSuccess
    ? 'text-emerald-600 dark:text-emerald-400'
    : isWarning
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-brand-blue dark:text-cyan-400';

  const accentBgClass = isDanger
    ? 'bg-rose-500/10 border-rose-500/20'
    : isSuccess
    ? 'bg-emerald-500/10 border-emerald-500/20'
    : isWarning
    ? 'bg-amber-500/10 border-amber-500/20'
    : 'bg-brand-blue/10 border-brand-blue/20';

  const stepTwoReady = requireTextConfirmation
    ? hasAcknowledged && typedConfirmation.trim().toUpperCase() === confirmationKeyword.toUpperCase()
    : hasAcknowledged;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-in fade-in duration-200"
      onClick={isLoading ? undefined : onCancel}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-2xl p-6 overflow-hidden text-left space-y-5 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Top Glow Accent Bar */}
        <div
          className={`absolute top-0 left-0 right-0 h-1.5 ${
            isDanger
              ? 'bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500'
              : isSuccess
              ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500'
              : isWarning
              ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500'
              : 'bg-gradient-to-r from-brand-blue via-cyan-500 to-indigo-500'
          }`}
        />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl border ${accentBgClass} ${accentColorClass}`}>
              {isDanger && <ShieldAlert className="w-5 h-5 animate-pulse" />}
              {isSuccess && <Zap className="w-5 h-5 text-emerald-500" />}
              {isWarning && <AlertTriangle className="w-5 h-5 text-amber-500" />}
              {isInfo && <Boxes className="w-5 h-5 text-brand-blue dark:text-cyan-400" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                  Step {currentStep} of 2 Verification
                </span>
                <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase border ${accentBgClass} ${accentColorClass}`}>
                  Cross-Verification Guard
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white font-heading mt-0.5">
                {title}
              </h3>
            </div>
          </div>

          {!isLoading && (
            <button
              onClick={onCancel}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Visual Step Progress Bar */}
        <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              currentStep === 1
                ? 'w-1/2 bg-slate-400 dark:bg-slate-500'
                : isDanger
                ? 'w-full bg-rose-500'
                : isSuccess
                ? 'w-full bg-emerald-500'
                : isWarning
                ? 'w-full bg-amber-500'
                : 'w-full bg-brand-blue'
            }`}
          />
        </div>

        {/* STEP 1: Impact & Resource Review */}
        {currentStep === 1 && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            {/* Target Resource Pill */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Target {targetType}
              </span>
              <div className="text-sm font-bold text-slate-900 dark:text-white font-mono break-all">
                {targetName}
              </div>
            </div>

            {/* Impact Explanation */}
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {impactDescription}
            </p>

            {/* Key Resource Details */}
            {details.length > 0 && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                {details.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60"
                  >
                    <span className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
                      {item.label}
                    </span>
                    <span className={`text-xs font-bold font-mono ${item.highlight ? accentColorClass : 'text-slate-800 dark:text-slate-200'}`}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Consequence Bullet Points */}
            {consequences.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  Action Impact Summary:
                </span>
                <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {consequences.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isDanger ? 'bg-rose-500' : 'bg-brand-blue'}`} />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Step 1 Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button
                variant={isDanger ? 'danger' : isSuccess ? 'primary' : 'primary'}
                size="sm"
                onClick={() => setCurrentStep(2)}
                className="flex items-center gap-1.5"
              >
                <span>Continue to Verification</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Cross-Verification & Final Execution */}
        {currentStep === 2 && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            {/* High-Impact Alert Banner */}
            <div className={`p-3.5 rounded-2xl border ${accentBgClass} flex items-start gap-2.5`}>
              <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${accentColorClass}`} />
              <div className="text-xs space-y-0.5">
                <span className={`font-bold block ${accentColorClass}`}>
                  Cross-Verification Required
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Are you sure you want to continue? This operation commits immediately to the database and broadcasts real-time telemetry across active platform sessions.
                </p>
              </div>
            </div>

            {/* Double Verification Checkbox */}
            <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 cursor-pointer select-none hover:bg-slate-100/60 dark:hover:bg-slate-800/40 transition-colors">
              <input
                type="checkbox"
                checked={hasAcknowledged}
                onChange={(e) => setHasAcknowledged(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-brand-blue focus:ring-brand-blue border-slate-300 dark:border-slate-600 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                I have cross-verified the target entity <strong className="font-mono text-slate-900 dark:text-white">"{targetName}"</strong> and explicitly authorize this operation.
              </span>
            </label>

            {/* Optional Typed Keyword Check */}
            {requireTextConfirmation && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Type <span className="font-mono text-rose-500 font-extrabold">{confirmationKeyword}</span> to confirm:
                </label>
                <input
                  type="text"
                  value={typedConfirmation}
                  onChange={(e) => setTypedConfirmation(e.target.value)}
                  placeholder={`Type "${confirmationKeyword}" here...`}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  disabled={isLoading}
                />
              </div>
            )}

            {/* Step 2 Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                disabled={isLoading}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 transition-colors disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Review</span>
              </button>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  variant={isDanger ? 'danger' : isSuccess ? 'primary' : 'primary'}
                  size="sm"
                  disabled={!stepTwoReady || isLoading}
                  onClick={onConfirm}
                  className="flex items-center gap-1.5"
                >
                  {isLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Executing...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{confirmButtonText}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
