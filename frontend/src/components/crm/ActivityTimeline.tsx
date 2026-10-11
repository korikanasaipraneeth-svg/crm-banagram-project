import React, { useState, useMemo } from 'react';
import {
  PhoneCall,
  Mail,
  Video,
  FileText,
  CheckSquare,
  GitCommit,
  Clock,
  Search,
  Plus,
  ChevronDown,
  ChevronUp,
  Smile,
  Meh,
  Frown,
  Calendar,
  User,
  Filter,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { CallLoggerModal } from './CallLoggerModal';
import { FollowUpModal } from './FollowUpModal';
import { MentionTextarea } from '../common/MentionInput';
import { salesApi } from '../../services/salesApi';

export interface ActivityItem {
  id: string;
  type?: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE' | 'TASK' | 'STAGE_CHANGE' | 'APPROVAL' | string;
  activityType?: string;
  title?: string;
  action?: string;
  recordTitle?: string;
  actor?: string;
  timestamp: string;
  content?: string;
  status?: string;
  metadata?: {
    outcome?: string;
    durationSeconds?: number;
    sentiment?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    contactPerson?: string;
    contactPhone?: string;
    notes?: string;
    dueDate?: string;
    fromStage?: string;
    toStage?: string;
    [key: string]: any;
  };
}

export interface ActivityTimelineProps {
  activities: ActivityItem[];
  entityType?: 'LEAD' | 'DEAL' | 'CUSTOMER' | 'GLOBAL';
  entityId?: string;
  entityName?: string;
  contactPerson?: string;
  contactPhone?: string;
  onActivityAdded?: (newActivity: ActivityItem) => void;
  readOnly?: boolean;
}

export type ActivityFilterType =
  | 'ALL'
  | 'CALL'
  | 'NOTE'
  | 'TASK'
  | 'EMAIL'
  | 'MEETING'
  | 'STAGE_CHANGE';

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  activities,
  entityType = 'DEAL',
  entityId = '',
  entityName = '',
  contactPerson,
  contactPhone,
  onActivityAdded,
  readOnly = false,
}) => {
  const [filterType, setFilterType] = useState<ActivityFilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Modals state
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [showQuickNote, setShowQuickNote] = useState(false);
  const [quickNoteText, setQuickNoteText] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveQuickNote = async () => {
    if (!quickNoteText.trim()) return;
    setIsSubmittingNote(true);
    try {
      const res = await salesApi.logActivity({
        action: 'Added Note',
        activityType: 'NOTE',
        recordType: entityType,
        recordId: entityId,
        recordTitle: entityName,
        title: quickNoteText.slice(0, 50) + (quickNoteText.length > 50 ? '...' : ''),
        metadata: {
          notes: quickNoteText,
        },
      });

      if (onActivityAdded) {
        onActivityAdded(res.data);
      }
      setQuickNoteText('');
      setShowQuickNote(false);
    } catch (err) {
      console.error('Failed to log quick note', err);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // Activity type detector
  const getActivityType = (act: ActivityItem): string => {
    if (act.activityType) return act.activityType.toUpperCase();
    if (act.type) return act.type.toUpperCase();
    const actionLower = (act.action || act.title || '').toLowerCase();
    if (actionLower.includes('call') || actionLower.includes('phone')) return 'CALL';
    if (actionLower.includes('email') || actionLower.includes('mail')) return 'EMAIL';
    if (actionLower.includes('meet') || actionLower.includes('demo')) return 'MEETING';
    if (actionLower.includes('note')) return 'NOTE';
    if (actionLower.includes('stage') || actionLower.includes('advance')) return 'STAGE_CHANGE';
    if (actionLower.includes('task') || actionLower.includes('follow-up')) return 'TASK';
    return 'NOTE';
  };

  // Filter & Search activities
  const filteredActivities = useMemo(() => {
    return activities
      .filter((act) => {
        const type = getActivityType(act);
        if (filterType !== 'ALL' && type !== filterType) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = (act.title || '').toLowerCase().includes(q);
          const matchAction = (act.action || '').toLowerCase().includes(q);
          const matchActor = (act.actor || '').toLowerCase().includes(q);
          const matchNotes = (act.metadata?.notes || act.content || '').toLowerCase().includes(q);
          const matchOutcome = (act.metadata?.outcome || '').toLowerCase().includes(q);
          if (!matchTitle && !matchAction && !matchActor && !matchNotes && !matchOutcome) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activities, filterType, searchQuery]);

  const renderIcon = (type: string) => {
    switch (type) {
      case 'CALL':
        return <PhoneCall className="w-3.5 h-3.5 text-emerald-500" />;
      case 'EMAIL':
        return <Mail className="w-3.5 h-3.5 text-blue-500" />;
      case 'MEETING':
        return <Video className="w-3.5 h-3.5 text-purple-500" />;
      case 'NOTE':
        return <FileText className="w-3.5 h-3.5 text-amber-500" />;
      case 'TASK':
        return <CheckSquare className="w-3.5 h-3.5 text-orange-500" />;
      case 'STAGE_CHANGE':
        return <GitCommit className="w-3.5 h-3.5 text-indigo-500" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const getBorderColor = (type: string) => {
    switch (type) {
      case 'CALL':
        return 'border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20';
      case 'EMAIL':
        return 'border-blue-500/30 bg-blue-50/50 dark:bg-blue-950/20';
      case 'MEETING':
        return 'border-purple-500/30 bg-purple-50/50 dark:bg-purple-950/20';
      case 'NOTE':
        return 'border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20';
      case 'TASK':
        return 'border-orange-500/30 bg-orange-50/50 dark:bg-orange-950/20';
      case 'STAGE_CHANGE':
        return 'border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20';
      default:
        return 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900';
    }
  };

  const formatTimestamp = (ts: string) => {
    try {
      const d = new Date(ts);
      return {
        formatted: d.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        relative: getRelativeTime(d),
      };
    } catch {
      return { formatted: ts, relative: '' };
    }
  };

  const getRelativeTime = (date: Date) => {
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-4 text-xs text-left">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
            Activity Timeline &amp; Cadence
          </h3>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            {filteredActivities.length}
          </span>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowQuickNote(!showQuickNote)}
              className="text-xs"
            >
              <FileText className="w-3.5 h-3.5 mr-1" />
              + Add Note
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCallModalOpen(true)}
              className="text-xs"
            >
              <PhoneCall className="w-3.5 h-3.5 mr-1 text-emerald-500" />
              + Log Call
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsFollowupModalOpen(true)}
              className="text-xs"
            >
              <Calendar className="w-3.5 h-3.5 mr-1" />
              + Follow-up
            </Button>
          </div>
        )}
      </div>

      {/* Quick Note Box */}
      {showQuickNote && (
        <div className="p-3.5 rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/20 space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
              Record Quick Touchpoint Note
            </span>
            <button
              onClick={() => setShowQuickNote(false)}
              className="text-amber-600 hover:text-amber-800 text-xs"
            >
              Cancel
            </button>
          </div>
          <MentionTextarea
            value={quickNoteText}
            onChange={(val) => setQuickNoteText(val)}
            rows={2}
            placeholder="Type note details here. Use @ to mention team members..."
          />
          <div className="flex justify-end">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveQuickNote}
              disabled={isSubmittingNote || !quickNoteText.trim()}
            >
              {isSubmittingNote ? 'Saving...' : 'Save Note'}
            </Button>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'CALL', label: 'Calls' },
            { id: 'NOTE', label: 'Notes' },
            { id: 'TASK', label: 'Tasks' },
            { id: 'EMAIL', label: 'Emails' },
            { id: 'MEETING', label: 'Meetings' },
            { id: 'STAGE_CHANGE', label: 'Stages' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as ActivityFilterType)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterType === tab.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-48">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search activities..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-dark text-xs text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>

      {/* Activity Timeline List */}
      {filteredActivities.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No activities recorded"
          description={
            searchQuery
              ? `No activity records matched "${searchQuery}".`
              : 'There are no touchpoints recorded under this filter.'
          }
          actionLabel={searchQuery ? 'Clear Search' : undefined}
          onAction={searchQuery ? () => setSearchQuery('') : undefined}
          compact
        />
      ) : (
        <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
          {filteredActivities.map((act) => {
            const type = getActivityType(act);
            const timeInfo = formatTimestamp(act.timestamp);
            const isExpanded = Boolean(expandedIds[act.id]);
            const noteContent = act.metadata?.notes || act.content;

            return (
              <div key={act.id} className="relative group">
                {/* Timeline Node Dot */}
                <div
                  className={`absolute -left-6 top-2 w-5 h-5 rounded-full border flex items-center justify-center bg-white dark:bg-surface-dark shadow-xs transition-transform group-hover:scale-110 ${getBorderColor(
                    type
                  )}`}
                >
                  {renderIcon(type)}
                </div>

                {/* Timeline Card */}
                <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-surface-dark hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-2">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {act.title || act.action || 'Activity'}
                        </span>

                        {/* Outcome Badge for Calls */}
                        {act.metadata?.outcome && (
                          <Badge
                            variant={
                              act.metadata.outcome === 'CONNECTED'
                                ? 'success'
                                : act.metadata.outcome === 'LEFT_VOICEMAIL'
                                ? 'warning'
                                : 'neutral'
                            }
                            size="xs"
                          >
                            {act.metadata.outcome.replace('_', ' ')}
                          </Badge>
                        )}

                        {/* Sentiment Badge */}
                        {act.metadata?.sentiment && (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                            {act.metadata.sentiment === 'POSITIVE' && (
                              <Smile className="w-3 h-3 text-emerald-500" />
                            )}
                            {act.metadata.sentiment === 'NEUTRAL' && (
                              <Meh className="w-3 h-3 text-amber-500" />
                            )}
                            {act.metadata.sentiment === 'NEGATIVE' && (
                              <Frown className="w-3 h-3 text-rose-500" />
                            )}
                            {act.metadata.sentiment}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                        {act.actor && (
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            {act.actor}
                          </span>
                        )}
                        <span>&bull;</span>
                        <span className="text-slate-400 font-mono">
                          {timeInfo.formatted} ({timeInfo.relative})
                        </span>
                      </div>
                    </div>

                    {/* Metadata Toggle */}
                    {noteContent && (
                      <button
                        onClick={() => toggleExpand(act.id)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Notes Preview or Expanded */}
                  {noteContent && (
                    <div className="pt-1">
                      <p
                        className={`text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {noteContent}
                      </p>
                    </div>
                  )}

                  {/* Additional Metadata Details */}
                  {act.metadata && (act.metadata.durationSeconds || act.metadata.dueDate) && (
                    <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800/60 font-mono">
                      {act.metadata.durationSeconds && (
                        <span>
                          Duration: {Math.floor(act.metadata.durationSeconds / 60)}m{' '}
                          {act.metadata.durationSeconds % 60}s
                        </span>
                      )}
                      {act.metadata.dueDate && <span>Due Date: {act.metadata.dueDate}</span>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CallLoggerModal
        isOpen={isCallModalOpen}
        onClose={() => setIsCallModalOpen(false)}
        entityType={entityType === 'GLOBAL' ? 'DEAL' : entityType}
        entityId={entityId}
        entityName={entityName}
        contactPerson={contactPerson}
        contactPhone={contactPhone}
        onCallLogged={(act) => {
          if (onActivityAdded) onActivityAdded(act);
        }}
      />

      <FollowUpModal
        isOpen={isFollowupModalOpen}
        onClose={() => setIsFollowupModalOpen(false)}
        entityType={entityType === 'GLOBAL' ? 'DEAL' : entityType}
        entityId={entityId}
        entityName={entityName}
        onSaved={(fol) => {
          if (onActivityAdded) {
            onActivityAdded({
              id: fol.id,
              activityType: 'TASK',
              title: `Follow-up Created: ${fol.title}`,
              actor: fol.owner,
              timestamp: new Date().toISOString(),
              metadata: {
                dueDate: fol.dueDate,
                notes: fol.notes,
              },
            });
          }
        }}
      />
    </div>
  );
};
