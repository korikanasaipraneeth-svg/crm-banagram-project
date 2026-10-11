import React, { useState, useEffect } from 'react';
import { executiveApi, ExecCalendarEvent } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Calendar, Clock, Video, Plus, CheckCircle2, User, RefreshCw, ExternalLink, CalendarDays } from 'lucide-react';

export const ExecutiveCalendarPage: React.FC = () => {
  const [events, setEvents] = useState<ExecCalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadCalendar = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getCalendar();
      setEvents(data || []);
    } catch (err) {
      console.error('Failed to load calendar', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendar();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadCalendar();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Event Title', 'Client', 'Time Slot', 'Type', 'Status', 'Meeting Link'];
    const rows = events.map(e => [e.title || 'Untitled', e.client || 'Unknown', e.time || 'TBD', e.type || 'Unknown', e.status || 'Pending', e.meetingUrl || 'N/A']);
    exportToExcel('Executive_Calendar_Schedule.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Event Title', 'Client Account', 'Time Slot', 'Type', 'Status'];
    const rows = events.map(e => [e.title || 'Untitled', e.client || 'Unknown', e.time || 'TBD', e.type || 'Unknown', e.status || 'Pending']);
    exportToPdf('Executive Daily Calendar & Demos Schedule', 'Scheduled Client Demos & Architecture Syncs', headers, rows, 'Executive_Calendar.pdf');
  };

  const handleScheduleEvent = () => {
    console.log("Schedule Event action triggered");
    alert("Schedule Event functionality coming soon!");
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-8 rounded-3xl bg-gradient-to-r from-brand-navy via-[#1e3a8a] to-[#3b82f6] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="gold" size="sm" className="shadow-lg">Calendar & Schedule</Badge>
            <span className="text-sm text-blue-200 font-medium">&bull; Liam Cooper</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-black font-heading text-white tracking-tight drop-shadow-md">
            My Calendar & Scheduled Engagements
          </h1>
          <p className="text-sm text-blue-100 mt-2 max-w-2xl font-light">
            Customer product demos, technical architecture deep-dives, and executive sponsor syncs.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <Button
            variant="primary"
            size="sm"
            onClick={handleScheduleEvent}
            icon={<Plus className="w-4 h-4" />}
            className="bg-white text-brand-navy hover:bg-slate-100 shadow-lg"
          >
            Schedule Event
          </Button>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadCalendar}
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            className="bg-brand-navy/40 border-brand-navy/50 text-white hover:bg-brand-navy/60 backdrop-blur-sm"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Events List */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 rounded-xl">
              <CalendarDays className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
                Today's Schedule
              </h3>
              <p className="text-sm text-slate-500 font-medium">America/New_York (EST) &bull; {events.length} Events</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <span className="text-sm text-slate-500 font-medium">Loading scheduled sessions...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 text-center text-slate-500">No events scheduled for today.</div>
        ) : (
          <div className="relative space-y-4 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent dark:before:via-slate-700">
            {events.map((evt, idx) => (
              <div key={evt.id || idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-blue-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-blue-500/30 transition-all">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-slate-900 dark:text-white text-lg">{evt.title || 'Untitled'}</span>
                    <Badge variant={(evt.status || '').toLowerCase() === 'completed' ? 'success' : 'info'} size="sm" className="shadow-sm">
                      {evt.status || 'Pending'}
                    </Badge>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400 text-sm mb-3 font-medium">
                    Client: <strong className="text-slate-800 dark:text-slate-200">{evt.client || 'Unknown'}</strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mb-4 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                    <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                      <Clock className="w-4 h-4" />
                      <span>{evt.time || 'TBD'}</span>
                    </div>
                    <div className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></div>
                    <div className="flex items-center gap-1.5">
                      <User className="w-4 h-4" />
                      <span>{evt.type || 'Meeting'}</span>
                    </div>
                  </div>
                  <div className="flex items-center">
                    {evt.meetingUrl ? (
                      <a
                        href={evt.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-bold items-center gap-2 hover:from-blue-500 hover:to-blue-400 transition-all shadow-md hover:shadow-lg"
                      >
                        <Video className="w-4 h-4" />
                        <span>Join Meeting</span>
                      </a>
                    ) : (
                      <span className="inline-flex px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-sm font-bold items-center gap-2">
                        <Video className="w-4 h-4" />
                        <span>No Link Available</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default ExecutiveCalendarPage;
