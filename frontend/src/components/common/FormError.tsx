import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';

export interface FieldErrorTextProps {
  error?: string | null;
  className?: string;
  id?: string;
}

/**
 * Standard inline field-level error presentation.
 * Displays directly beneath inputs with an accessible alert role and clear visual styling.
 */
export const FieldErrorText: React.FC<FieldErrorTextProps> = ({ error, className = '', id }) => {
  if (!error) return null;

  return (
    <p
      id={id}
      role="alert"
      className={`flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 mt-1.5 animate-in fade-in slide-in-from-top-1 duration-200 ${className}`}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
      <span>{error}</span>
    </p>
  );
};

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}

/**
 * Reusable wrapper for form inputs that standardizes labels, required indicators, hints, and inline error presentation.
 */
export const FormField: React.FC<FormFieldProps> = ({
  label,
  required = false,
  error,
  hint,
  children,
  className = '',
  htmlFor,
}) => {
  return (
    <div className={`space-y-1 text-left ${className}`}>
      <div className="flex items-center justify-between">
        <label htmlFor={htmlFor} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label} {required && <span className="text-rose-500 font-bold ml-0.5">*</span>}
        </label>
        {hint && <span className="text-[10px] text-slate-400 font-normal">{hint}</span>}
      </div>

      <div className="relative">
        {children}
      </div>

      <FieldErrorText error={error} />
    </div>
  );
};

export interface FormErrorBannerProps {
  title?: string;
  message?: string | null;
  errors?: string[] | Record<string, string>;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Form-level error presentation banner.
 * Replaces intrusive window.alert() popups with structured, accessible error summaries.
 */
export const FormErrorBanner: React.FC<FormErrorBannerProps> = ({
  title = 'Please correct the errors before submitting',
  message,
  errors,
  onDismiss,
  className = '',
}) => {
  if (!message && (!errors || (Array.isArray(errors) ? errors.length === 0 : Object.keys(errors).length === 0))) {
    return null;
  }

  const errorList: string[] = Array.isArray(errors)
    ? errors
    : errors
    ? Object.values(errors).filter(Boolean)
    : [];

  return (
    <div
      role="alert"
      className={`p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200 text-xs shadow-sm flex items-start justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200 ${className}`}
    >
      <div className="flex items-start gap-2.5 flex-1 text-left">
        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <div className="font-bold text-rose-800 dark:text-rose-300">{title}</div>
          {message && <p className="text-rose-700 dark:text-rose-300/90 leading-relaxed">{message}</p>}
          {errorList.length > 0 && (
            <ul className="list-disc list-inside space-y-0.5 pt-1 text-[11px] text-rose-700 dark:text-rose-300">
              {errorList.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 transition-colors p-1 rounded-lg"
          aria-label="Dismiss error notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
