import React, { useState } from 'react';
import { Target, X, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { executiveApi } from '../../services/executiveApi';

export interface SetQuotaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQuotaSet: (newQuota: number) => void;
}

export const SetQuotaModal: React.FC<SetQuotaModalProps> = ({
  isOpen,
  onClose,
  onQuotaSet
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [targetType, setTargetType] = useState<'Employee' | 'Team'>('Team');
  const [targetId, setTargetId] = useState('');
  const [period, setPeriod] = useState('Monthly');
  const [metric, setMetric] = useState('Revenue');
  const [quotaValue, setQuotaValue] = useState(1500000);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId || quotaValue <= 0) return;
    setIsSubmitting(true);
    setError(null);

    try {
      await executiveApi.setQuota({
        targetId,
        targetType,
        period,
        metric,
        quotaValue
      });
      onQuotaSet(quotaValue);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to set quota.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-500" />
            Set Performance Quota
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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Target Type</label>
              <select
                disabled={isSubmitting}
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as 'Employee' | 'Team')}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="Team">Department / Team</option>
                <option value="Employee">Individual Employee</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                {targetType === 'Team' ? 'Team Name' : 'Employee ID/Name'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                placeholder={targetType === 'Team' ? 'e.g. Enterprise Sales' : 'e.g. Marcus Sterling'}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Period</label>
              <select
                disabled={isSubmitting}
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annual">Annual</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Metric</label>
              <select
                disabled={isSubmitting}
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="Revenue">Revenue ($)</option>
                <option value="Deals Won">Deals Won (Count)</option>
                <option value="Leads Generated">Leads Generated (Count)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Quota Value <span className="text-rose-500">*</span></label>
            <input
              type="number"
              required
              min="1"
              disabled={isSubmitting}
              value={quotaValue}
              onChange={(e) => setQuotaValue(Number(e.target.value))}
              className="w-full p-2.5 text-lg font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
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
              disabled={isSubmitting || !targetId || quotaValue <= 0}
              className="bg-indigo-500 hover:bg-indigo-600 text-white min-w-[120px] justify-center"
            >
              {isSubmitting ? 'Saving...' : 'Set Quota'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
