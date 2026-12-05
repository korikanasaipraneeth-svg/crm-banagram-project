import React, { useState, useEffect } from 'react';
import { teamApi, TeamFollowup } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Customer360Drawer } from '../../components/crm/Customer360Drawer';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  PhoneCall,
  Mail,
  Video,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Clock,
  Plus,
  RefreshCw,
  Eye,
  MessageSquare
} from 'lucide-react';

export const TeamCustomersPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [followups, setFollowups] = useState<TeamFollowup[]>([]);
  const [metrics, setMetrics] = useState({ total: 0, dueToday: 0, overdue: 0, upcoming: 0 });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [newFollowup, setNewFollowup] = useState({
    customerName: '',
    contactPerson: '',
    assignedRep: currentUser?.name || 'Account Executive',
    assignedRepId: currentUser?.id || 'u-rep',
    dueDate: new Date().toISOString().split('T')[0],
    channel: 'Phone' as TeamFollowup['channel'],
    priority: 'Medium' as TeamFollowup['priority'],
    objective: '',
    notes: '',
  });
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedCustomerName, setSelectedCustomerName] = useState<string>('');
  const [isCustomer360Open, setIsCustomer360Open] = useState(false);

  const fetchFollowups = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getCustomersAndFollowups();
      setFollowups(res.followups || []);
      setMetrics(res.metrics || { total: 0, dueToday: 0, overdue: 0, upcoming: 0 });
    } catch (err) {
      console.error('Error fetching customers & followups:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowups();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['followup:created', 'followup:completed'].includes(event)) {
        fetchFollowups();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchFollowups();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleExportExcel = () => {
    const headers = ['Customer Name', 'Contact Person', 'Assigned Rep', 'Channel', 'Due Date', 'Status', 'Priority', 'Objective'];
    const rows = followups.map(f => [f.customerName || 'Unknown', f.contactPerson || 'Unknown', f.assignedRep || 'Unassigned', f.channel || 'Phone', f.dueDate || 'N/A', f.status || 'Pending', f.priority || 'Medium', f.objective || '']);
    exportToExcel('Squad_Customer_Followups.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Customer', 'Contact', 'Rep', 'Channel', 'Due Date', 'Status'];
    const rows = followups.map(f => [f.customerName || 'Unknown', f.contactPerson || 'Unknown', f.assignedRep || 'Unassigned', f.channel || 'Phone', f.dueDate || 'N/A', f.status || 'Pending']);
    exportToPdf('Squad Customer Touchpoints & Cadence', 'Active Client Follow-up Schedule', headers, rows, 'Squad_Followups.pdf');
  };

  const handleComplete = async (id: string) => {
    try {
      setCompletingId(id);
      await teamApi.completeFollowup(id, 'Followup completed successfully by squad.');
      fetchFollowups();
    } catch (err) {
      console.error('Error completing followup:', err);
    } finally {
      setCompletingId(null);
    }
  };
  
  const handleViewCustomer = (id: string, name: string) => {
    setSelectedCustomerId(id);
    setSelectedCustomerName(name);
    setIsCustomer360Open(true);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFollowup.customerName) return;

    try {
      await teamApi.scheduleFollowup({
        ...newFollowup,
        assignedRepId: newFollowup.assignedRep === currentUser?.name ? (currentUser?.id || 'u-rep') : 'u-team',
      });
      setIsScheduleModalOpen(false);
      setNewFollowup({
        customerName: '',
        contactPerson: '',
        assignedRep: currentUser?.name || 'Account Executive',
        assignedRepId: currentUser?.id || 'u-rep',
        dueDate: new Date().toISOString().split('T')[0],
        channel: 'Phone',
        priority: 'Medium',
        objective: '',
        notes: '',
      });
      fetchFollowups();
    } catch (err) {
      console.error('Error scheduling followup:', err);
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'Phone': return <PhoneCall className="w-4 h-4" />;
      case 'Email': return <Mail className="w-4 h-4" />;
      case 'Video Call': return <Video className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm" className="bg-gradient-to-r from-blue-200 to-indigo-300 text-indigo-900 border-none shadow-sm">Touchpoint Operations</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{currentUser?.teamName || 'Primary Squad'}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Customers & Follow-ups
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Supervise client communication cadences and resolve overdue follow-up delay and jam.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} icon={<RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />}>
            Refresh
          </Button>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsScheduleModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="shadow-md hover:shadow-lg transition-all"
          >
            Schedule Touchpoint
          </Button>
        </div>
      </div>

      {/* KPI Highlights */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Pending Follow-ups</span>
            <div className="text-4xl font-black font-heading text-slate-900 dark:text-white mt-2 mb-1">
              {metrics.total || 0}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Scheduled touchpoints</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-50 to-white dark:from-rose-950/30 dark:to-surface-dark-elevated border border-rose-200 dark:border-rose-900/50 shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-bl-full -z-0" />
          <div className="relative z-10">
            <div className="flex items-center gap-1.5">
               <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
               <span className="text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider text-[10px]">Overdue</span>
            </div>
            <div className="text-4xl font-black font-heading text-rose-600 dark:text-rose-400 mt-2 mb-1">
              {metrics.overdue || 0}
            </div>
            <span className="text-[11px] text-rose-500 font-semibold bg-rose-100 dark:bg-rose-900/40 px-2 py-0.5 rounded">Requires attention</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-white dark:from-brand-blue/10 dark:to-surface-dark-elevated border border-blue-200 dark:border-brand-blue/20 shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-brand-blue font-bold uppercase tracking-wider text-[10px]">Due Today</span>
            <div className="text-4xl font-black font-heading text-brand-blue mt-2 mb-1">
              {metrics.dueToday || 0}
            </div>
            <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">Pacing on track</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-900/20 dark:to-surface-dark-elevated border border-emerald-200 dark:border-emerald-900/30 shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider text-[10px]">Squad Rep Pacing</span>
            <div className="text-4xl font-black font-heading text-emerald-500 mt-2 mb-1">
              94%
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">47/50 calls completed</span>
          </div>
        </div>
      </div>

      {/* Follow-up Cards */}
      {loading ? (
        <div className="flex justify-center p-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-brand-blue rounded-full animate-spin" />
            <span className="text-slate-500 font-medium">Loading follow-ups...</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {followups.map((flw) => (
            <div
              key={flw.id}
              className={`p-5 rounded-2xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 transition-all hover:shadow-md ${
                flw.status === 'Overdue'
                  ? 'border-rose-300 dark:border-rose-900/60 bg-gradient-to-r from-rose-50 to-white dark:from-rose-950/20 dark:to-surface-dark'
                  : flw.status === 'Completed'
                  ? 'border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-elevated opacity-70'
                  : 'border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark'
              }`}
            >
              <div className="flex-1 space-y-2.5">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                    {flw.customerName || 'Unknown Customer'}
                  </h3>
                  <span className="text-sm font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {flw.contactPerson || 'Unknown Contact'}
                  </span>
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                    flw.status === 'Overdue' ? 'bg-rose-500 text-white shadow-sm' :
                    flw.status === 'Due Today' ? 'bg-brand-blue text-white shadow-sm' :
                    flw.status === 'Completed' ? 'bg-emerald-500 text-white shadow-sm' :
                    'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  }`}>
                    {flw.status || 'Pending'}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 font-medium max-w-3xl">
                  {flw.objective || 'No objective provided.'}
                </p>

                {(flw.notes || flw.objective) && (
                  <div className="bg-slate-50 dark:bg-surface-dark-elevated border border-slate-100 dark:border-border-dark rounded-lg p-3 text-xs text-slate-600 dark:text-slate-400 italic">
                    "{flw.notes || flw.objective}"
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 pt-2 border-t border-slate-100 dark:border-border-dark">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Rep:</span>
                    <strong className="text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">{flw.assignedRep || 'Unassigned'}</strong>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Channel:</span>
                    <span className="flex items-center gap-1 text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {getChannelIcon(flw.channel || 'Phone')}
                      {flw.channel || 'Phone'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Last touch: {flw.lastTouchDate || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span className={flw.status === 'Overdue' ? 'text-rose-500 font-bold' : ''}>Due: {flw.dueDate || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-row md:flex-col items-center justify-end gap-3 shrink-0">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="w-full justify-center bg-white dark:bg-surface-dark" 
                  onClick={() => handleViewCustomer(flw.id, flw.customerName)}
                  icon={<Eye className="w-4 h-4" />}
                >
                  View Client
                </Button>
                {flw.status !== 'Completed' && (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full justify-center shadow-md hover:shadow-lg"
                    loading={completingId === flw.id}
                    onClick={() => handleComplete(flw.id)}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Mark Done
                  </Button>
                )}
              </div>
            </div>
          ))}
          {followups.length === 0 && (
            <div className="p-12 text-center text-slate-500 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark">
              No active follow-ups found.
            </div>
          )}
        </div>
      )}

      {/* Schedule Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-4">
              <h3 className="font-extrabold text-xl text-slate-900 dark:text-white">Schedule Client Touchpoint</h3>
              <button onClick={() => setIsScheduleModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                 <span className="text-2xl leading-none">&times;</span>
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-4 text-sm font-medium">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5">Company Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Cloud Systems"
                  value={newFollowup.customerName}
                  onChange={(e) => setNewFollowup({ ...newFollowup, customerName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1.5">Contact Person</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. David Chen"
                    value={newFollowup.contactPerson}
                    onChange={(e) => setNewFollowup({ ...newFollowup, contactPerson: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1.5">Assigned Rep</label>
                  <select
                    value={newFollowup.assignedRep}
                    onChange={(e) => setNewFollowup({ ...newFollowup, assignedRep: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                  >
                    {currentUser?.name && (
                      <option value={currentUser.name}>{currentUser.name} (You)</option>
                    )}
                    <option value="Sarah Jenkins">Sarah Jenkins (Team Lead)</option>
                    <option value="Alex Vance">Alex Vance (Senior AE)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1.5">Channel</label>
                  <select
                    value={newFollowup.channel}
                    onChange={(e) => setNewFollowup({ ...newFollowup, channel: e.target.value as any })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                  >
                    <option value="Phone">Phone</option>
                    <option value="Video Call">Video Call</option>
                    <option value="Email">Email</option>
                    <option value="In-Person">In-Person</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1.5">Due Date</label>
                  <input
                    type="date"
                    value={newFollowup.dueDate}
                    onChange={(e) => setNewFollowup({ ...newFollowup, dueDate: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5">Objective / Notes</label>
                <textarea
                  rows={3}
                  placeholder="Reason for touchpoint..."
                  value={newFollowup.objective}
                  onChange={(e) => setNewFollowup({ ...newFollowup, objective: e.target.value, notes: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue outline-none transition-all resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-border-dark">
                <Button variant="outline" onClick={() => setIsScheduleModalOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit" className="shadow-md">Save Follow-up</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer 360 Inspection Drawer */}
      <Customer360Drawer
        isOpen={isCustomer360Open}
        onClose={() => setIsCustomer360Open(false)}
        customerId={selectedCustomerId}
        customerName={selectedCustomerName}
      />
    </div>
  );
};
