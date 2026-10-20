import React, { useState, useEffect } from 'react';
import { teamApi, TeamCalendarEvent } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  Plus,
  Users,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MoreVertical,
  CalendarDays
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { sanitizeMeetingUrl } from '../../utils/urlSecurity';

export const TeamCalendarPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [events, setEvents] = useState<TeamCalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    type: 'Client Demo' as TeamCalendarEvent['type'],
    startTime: '02:00 PM',
    endTime: '03:00 PM',
    repAssigned: currentUser?.name || 'Account Executive',
    clientName: '',
  });
  const [liveSynced, setLiveSynced] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('timeline');

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await teamApi.getCalendar();
      setEvents(res);
    } catch (err) {
      console.error('Error fetching calendar events:', err);
      setError('Could not load calendar events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['calendar:created'].includes(event)) {
        fetchEvents();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Title', 'Type', 'Start Time', 'End Time', 'Lead Rep', 'Client', 'Status', 'Meeting Link'];
    const rows = events.map(e => [e.title, e.type, e.startTime, e.endTime, e.repAssigned, e.clientName || 'N/A', e.status, e.meetingLink || 'N/A']);
    exportToExcel('Squad_Calendar_Schedule.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Title', 'Type', 'Time Slot', 'Rep', 'Client', 'Status'];
    const rows = events.map(e => [e.title, e.type, `${e.startTime} - ${e.endTime}`, e.repAssigned, e.clientName || 'Squad Internal', e.status]);
    exportToPdf('Squad Calendar & Demonstration Schedule', 'Daily Client Demos, Standups & Coaching Sessions', headers, rows, 'Squad_Calendar.pdf');
  };

  const [modalError, setModalError] = useState<string | null>(null);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title) return;

    try {
      setModalError(null);
      await teamApi.scheduleEvent({
        ...newEvent,
        attendees: [newEvent.repAssigned, newEvent.clientName || 'Prospect Team'],
      });
      setIsModalOpen(false);
      setNewEvent({
        title: '',
        type: 'Client Demo',
        startTime: '02:00 PM',
        endTime: '03:00 PM',
        repAssigned: currentUser?.name || 'Account Executive',
        clientName: '',
      });
      fetchEvents();
    } catch (err: any) {
      console.error('Error creating event:', err);
      setModalError(err.message || 'Failed to schedule event. Please try again.');
    }
  };

  const clientDemos = events.filter(e => e.type === 'Client Demo');
  const completedCount = clientDemos.filter(e => e.status === 'Completed').length;

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Schedule & Coordination</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Primary Squad'}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-bold font-heading text-transparent bg-clip-text bg-gradient-to-r from-brand-blue to-teal-400 flex items-center gap-2">
            <CalendarDays className="w-8 h-8 text-brand-blue" />
            <span>Squad Daily Calendar</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Synchronized schedule of enterprise client demos, squad pacing standups, and rep coaching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden md:flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1 mr-2">
            <button 
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${viewMode === 'timeline' ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-blue' : 'text-slate-500'}`}
            >
              Timeline
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-blue' : 'text-slate-500'}`}
            >
              List
            </button>
          </div>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="shadow-lg shadow-brand-blue/30"
          >
            Schedule Session
          </Button>
        </div>
      </div>

      {/* Overview Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-brand-blue/5 to-teal-400/5 border border-brand-blue/20 dark:border-brand-blue/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-blue text-white flex items-center justify-center shadow-md shadow-brand-blue/20">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-lg text-slate-900 dark:text-white">
              Client Meetings Today: {clientDemos.length}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              <span className="text-emerald-500 font-bold">{completedCount} Completed</span> 
              <span className="mx-2 text-slate-300 dark:text-slate-600">&bull;</span> 
              <span className="font-semibold">{clientDemos.length - completedCount} Remaining</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="success" size="md" className="px-3 py-1 text-sm shadow-sm">
            94% Squad Velocity
          </Badge>
        </div>
      </div>

      {/* Events Timeline */}
      {loading && events.length === 0 ? (
        <div className="flex justify-center p-12">
          <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="text-center p-8 bg-red-50 dark:bg-red-900/10 rounded-2xl text-red-600">
          <p>{error}</p>
          <Button onClick={fetchEvents} variant="outline" size="sm" className="mt-4">Retry</Button>
        </div>
      ) : (
        <div className={viewMode === 'timeline' ? "relative pl-6 space-y-6 before:absolute before:inset-0 before:ml-8 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-brand-blue before:via-purple-400 before:to-transparent" : "space-y-4"}>
          {events.map((evt, idx) => (
            <div
              key={evt.id}
              className={`relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active ${viewMode === 'timeline' ? 'md:w-full' : ''}`}
            >
              {viewMode === 'timeline' && (
                <div className="flex items-center justify-center w-6 h-6 rounded-full border-4 border-white dark:border-surface-dark bg-brand-blue text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 absolute left-[-28px] md:left-1/2 z-10 transition-transform group-hover:scale-125">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                </div>
              )}
              
              <div className={`p-5 rounded-2xl border shadow-sm transition-all hover:shadow-md ${viewMode === 'timeline' ? 'w-[calc(100%-1rem)] md:w-[calc(50%-2rem)]' : 'w-full'} ${
                evt.status === 'Completed'
                  ? 'bg-slate-50 dark:bg-surface-dark-elevated border-slate-200 dark:border-border-dark/60 opacity-80'
                  : 'bg-white dark:bg-surface-dark border-brand-blue/30 dark:border-brand-blue/40 hover:border-brand-blue'
              }`}>
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                        evt.type === 'Client Demo' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' :
                        evt.type === 'Squad Standup' ? 'bg-brand-blue/10 text-brand-blue' :
                        'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {evt.type}
                      </span>
                      <Badge variant={evt.status === 'Completed' ? 'success' : 'neutral'} size="sm">
                        {evt.status}
                      </Badge>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                        <Clock className="w-3.5 h-3.5" />
                        {evt.startTime} - {evt.endTime}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{evt.title}</h3>

                    {evt.clientName && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-slate-400" />
                        Prospect: <strong className="text-slate-800 dark:text-slate-100">{evt.clientName}</strong>
                      </p>
                    )}

                    <div className="text-xs text-slate-500 pt-1 flex flex-wrap items-center gap-3 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-brand-blue/20 flex items-center justify-center text-[10px] font-bold text-brand-blue">
                          {evt.repAssigned.charAt(0)}
                        </div>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{evt.repAssigned}</span>
                      </div>
                      <span className="text-slate-300 dark:text-slate-600">&bull;</span>
                      <span className="truncate max-w-[200px]">Attendees: {evt.attendees?.join(', ')}</span>
                    </div>
                  </div>

                  {sanitizeMeetingUrl(evt.meetingLink) && (
                    <div className="shrink-0 flex sm:flex-col justify-end gap-2">
                      <a
                        href={sanitizeMeetingUrl(evt.meetingLink)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl bg-brand-blue hover:bg-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-md shadow-brand-blue/20"
                      >
                        <Video className="w-4 h-4" />
                        <span>Join Meeting</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {events.length === 0 && !loading && !error && (
            <div className="text-center py-12 text-slate-500">No scheduled events for today.</div>
          )}
        </div>
      )}

      {/* Schedule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5 transform transition-all scale-100">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-4">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-brand-blue" />
                Schedule Squad Session
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
                <MoreVertical className="w-5 h-5 rotate-90" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-4 text-sm">
              {modalError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
                  {modalError}
                </div>
              )}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">Session Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NextGen Financial - AI Demonstration"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">Session Type</label>
                  <select
                    value={newEvent.type}
                    onChange={(e) => setNewEvent({ ...newEvent, type: e.target.value as any })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all"
                  >
                    <option value="Client Demo">Client Demo</option>
                    <option value="Squad Standup">Squad Standup</option>
                    <option value="1-on-1 Coaching">1-on-1 Coaching</option>
                    <option value="Pipeline Review">Pipeline Review</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">Lead Rep</label>
                  <select
                    value={newEvent.repAssigned}
                    onChange={(e) => setNewEvent({ ...newEvent, repAssigned: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all"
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
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">Start Time</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={newEvent.startTime}
                      onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">End Time</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={newEvent.endTime}
                      onChange={(e) => setNewEvent({ ...newEvent, endTime: e.target.value })}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">Client / Company Name</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Optional for internal standups"
                    value={newEvent.clientName}
                    onChange={(e) => setNewEvent({ ...newEvent, clientName: e.target.value })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 focus:bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-border-dark">
                <Button variant="outline" size="md" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="md" type="submit" className="shadow-md shadow-brand-blue/30">Confirm Schedule</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
