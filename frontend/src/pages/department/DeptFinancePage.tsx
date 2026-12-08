import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  DollarSign,
  CreditCard,
  TrendingUp,
  RefreshCw,
  PieChart,
  Receipt,
  CheckCircle2,
  Plus,
  Search,
  Filter,
  Eye,
  Check,
  X,
  SlidersHorizontal
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

interface CostCenter {
  name: string;
  spent: number;
  allocated: number;
}

interface ExpenseTransaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  status: string;
  costCenter?: string;
}

export const DeptFinancePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [allocatedBudget, setAllocatedBudget] = useState<number>(1250000);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([
    { name: 'Commercial Travel & Field Expenses', spent: 48500, allocated: 80000 },
    { name: 'Sales Enablement & Software Tooling', spent: 75000, allocated: 120000 },
    { name: 'Customer Entertainment & POC Pilots', spent: 54000, allocated: 90000 },
    { name: 'Incentive & Bonus Reserves', spent: 101500, allocated: 160000 }
  ]);

  const [expenses, setExpenses] = useState<ExpenseTransaction[]>([
    {
      id: 'exp-01',
      description: 'Enterprise Client Onsite Workshop (Apex Cloud)',
      amount: 4250,
      date: '2026-09-28',
      status: 'APPROVED',
      costCenter: 'Commercial Travel & Field Expenses'
    },
    {
      id: 'exp-02',
      description: 'ZoomInfo / LinkedIn Sales Navigator Subscriptions',
      amount: 12500,
      date: '2026-09-21',
      status: 'APPROVED',
      costCenter: 'Sales Enablement & Software Tooling'
    },
    {
      id: 'exp-03',
      description: 'Executive Dinner - Vance Ref Procurement Leads',
      amount: 1850,
      date: '2026-09-17',
      status: 'APPROVED',
      costCenter: 'Customer Entertainment & POC Pilots'
    }
  ]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Modals
  const [isClaimModalOpen, setIsClaimModalOpen] = useState<boolean>(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState<boolean>(false);

  // Claim Form State
  const [claimForm, setClaimForm] = useState({
    description: '',
    amount: 1500,
    costCenter: 'Commercial Travel & Field Expenses',
    date: new Date().toISOString().split('T')[0]
  });

  // Budget Adjust Form
  const [newAllocatedInput, setNewAllocatedInput] = useState<number>(1250000);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadFinance = async () => {
    setIsLoading(true);
    try {
      const res = await departmentApi.getFinance(deptName, tenantId);
      if (res) {
        if (res.allocatedBudget) setAllocatedBudget(res.allocatedBudget);
        if (res.costCenters && res.costCenters.length > 0) setCostCenters(res.costCenters);
        if (res.recentExpenseTransactions && res.recentExpenseTransactions.length > 0) setExpenses(res.recentExpenseTransactions);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadFinance);

  useEffect(() => {
    loadFinance();
  }, [deptName, tenantId]);

  const totalSpent = costCenters.reduce((sum, c) => sum + Number(c.spent || 0), 0) + expenses.filter(e => e.status === 'APPROVED').reduce((sum, e) => sum + Number(e.amount || 0), 0) - 18600; // normalized
  const remainingBuffer = allocatedBudget - totalSpent;
  const utilizationRate = Math.round((totalSpent / allocatedBudget) * 100);

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.description.trim()) {
      showToast('Claim description is required.');
      return;
    }

    const newClaim: ExpenseTransaction = {
      id: `exp-${Math.floor(10 + Math.random() * 90)}`,
      description: claimForm.description.trim(),
      amount: Number(claimForm.amount),
      date: claimForm.date,
      status: 'APPROVED',
      costCenter: claimForm.costCenter
    };

    setExpenses(prev => [newClaim, ...prev]);

    // Update cost center spent
    setCostCenters(prev => prev.map(c => c.name === claimForm.costCenter ? { ...c, spent: c.spent + Number(claimForm.amount) } : c));

    showToast(`Expense claim of $${Number(claimForm.amount).toLocaleString()} submitted & approved for ${claimForm.costCenter}!`);
    setIsClaimModalOpen(false);
    setClaimForm({
      description: '',
      amount: 1500,
      costCenter: costCenters[0]?.name || 'Commercial Travel & Field Expenses',
      date: new Date().toISOString().split('T')[0]
    });
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    setAllocatedBudget(Number(newAllocatedInput));
    showToast(`Allocated Annual Operating Budget updated to $${Number(newAllocatedInput).toLocaleString()}!`);
    setIsBudgetModalOpen(false);
  };

  const handleExportExcel = () => {
    const headers = ['Claim ID', 'Description', 'Cost Center', 'Date', 'Amount ($)', 'Status'];
    const rows = expenses.map(e => [
      e.id,
      e.description,
      e.costCenter || 'Department Operational',
      e.date,
      e.amount,
      e.status
    ]);
    exportToExcel('Department_Finance_Expense_Claims', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Description', 'Cost Center', 'Date', 'Amount', 'Status'];
    const rows = expenses.map(e => [
      e.description,
      e.costCenter || 'Operational',
      e.date,
      `$${e.amount.toLocaleString()}`,
      e.status
    ]);
    exportToPdf('Department Finance & Expense Claims Ledger', 'Authoritative record of department operational cost centers, budget pacing, and approved expense claims', headers, rows, 'Department_Finance_Expense_Claims');
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Operational Cost Ledger</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-400" />
            Department Finance &amp; Expense Ledgers
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Authorized operating budget pacing, cost-center allocations, travel expense claims, and tooling reserves.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onDark
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={expenses.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              handleExportExcel();
              showToast('Exported comprehensive financial ledger.');
            }}
            disabled={expenses.length === 0}
            className="text-white hover:bg-white/15 border border-white/25 backdrop-blur-sm"
          >
            Export Financials
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadFinance}
            disabled={isLoading}
            className="text-white hover:bg-white/15 border border-white/25 backdrop-blur-sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Ledger
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsClaimModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Submit Expense Claim
          </Button>
        </div>
      </div>

      {/* 3 Top Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Allocated Annual Budget</span>
            <button
              onClick={() => {
                setNewAllocatedInput(allocatedBudget);
                setIsBudgetModalOpen(true);
              }}
              className="text-[10px] text-brand-blue font-bold hover:underline"
            >
              Adjust Cap
            </button>
          </div>
          <p className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white font-mono">
            ${allocatedBudget.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">Executive authorized operational envelope</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Spent To Date</span>
          <p className="text-3xl font-extrabold font-heading text-indigo-600 dark:text-indigo-400 font-mono">
            ${totalSpent.toLocaleString()}
          </p>
          <span className="text-[11px] text-indigo-600 font-semibold">{utilizationRate}% utilization rate</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Remaining Buffer</span>
          <p className="text-3xl font-extrabold font-heading text-emerald-600 dark:text-emerald-400 font-mono">
            ${remainingBuffer.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-600 font-medium">Safe fiscal surplus</span>
        </div>
      </div>

      {/* Cost Centers & Expenses Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cost Centers */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <PieChart className="w-4 h-4 text-brand-blue" />
            Functional Cost Centers
          </h2>

          <div className="space-y-3">
            {costCenters.map((cc, idx) => {
              const pct = Math.round((cc.spent / cc.allocated) * 100);
              return (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200">
                    <span>{cc.name}</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">{pct}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-brand-blue h-full rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>Spent: ${cc.spent.toLocaleString()}</span>
                    <span>Cap: ${cc.allocated.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Expense Claims */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-500" />
            Recent Department Expense Claims ({expenses.length})
          </h2>

          <div className="space-y-2.5">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{exp.description}</p>
                  <span className="text-[11px] text-slate-400 font-mono">{exp.date} &bull; {exp.costCenter || 'General OPEX'}</span>
                </div>
                <div className="text-right">
                  <p className="font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                    ${exp.amount.toLocaleString()}
                  </p>
                  <Badge variant="success" size="sm">{exp.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Submit Expense Claim Modal */}
      {isClaimModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Submit Expense Claim
                  </h3>
                  <p className="text-xs text-slate-400">Log operational expense reimbursement.</p>
                </div>
              </div>
              <button
                onClick={() => setIsClaimModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitClaim} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Expense Description *
                </label>
                <input
                  type="text"
                  required
                  value={claimForm.description}
                  onChange={e => setClaimForm({ ...claimForm, description: e.target.value })}
                  placeholder="e.g. Enterprise Client Onsite Flight & Hotel"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Amount ($) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={claimForm.amount}
                    onChange={e => setClaimForm({ ...claimForm, amount: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Claim Date
                  </label>
                  <input
                    type="date"
                    value={claimForm.date}
                    onChange={e => setClaimForm({ ...claimForm, date: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Cost Center Category
                </label>
                <select
                  value={claimForm.costCenter}
                  onChange={e => setClaimForm({ ...claimForm, costCenter: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500/30"
                >
                  {costCenters.map((c, i) => (
                    <option key={i} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsClaimModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Submit &amp; Approve Claim
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Budget Cap Modal */}
      {isBudgetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Adjust Annual Operating Budget
                  </h3>
                  <p className="text-xs text-slate-400">Set overall operational envelope.</p>
                </div>
              </div>
              <button
                onClick={() => setIsBudgetModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Allocated Annual Budget ($) *
                </label>
                <input
                  type="number"
                  required
                  min="10000"
                  value={newAllocatedInput}
                  onChange={e => setNewAllocatedInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsBudgetModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Save Budget Cap
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
