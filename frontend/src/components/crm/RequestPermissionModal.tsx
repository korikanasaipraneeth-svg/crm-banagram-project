import React, { useState } from 'react';
import { ShieldCheck, X, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { executiveApi } from '../../services/executiveApi';

export interface RequestPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequestSubmitted: () => void;
}

export const RequestPermissionModal: React.FC<RequestPermissionModalProps> = ({
  isOpen,
  onClose,
  onRequestSubmitted
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [requestedPermission, setRequestedPermission] = useState('Approve High-Value Quotes');
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestedPermission || !reason) return;
    setIsSubmitting(true);
    setError(null);

    try {
      await executiveApi.requestPermission({
        requestedPermission,
        reason
      });
      onRequestSubmitted();
      onClose();
      setReason('');
    } catch (err: any) {
      setError(err.message || 'Failed to request permission.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-500" />
            Request Elevated Permission
          </h2>
          <button 
            onClick={() => !isSubmitting && onClose()}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm text-left">
          {error && (
            <div className="p-3 text-xs bg-red-50 text-red-600 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Requested Permission <span className="text-rose-500">*</span></label>
            <select
              disabled={isSubmitting}
              value={requestedPermission}
              onChange={(e) => setRequestedPermission(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              <option value="Approve High-Value Quotes">Approve High-Value Quotes (&gt;$100k)</option>
              <option value="Override Discount Limits">Override Discount Limits (Up to 30%)</option>
              <option value="Bypass SLA Enforcement">Bypass SLA Enforcement</option>
              <option value="Access Regional P&L Data">Access Regional P&L Data</option>
              <option value="Re-assign Deal Ownership">Re-assign Deal Ownership</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Business Justification <span className="text-rose-500">*</span></label>
            <textarea
              required
              rows={4}
              disabled={isSubmitting}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this elevated access is required for your role..."
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 mt-2">
            <Button
              variant="ghost"
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={isSubmitting || !requestedPermission || !reason}
              className="bg-indigo-500 hover:bg-indigo-600 text-white min-w-[120px] justify-center"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
