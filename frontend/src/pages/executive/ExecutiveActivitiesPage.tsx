import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecActivity } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { PhoneCall, Calendar, Video, Mail, FileText, Plus, RefreshCw, Clock, AlertCircle } from 'lucide-react';
import { validateSubject, validateName } from '../../utils/formValidation';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveActivitiesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [activities, setActivities] = useState<ExecActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLogModal, setShowLogModal] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [formData, setFormData] = useState<{
    type: ExecActivity['type'];
    subject: string;
    customerOrLead: string;
    outcome: string;
    durationMinutes: number;
  }>({
    type: 'Call',
    subject: '',
    customerOrLead: 'FinTech Velocity Inc.',
    outcome: 'Positive discussion; next steps confirmed',
    durationMinutes: 20,
  });

  const [selectedActivityForEdit, setSelectedActivityForEdit] = useState<ExecActivity | null>(null);
  const [selectedActivityForDetails, setSelectedActivityForDetails] = useState<ExecActivity | null>(null);
  const [editFormData, setEditFormData] = useState({
    subject: '',
    outcome: '',
    durationMinutes: 15,
  });
  const [editSubmitting, setEditSubmitting] = useState(false);

  const handleOpenEdit = (act: ExecActivity) => {
    setSelectedActivityForEdit(act);
    setEditFormData({
      subject: act.subject || '',
      outcome: act.outcome || '',
      durationMinutes: act.durationMinutes || 15,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivityForEdit) return;
    try {
      setEditSubmitting(true);
      await executiveApi.updateActivity(selectedActivityForEdit.id, editFormData);
      setSelectedActivityForEdit(null);
      await loadActivities();
    } catch (err: any) {
      appToast.error(`Failed to update activity: ${err.message}`);
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleOpenDetails = (act: ExecActivity) => {
    setSelectedActivityForDetails(act);
  };

  const loadActivities = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getActivities();
      setActivities(data);
    } catch (err) {
      console.error('Failed to load activities', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['activity:logged'].includes(event)) {
        loadActivities();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Type', 'Subject', 'Account / Prospect', 'Outcome', 'Duration (Min)', 'Logged Date', 'Executive'];
    const rows = activities.map(a => [a.type || 'N/A', a.subject || 'Untitled', a.customerOrLead || 'Unknown', a.outcome || 'N/A', a.durationMinutes || 0, new Date(a.timestamp).toLocaleString(), a.userName || 'N/A']);
    exportToExcel('Executive_Activities_Log.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Type', 'Subject', 'Customer/Prospect', 'Outcome', 'Duration'];
    const rows = activities.map(a => [a.type || 'N/A', a.subject || 'Untitled', a.customerOrLead || 'Unknown', a.outcome || 'N/A', `${a.durationMinutes || 0}m`]);
    exportToPdf('Executive Outbound & Customer Touchpoint Activities', 'Log of Completed Phone Calls, Demos & Meetings', headers, rows, 'Executive_Activities.pdf');
  };

  const [formError, setFormError] = useState<string>('');

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const subjectVal = validateSubject(formData.subject, 'Subject');
    if (!subjectVal.isValid) {
      setFormError(subjectVal.error || 'Invalid subject');
      return;
    }

    const accountVal = validateName(formData.customerOrLead, 'Account / Lead');
    if (!accountVal.isValid) {
      setFormError(accountVal.error || 'Invalid account name');
      return;
    }

    const outcomeVal = validateName(formData.outcome, 'Outcome');
    if (!outcomeVal.isValid) {
      setFormError(outcomeVal.error || 'Invalid outcome');
      return;
    }

    try {
      await executiveApi.logActivity(formData);
      setShowLogModal(false);
      setFormError('');
      await loadActivities();
    } catch (err: any) {
      appToast.error(`Failed to log activity: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Sales Execution</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Logs</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Customer Activities & Touchpoint Logging
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Record outreach phone calls, architecture demos, customer email exchanges, and discovery meetings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="premium"
            size="sm"
            onClick={() => setShowLogModal(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Log Activity
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadActivities}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
            Logged Activities ({activities.length})
          </h3>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Cadence Feed
          </span>
        </div>

        <div className="space-y-3 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent dark:before:via-slate-700">
          {activities.map(act => (
            <div
              key={act.id}
              className="relative p-4 rounded-xl border border-slate-200 dark:border-border-dark flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:border-brand-blue/40 transition-all bg-white dark:bg-surface-dark z-10 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-blue/10 text-brand-blue flex items-center justify-center shrink-0 border border-brand-blue/20 shadow-sm">
                  {act.type === 'Call' ? <PhoneCall className="w-4 h-4" /> :
                   act.type === 'Demo' ? <Video className="w-4 h-4" /> :
                   act.type === 'Email' ? <Mail className="w-4 h-4" /> :
                   <FileText className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">{act.subject || 'Untitled Activity'}</span>
                    <Badge variant={act.type === 'Demo' ? 'gold' : act.type === 'Call' ? 'success' : 'info'} size="xs">
                      {act.type || 'Activity'}
                    </Badge>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">
                    Account: <strong>{act.customerOrLead || 'Unknown'}</strong> &bull; Outcome: {act.outcome || 'No outcome recorded'}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{act.timestamp || 'No time'}</span>
                    {act.durationMinutes && <span>&bull; Duration: {act.durationMinutes}m</span>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="neutral" size="sm" onClick={() => handleOpenEdit(act)}>Edit</Button>
                <Button variant="neutral" size="sm" onClick={() => handleOpenDetails(act)}>Details</Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Log Activity Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Log Sales Activity</h3>
              <button onClick={() => setShowLogModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleLogActivity} className="space-y-3">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Activity Type</label>
                <select
                  value={formData.type}
                  onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                >
                  <option value="Call">Call</option>
                  <option value="Demo">Product Demo</option>
                  <option value="Meeting">Customer Meeting</option>
                  <option value="Email">Email Thread</option>
                  <option value="Note">Quick Note</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={e => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="e.g. Discovery call on security requirements"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Account / Lead</label>
                <input
                  type="text"
                  required
                  value={formData.customerOrLead}
                  onChange={e => setFormData({ ...formData, customerOrLead: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Outcome</label>
                <input
                  type="text"
                  required
                  value={formData.outcome}
                  onChange={e => setFormData({ ...formData, outcome: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowLogModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Activity
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Activity Modal */}
      {selectedActivityForEdit && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Edit Activity Note</h3>
              <button onClick={() => setSelectedActivityForEdit(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={editFormData.subject}
                  onChange={e => setEditFormData({ ...editFormData, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Outcome</label>
                <input
                  type="text"
                  required
                  value={editFormData.outcome}
                  onChange={e => setEditFormData({ ...editFormData, outcome: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Duration (Minutes)</label>
                <input
                  type="number"
                  min="1"
                  value={editFormData.durationMinutes}
                  onChange={e => setEditFormData({ ...editFormData, durationMinutes: parseInt(e.target.value, 10) || 15 })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setSelectedActivityForEdit(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={editSubmitting}>
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity Details Modal */}
      {selectedActivityForDetails && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Activity Details</h3>
              <button onClick={() => setSelectedActivityForDetails(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <span className="text-slate-500 font-semibold">Type</span>
                <Badge variant="info" size="sm">{selectedActivityForDetails.type}</Badge>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-slate-500 font-semibold mb-1">Subject</div>
                <div className="text-slate-900 dark:text-white font-bold">{selectedActivityForDetails.subject}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-slate-500 font-semibold mb-1">Account / Prospect</div>
                <div className="text-slate-900 dark:text-white font-medium">{selectedActivityForDetails.customerOrLead}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-slate-500 font-semibold mb-1">Outcome</div>
                <div className="text-slate-900 dark:text-white">{selectedActivityForDetails.outcome}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div>Logged: <strong className="text-slate-700 dark:text-slate-300">{selectedActivityForDetails.timestamp}</strong></div>
                <div>Duration: <strong className="text-slate-700 dark:text-slate-300">{selectedActivityForDetails.durationMinutes || 0}m</strong></div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="button" variant="neutral" size="sm" onClick={() => setSelectedActivityForDetails(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveActivitiesPage;
