import React, { useState } from 'react';
import { DollarSign, X, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { orgAdminApi } from '../../services/orgAdminApi';

export interface RunPayrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPayrollRun: () => void;
  tenantId: string;
}

export const RunPayrollModal: React.FC<RunPayrollModalProps> = ({
  isOpen,
  onClose,
  onPayrollRun,
  tenantId
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [period, setPeriod] = useState('2026-Q3');
  const [employeesRaw, setEmployeesRaw] = useState('All Active Employees');
  const [generatePayslips, setGeneratePayslips] = useState(true);
  const [includeBonuses, setIncludeBonuses] = useState(true);
  const [executePayment, setExecutePayment] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const employees = employeesRaw === 'All Active Employees' ? ['ALL'] : employeesRaw.split(',').map(e => e.trim());

    try {
      await orgAdminApi.runPayroll({
        period,
        employees,
        generatePayslips,
        includeBonuses,
        executePayment
      }, tenantId);
      
      onPayrollRun();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to process payroll.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            Process Payroll & Commissions
          </h2>
          <button 
            onClick={() => !isSubmitting && onClose()}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm text-left">
          {error && (
            <div className="p-3 text-xs bg-red-50 text-red-600 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Target Period <span className="text-rose-500">*</span></label>
              <select
                disabled={isSubmitting}
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                <option value="2026-Q3">2026 Q3 (Current)</option>
                <option value="2026-Q2">2026 Q2</option>
                <option value="2026-Q1">2026 Q1</option>
                <option value="2026-10">October 2026</option>
                <option value="2026-09">September 2026</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Target Employees <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={employeesRaw}
                onChange={(e) => setEmployeesRaw(e.target.value)}
                placeholder="e.g. All Active Employees or EMP-01, EMP-02"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                disabled={isSubmitting}
                checked={generatePayslips}
                onChange={(e) => setGeneratePayslips(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-slate-700 dark:text-slate-300">Generate PDF Payslips & Statements</span>
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                disabled={isSubmitting}
                checked={includeBonuses}
                onChange={(e) => setIncludeBonuses(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-slate-700 dark:text-slate-300">Include Quarterly Bonuses & Variable Compensation</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-rose-50 dark:bg-rose-900/10 rounded-xl border border-rose-100 dark:border-rose-900/30">
              <input
                type="checkbox"
                disabled={isSubmitting}
                checked={executePayment}
                onChange={(e) => setExecutePayment(e.target.checked)}
                className="w-4 h-4 text-rose-600 rounded border-rose-300 focus:ring-rose-500"
              />
              <div className="flex flex-col">
                <span className="text-rose-700 dark:text-rose-400 font-semibold">Execute Direct Deposit via Gateway</span>
                <span className="text-rose-600/70 dark:text-rose-500/70 text-xs">Checking this will trigger live bank transfers. Leave unchecked to generate a preview calculation report only.</span>
              </div>
            </label>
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
              disabled={isSubmitting || !period || !employeesRaw}
              className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[140px] justify-center"
            >
              {isSubmitting ? 'Processing...' : (executePayment ? 'Run Live Payroll' : 'Generate Preview')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
