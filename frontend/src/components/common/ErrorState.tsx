import React, { useState } from 'react';
import { AlertTriangle, RefreshCw, ChevronDown, ChevronUp, Home, ArrowLeft } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  errorDetails?: string | Error | null;
  status?: string | number;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Standardized reusable ErrorState screen and container across ARSP CRM.
 * Provides clear context, status code indication, collapsible technical details,
 * and a high-visibility Retry recovery action.
 */
export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to Load Data',
  message = 'A system or network error occurred while retrieving CRM records. Please try again or contact support if the issue persists.',
  errorDetails,
  status,
  onRetry,
  retryLabel = 'Try Again',
  isRetrying = false,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
  className = '',
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const formattedDetails = errorDetails
    ? typeof errorDetails === 'string'
      ? errorDetails
      : errorDetails.stack || errorDetails.message
    : null;

  return (
    <div
      role="alert"
      className={`rounded-3xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 text-center flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-200 ${
        compact ? 'p-6' : 'p-12 sm:p-16'
      } ${className}`}
    >
      <div
        className={`rounded-2xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4 ${
          compact ? 'w-12 h-12' : 'w-16 h-16'
        }`}
      >
        <AlertTriangle className={compact ? 'w-6 h-6' : 'w-8 h-8'} />
      </div>

      {status && (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-200/70 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 mb-2">
          HTTP {status}
        </span>
      )}

      <h3 className={`font-bold font-heading text-slate-900 dark:text-white ${compact ? 'text-sm' : 'text-lg'}`}>
        {title}
      </h3>

      <p
        className={`text-slate-600 dark:text-slate-300 mt-1.5 max-w-md leading-relaxed ${
          compact ? 'text-xs' : 'text-xs sm:text-sm'
        }`}
      >
        {message}
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
        {onRetry && (
          <Button
            variant="primary"
            size={compact ? 'sm' : 'md'}
            onClick={onRetry}
            disabled={isRetrying}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />}
            className="bg-rose-600 hover:bg-rose-700 text-white shadow-lg hover:shadow-rose-600/25"
          >
            {isRetrying ? 'Retrying...' : retryLabel}
          </Button>
        )}

        {secondaryActionLabel && onSecondaryAction && (
          <Button
            variant="outline"
            size={compact ? 'sm' : 'md'}
            onClick={onSecondaryAction}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            {secondaryActionLabel}
          </Button>
        )}
      </div>

      {/* Technical Details Accordion */}
      {formattedDetails && (
        <div className="mt-5 w-full max-w-lg text-left">
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline mx-auto"
          >
            <span>{showDetails ? 'Hide Diagnostic Details' : 'Show Diagnostic Details'}</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showDetails && (
            <pre className="mt-2.5 p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[10px] leading-relaxed overflow-x-auto max-h-48 border border-slate-800 shadow-inner">
              {formattedDetails}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
