import React, { useState } from 'react';
import { UserPlus, Key, Mail, Shield, Building2, Globe, CheckCircle2, AlertCircle, X, Copy, Check } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { orgAdminApi } from '../../services/orgAdminApi';
import { departmentApi } from '../../services/departmentApi';
import { crmStorage } from '../../services/crmStorage';
import { useAuth } from '../../context/AuthContext';

interface EmployeeCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  tenantId?: string;
  defaultDepartment?: string;
  createdFrom?: 'orgadmin' | 'department';
}

const AVAILABLE_ROLES = [
  { value: 'Team Lead', label: 'Team Lead / Manager', desc: 'Squad level lead responsible for rep management & task allocation' },
  { value: 'Department Head', label: 'Department Head', desc: 'Director of department strategy, budget & operations' },
  { value: 'Sales Manager', label: 'Sales Manager', desc: 'Regional commercial lead driving quota & pipeline deals' },
  { value: 'Sales Executive', label: 'Sales Executive', desc: 'Direct account executive managing deals & leads' },
  { value: 'Business Development Executive', label: 'Business Development Executive (BDE)', desc: 'Inbound lead generation & prospecting specialist' },
  { value: 'Regional Manager', label: 'Regional Manager', desc: 'Territory lead overseeing multi-branch revenue' },
  { value: 'Organization Admin', label: 'Organization Admin', desc: 'Full tenant governance, workforce & security administrator' },
];

const DEFAULT_DEPARTMENTS = [
  'Enterprise Sales & Revenue',
  'Solution Engineering & RAG',
  'Customer Success & Support',
  'Executive Governance & Operations',
  'Commercial Regional Operations',
  'Direct Commercial Sales',
  'Inbound Lead Generation'
];

const DEFAULT_REGIONS = ['North America', 'EMEA', 'APAC', 'LATAM', 'Global'];

export const EmployeeCreateModal: React.FC<EmployeeCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  tenantId = 'tenant-acme',
  defaultDepartment = 'Enterprise Sales & Revenue',
  createdFrom = 'orgadmin'
}) => {
  const { currentUser } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password123!');
  const [role, setRole] = useState('Team Lead');
  const [department, setDepartment] = useState(defaultDepartment);
  const [region, setRegion] = useState('North America');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdSuccess, setCreatedSuccess] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('First name and last name are required.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid corporate email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password: password,
        role: role,
        department: department,
        region: region,
      };

      let resultUser: any = null;

      if (createdFrom === 'department') {
        const res = await departmentApi.createEmployee(payload, department, tenantId);
        resultUser = res.data;
      } else {
        const res = await orgAdminApi.createUser(payload, tenantId);
        resultUser = res.data;
      }

      // Also store in client-side storage so offline / local session login works
      crmStorage.saveUser({
        id: resultUser.id || `usr-${Date.now()}`,
        name: `${firstName} ${lastName}`.trim(),
        email: email.trim().toLowerCase(),
        role: role as any,
        organizationId: tenantId,
        organizationName: currentUser?.organizationName || 'Enterprise Organization',
        department: department,
        departmentName: department,
        regionName: region,
        status: 'ACTIVE',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      });

      setCreatedSuccess({
        email: email.trim().toLowerCase(),
        password: password,
        role: role,
        name: `${firstName} ${lastName}`.trim(),
        department: department,
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to provision user account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyCredentials = () => {
    if (!createdSuccess) return;
    const text = `Email: ${createdSuccess.email}\nPassword: ${createdSuccess.password}\nRole: ${createdSuccess.role}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetAndClose = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPassword('Password123!');
    setRole('Team Lead');
    setErrorMsg('');
    setCreatedSuccess(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-[#0B1628] rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden text-left selection:bg-brand-blue selection:text-white my-8">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white flex items-center justify-between border-b border-white/10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="gold" size="sm">Account Provisioning Desk</Badge>
              <span className="text-[10px] font-mono text-slate-400">&bull; {tenantId}</span>
            </div>
            <h2 className="text-xl font-extrabold font-heading tracking-tight flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-cyan-400" />
              Provision Employee Credentials
            </h2>
            <p className="text-xs text-slate-300">
              Create employee account for Team Lead, Department Head, Sales Manager, Sales Exec, BDE, or Admin.
            </p>
          </div>
          <button
            onClick={handleResetAndClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div>{errorMsg}</div>
            </div>
          )}

          {createdSuccess ? (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  Account &amp; Credentials Provisioned Successfully!
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  The new account for <strong className="text-slate-900 dark:text-white">{createdSuccess.name}</strong> is active. You can use these credentials immediately on the login screen (<code className="text-brand-blue dark:text-cyan-400 font-mono">/login</code>).
                </p>

                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-2 relative border border-slate-800">
                  <div className="flex items-center justify-between text-slate-400 text-[11px] pb-1 border-b border-slate-800">
                    <span>LOGIN CREDENTIALS SUMMARY</span>
                    <button
                      type="button"
                      onClick={copyCredentials}
                      className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors text-[10px]"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copied ? 'Copied!' : 'Copy Credentials'}
                    </button>
                  </div>
                  <div><span className="text-slate-500">Email:</span> <span className="text-cyan-300 font-bold">{createdSuccess.email}</span></div>
                  <div><span className="text-slate-500">Password:</span> <span className="text-amber-300 font-bold">{createdSuccess.password}</span></div>
                  <div><span className="text-slate-500">Role:</span> <span className="text-emerald-300 font-bold">{createdSuccess.role}</span></div>
                  <div><span className="text-slate-500">Department:</span> <span className="text-purple-300">{createdSuccess.department}</span></div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setCreatedSuccess(null)}
                  icon={<UserPlus className="w-4 h-4" />}
                >
                  Provision Another Account
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleResetAndClose}
                >
                  Close Desk
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Sarah"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Jenkins"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              {/* Email & Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    Corporate Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. sarah.j@acme.com"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                    <Key className="w-3.5 h-3.5 text-slate-400" />
                    Initial Login Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password123!"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                  />
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-brand-blue dark:text-cyan-400" />
                  Account Role &amp; Access Level <span className="text-rose-500">*</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  {AVAILABLE_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label} — ({r.desc})
                    </option>
                  ))}
                </select>
              </div>

              {/* Department & Region */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    Department Unit
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    {DEFAULT_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    Assigned Region / Territory
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    {DEFAULT_REGIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="font-bold text-brand-blue dark:text-cyan-400">&bull; Immediate Access Guaranteed:</span> Upon submitting this form, credentials are hashed and registered into the authentication core. The employee can sign in immediately at the login portal.
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={handleResetAndClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isSubmitting}
                  loading={isSubmitting}
                  icon={<UserPlus className="w-4 h-4" />}
                >
                  Provision Account &amp; Save Credentials
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
