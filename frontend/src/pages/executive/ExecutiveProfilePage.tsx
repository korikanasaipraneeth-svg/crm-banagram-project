import React, { useState, useEffect } from 'react';
import { executiveApi, ExecProfile } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { User, Mail, Phone, Users, Shield, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';
import { EditProfileModal } from '../../components/crm/EditProfileModal';
import { ChangePasswordModal } from '../../components/crm/ChangePasswordModal';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveProfilePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState<ExecProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);
  const [availability, setAvailability] = useState('Available for Customer Calls');
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getProfile();
      setProfile(data);
      setAvailability(data.availability);
    } catch (err) {
      console.error('Failed to load profile', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents(() => {
      setLiveSynced(true);
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!profile) return;
    const headers = ['Metric / Field', 'Value'];
    const rows = [
      ['Name', profile.name],
      ['Role', profile.role],
      ['Email', profile.email],
      ['Squad', profile.team],
      ['Department', profile.department],
      ['Reporting Manager', profile.reportingManager],
      ['Region', profile.region],
      ['Timezone', profile.timezone],
      ['Current Availability Status', availability]
    ];
    exportToExcel('Executive_Profile_Summary.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!profile) return;
    const headers = ['Profile Attribute', 'Details'];
    const rows = [
      ['Name & Title', `${profile.name} (${profile.role})`],
      ['Email Contact', profile.email],
      ['Assigned Team / Squad', profile.team],
      ['Department & Line', `${profile.department} (Reports to ${profile.reportingManager})`],
      ['Operating Region & Timezone', `${profile.region} — ${profile.timezone}`],
      ['Live Status', availability]
    ];
    exportToPdf('Sales Executive Identity & Organizational Assignment', 'Profile card and operational status summary', headers, rows, 'Executive_Profile.pdf');
  };

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin mr-2" />
        Loading Profile...
      </div>
    );
  }

  if (!loading && !profile) {
    return (
      <div className="p-8 text-center bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/20">
        <h3 className="text-red-600 dark:text-red-400 font-bold mb-2">Profile Unavailable</h3>
        <p className="text-sm text-red-500 mb-4">We couldn't load your profile details.</p>
        <Button variant="primary" size="sm" onClick={loadProfile}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left pb-16">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Executive Identity</Badge>
            <span className="text-xs text-slate-300">&bull; Profile & Availability</span>
            {liveSynced && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            {profile?.name || 'Executive'} — {profile?.role || 'Role'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Operational profile, organizational hierarchy, and active customer call status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadProfile}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Column: ID & Working Status */}
        <div className="md:col-span-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 text-center">
          <div className="w-20 h-20 rounded-3xl bg-brand-blue/10 text-brand-blue flex items-center justify-center text-2xl font-extrabold font-heading mx-auto">
            {profile?.name ? profile.name.split(' ').map((n: string) => n[0]).join('') : 'EX'}
          </div>
          <div>
            <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">{profile?.name || 'Loading Name...'}</h3>
            <p className="text-xs text-slate-500">{profile?.role || 'Executive'} &bull; {profile?.department || 'Department'}</p>
          </div>
          <Badge variant="success" size="sm">
            Active Now
          </Badge>

          <div className="pt-4 border-t border-slate-100 dark:border-border-dark text-left space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Current Availability</span>
              <select
                value={availability}
                onChange={e => setAvailability(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
              >
                <option value="Available for Customer Calls">Available for Customer Calls</option>
                <option value="In Product Demo">In Product Demo</option>
                <option value="Contract Negotiation Focus">Contract Negotiation Focus</option>
                <option value="Away / Offline">Away / Offline</option>
              </select>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-border-dark flex flex-col gap-2">
              <Button 
                variant="primary" 
                size="sm" 
                className="w-full justify-center"
                onClick={() => setIsEditModalOpen(true)}
              >
                Edit Profile
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                className="w-full justify-center"
                onClick={() => setIsPasswordModalOpen(true)}
              >
                Change Password
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: Hierarchy & Scope */}
        <div className="md:col-span-8 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 text-xs">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
            Organizational Assignment & Reporting Line
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
              <span className="text-[10px] uppercase text-slate-400 font-bold">Assigned Squad</span>
              <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                {profile?.team || currentUser?.teamName || 'Commercial Sales Squad'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
              <span className="text-[10px] uppercase text-slate-400 font-bold">Department</span>
              <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                {profile?.department || currentUser?.departmentName || currentUser?.department || 'Enterprise Sales'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
              <span className="text-[10px] uppercase text-slate-400 font-bold">Reporting Manager</span>
              <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                {profile?.reportingManager || 'Sarah Jenkins (Team Lead)'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
              <span className="text-[10px] uppercase text-slate-400 font-bold">Operating Region</span>
              <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                {profile?.region || 'North America'}
              </div>
            </div>
          </div>

          <div className="pt-2 text-slate-500 text-[11px]">
            Email: <strong className="text-slate-800 dark:text-slate-200">{profile?.email || 'sales.exec@acme.com'}</strong> &bull; Timezone: <strong className="text-slate-800 dark:text-slate-200">{profile?.timezone || 'America/New_York (EST)'}</strong>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialData={profile ? { name: profile.name, phone: profile.phone } : null}
        onProfileUpdated={() => {
          showToast('Profile updated successfully.');
          loadProfile();
        }}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onPasswordChanged={() => {
          showToast('Password changed successfully.');
        }}
      />
    </div>
  );
};
export default ExecutiveProfilePage;
