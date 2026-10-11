import React, { useState, useEffect } from 'react';
import { Users, X, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { departmentApi } from '../../services/departmentApi';

export interface AssignLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  stage: string;
  deptName: string;
  tenantId: string;
  onAssigned: () => void;
}

export const AssignLeadModal: React.FC<AssignLeadModalProps> = ({
  isOpen,
  onClose,
  stage,
  deptName,
  tenantId,
  onAssigned
}) => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [leadName, setLeadName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      departmentApi.getEmployees({}, deptName, tenantId).then(res => {
        setEmployees(res.data || []);
      }).catch(() => {
        // Handle silently
      });
    }
  }, [isOpen, deptName, tenantId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !leadName) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await departmentApi.assignLead({ leadName, employeeId, stage }, deptName, tenantId);
      onAssigned();
      onClose();
      setLeadName('');
      setEmployeeId('');
    } catch (err: any) {
      setError(err.message || 'Failed to assign lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-blue" />
            Assign Lead — {stage}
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
            <label className="font-semibold text-slate-700 dark:text-slate-300">Lead / Prospect Name <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              disabled={isSubmitting}
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Assign To <span className="text-rose-500">*</span></label>
            <select
              required
              disabled={isSubmitting || employees.length === 0}
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
            >
              <option value="" disabled>Select eligible employee...</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} — {emp.designation}
                </option>
              ))}
            </select>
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
              disabled={isSubmitting || !employeeId || !leadName}
              className="bg-brand-blue hover:bg-blue-600 text-white min-w-[120px] justify-center"
            >
              {isSubmitting ? 'Assigning...' : 'Assign Lead'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
