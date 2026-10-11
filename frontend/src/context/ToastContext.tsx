import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  title?: string;
}

export interface ToastContextValue {
  showToast: (message: string, type?: ToastType, title?: string, durationMs?: number) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

// Standalone global emitter for external use without React hooks
let globalToastEmitter: ((msg: string, type: ToastType, title?: string) => void) | null = null;

export const appToast = {
  success: (msg: string, title?: string) => globalToastEmitter?.(msg, 'success', title),
  error: (msg: string, title?: string) => globalToastEmitter?.(msg, 'error', title),
  warning: (msg: string, title?: string) => globalToastEmitter?.(msg, 'warning', title),
  info: (msg: string, title?: string) => globalToastEmitter?.(msg, 'info', title),
  show: (msg: string, type: ToastType = 'info', title?: string) => globalToastEmitter?.(msg, type, title),
};

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', title?: string, durationMs = 4500) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const newToast: ToastItem = { id, message, type, title };
      setToasts((prev) => [...prev.slice(-4), newToast]); // Keep maximum 5 active toasts

      if (durationMs > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, durationMs);
      }
    },
    [dismissToast]
  );

  const success = useCallback((msg: string, title?: string) => showToast(msg, 'success', title), [showToast]);
  const error = useCallback((msg: string, title?: string) => showToast(msg, 'error', title), [showToast]);
  const warning = useCallback((msg: string, title?: string) => showToast(msg, 'warning', title), [showToast]);
  const info = useCallback((msg: string, title?: string) => showToast(msg, 'info', title), [showToast]);

  // Connect global toast emitter
  useEffect(() => {
    globalToastEmitter = (msg, type, title) => showToast(msg, type, title);
    return () => {
      globalToastEmitter = null;
    };
  }, [showToast]);

  // Intercept window.alert in production to eliminate blocking modals
  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (message?: any) => {
      const text = String(message ?? '');
      // If error-like message, display as error toast, else info
      const isError = text.toLowerCase().includes('error') || text.toLowerCase().includes('failed');
      showToast(text, isError ? 'error' : 'info', isError ? 'Operation Notice' : undefined);
    };

    return () => {
      window.alert = originalAlert;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info, dismissToast }}>
      {children}
      {/* Toast Notification Container */}
      <div
        aria-live="polite"
        className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((t) => {
          const isSuccess = t.type === 'success';
          const isError = t.type === 'error';
          const isWarning = t.type === 'warning';

          return (
            <div
              key={t.id}
              role={isError ? 'alert' : 'status'}
              className={`pointer-events-auto rounded-2xl p-4 shadow-xl border backdrop-blur-md flex items-start gap-3 transition-all transform animate-in slide-in-from-top-2 fade-in duration-200 ${
                isSuccess
                  ? 'bg-emerald-50/95 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                  : isError
                  ? 'bg-rose-50/95 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100'
                  : isWarning
                  ? 'bg-amber-50/95 dark:bg-amber-950/90 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100'
                  : 'bg-white/95 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {isSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                {isError && <AlertCircle className="w-5 h-5 text-rose-500" />}
                {isWarning && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                {!isSuccess && !isError && !isWarning && <Info className="w-5 h-5 text-indigo-500" />}
              </div>

              <div className="flex-1 text-xs">
                {t.title && <div className="font-bold mb-0.5">{t.title}</div>}
                <div className="font-medium leading-relaxed">{t.message}</div>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) {
    // Graceful fallback for non-context callers
    return {
      showToast: (msg, type = 'info') => appToast.show(msg, type),
      success: (msg) => appToast.success(msg),
      error: (msg) => appToast.error(msg),
      warning: (msg) => appToast.warning(msg),
      info: (msg) => appToast.info(msg),
      dismissToast: () => {},
    };
  }
  return context;
};
