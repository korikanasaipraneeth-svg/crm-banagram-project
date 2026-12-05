import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Paperclip,
  Send,
  Users,
  Edit3,
  History,
  Lock,
  Globe,
  Loader2,
  AlertCircle,
  Check,
  X,
  Download,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { realtimeClient } from '../../services/realtimeClient';
import {
  chatterApi,
  ChatterEntityType,
  ChatterMessage,
  ChatterAttachment,
  RecordFollower,
} from '../../services/phase2Api';

export interface RecordChatterProps {
  entityType: ChatterEntityType;
  entityId: string;
  title?: string;
}

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export const RecordChatter: React.FC<RecordChatterProps> = ({ entityType, entityId, title }) => {
  const { currentUser, isCustomer, isOrgAdmin, isPlatformAdmin } = useAuth();

  const [messages, setMessages] = useState<ChatterMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [followers, setFollowers] = useState<RecordFollower[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<'internal' | 'public'>(isCustomer ? 'public' : 'internal');
  const [attachments, setAttachments] = useState<ChatterAttachment[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [showFollowers, setShowFollowers] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const getFollowerUserId = (f: any) => f?.userId || f?.user_id || '';
  const dedupeFollowers = (list: RecordFollower[]): RecordFollower[] => {
    const seen = new Set<string>();
    return (list || []).filter((f: any) => {
      const uid = getFollowerUserId(f) || f?.id;
      if (!uid || seen.has(uid)) return false;
      seen.add(uid);
      return true;
    });
  };

  const isFollowing = followers.some((f) => getFollowerUserId(f) === currentUser?.id);

  const fetchChatter = useCallback(async () => {
    if (!entityId) return;
    setLoading(true);
    setError(null);
    try {
      const [msgRes, folRes] = await Promise.all([
        chatterApi.listMessages(entityType, entityId, { limit: 25, offset: 0 }),
        chatterApi.getFollowers(entityType, entityId),
      ]);
      setMessages(msgRes.data || []);
      setTotal(msgRes.pagination?.total ?? (msgRes.data?.length || 0));
      setFollowers(dedupeFollowers(folRes.data || []));
    } catch (err: any) {
      setError(err?.message || 'Failed to load chatter history.');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    fetchChatter();
  }, [fetchChatter]);

  useEffect(() => {
    const unsubCreate = realtimeClient.on('CHATTER_MESSAGE_CREATED', (evt) => {
      const msg = evt.data as ChatterMessage | undefined;
      if (msg && msg.entityType === entityType && msg.entityId === entityId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [msg, ...prev]));
        setTotal((t) => t + 1);
      }
    });
    const unsubEdit = realtimeClient.on('CHATTER_MESSAGE_EDITED', (evt) => {
      const upd = evt.data as ChatterMessage | undefined;
      if (upd && upd.entityType === entityType && upd.entityId === entityId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === upd.id ? { ...m, body: upd.body, editHistory: upd.editHistory, editedAt: upd.editedAt } : m
          )
        );
      }
    });
    return () => {
      unsubCreate();
      unsubEdit();
    };
  }, [entityType, entityId]);

  const handleLoadMore = async () => {
    try {
      const res = await chatterApi.listMessages(entityType, entityId, {
        limit: 25,
        offset: messages.length,
      });
      setMessages((prev) => [...prev, ...(res.data || [])]);
    } catch (err: any) {
      setError(err?.message || 'Failed to load older messages.');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const validFiles: File[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (!ALLOWED_MIMES.has(f.type)) {
        setError(`Unsupported file type: ${f.type || f.name}. Allowed: PDF, PNG, JPEG, WEBP, TXT, CSV, DOCX, XLSX.`);
        continue;
      }
      if (f.size > 10 * 1024 * 1024) {
        setError(`File "${f.name}" exceeds the 10 MB limit.`);
        continue;
      }
      validFiles.push(f);
    }
    e.target.value = '';
    if (validFiles.length === 0) return;

    setUploadingFiles(true);
    setError(null);
    try {
      const res = await chatterApi.uploadAttachments(entityType, entityId, validFiles);
      setAttachments((prev) => [...prev, ...(res.data || [])]);
    } catch (err: any) {
      setError(err?.message || 'File upload failed.');
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const attachmentIds = attachments.map((a) => a.id).filter(Boolean) as string[];
      const res = await chatterApi.createMessage(entityType, entityId, {
        messageType: visibility === 'internal' ? 'note' : 'comment',
        visibility: isCustomer ? 'public' : visibility,
        body: body.trim(),
        attachmentIds,
      });
      setMessages((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [res.data, ...prev]));
      setTotal((t) => t + 1);
      setBody('');
      setAttachments([]);
      if (!isFollowing && currentUser) {
        const folRes = await chatterApi.getFollowers(entityType, entityId);
        setFollowers(dedupeFollowers(folRes.data || []));
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to post message.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (messageId: string) => {
    if (!editBody.trim()) return;
    setError(null);
    try {
      const res = await chatterApi.editMessage(messageId, editBody.trim());
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, body: res.data.body, editHistory: res.data.editHistory, editedAt: res.data.editedAt }
            : m
        )
      );
      setEditingId(null);
      setEditBody('');
    } catch (err: any) {
      setError(err?.message || 'Failed to edit message.');
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setError(null);
    try {
      await chatterApi.deleteMessage(messageId);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err: any) {
      setError(err?.message || 'Failed to delete message.');
    }
  };

  const handleToggleFollow = async () => {
    if (followLoading) return;
    setFollowLoading(true);
    setError(null);
    try {
      if (isFollowing) {
        await chatterApi.unfollow(entityType, entityId);
        setFollowers((prev) => prev.filter((f) => getFollowerUserId(f) !== currentUser?.id));
      } else {
        const res = await chatterApi.follow(entityType, entityId);
        setFollowers((prev) => dedupeFollowers([...prev, res.data]));
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update follower status.');
    } finally {
      setFollowLoading(false);
    }
  };

  return (
    <section
      aria-label="Record Chatter"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-sm overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1C2E]">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-brand-blue" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {title || 'Record Chatter'}
          </h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
            {total}
          </span>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFollowers((s) => !s)}
            aria-expanded={showFollowers}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{followers.length} Followers</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFollow}
            disabled={followLoading}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
              isFollowing
                ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300'
                : 'bg-brand-blue text-white hover:bg-brand-blue-hover'
            }`}
          >
            {isFollowing ? 'Following' : 'Follow'}
          </button>

          {showFollowers && (
            <div className="absolute right-0 top-9 z-20 w-64 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1C2E] shadow-lg p-3">
              <div className="text-xs font-bold text-slate-900 dark:text-white mb-2">Record Followers</div>
              {followers.length === 0 ? (
                <p className="text-xs text-slate-500">No followers yet.</p>
              ) : (
                <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                  {followers.map((f: any) => (
                    <li key={f.id || getFollowerUserId(f)} className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                      <span className="font-medium truncate">{f.userName || f.user_name}</span>
                      {(f.userEmail || f.user_email) && <span className="text-[10px] text-slate-400 truncate ml-2">{f.userEmail || f.user_email}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        {!isCustomer && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVisibility('internal')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                visibility === 'internal'
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              Internal Note
            </button>
            <button
              type="button"
              onClick={() => setVisibility('public')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                visibility === 'public'
                  ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Globe className="w-3 h-3" aria-hidden="true" />
              Customer Message
            </button>
          </div>
        )}

        <div>
          <label htmlFor={`chatter-input-${entityType}-${entityId}`} className="sr-only">
            Write a note or message
          </label>
          <textarea
            id={`chatter-input-${entityType}-${entityId}`}
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              visibility === 'internal'
                ? 'Log an internal note for your team...'
                : 'Send a message visible to customer...'
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#07111F] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {attachments.map((att, idx) => (
              <span
                key={`${att.storageKey}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300"
              >
                <Paperclip className="w-3 h-3" aria-hidden="true" />
                <span>{att.fileName}</span>
                <button
                  type="button"
                  aria-label={`Remove ${att.fileName}`}
                  onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-blue cursor-pointer">
            <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{uploadingFiles ? 'Uploading...' : 'Attach file'}</span>
            <input type="file" multiple disabled={uploadingFiles} onChange={handleFileSelect} className="sr-only" />
          </label>

          <button
            type="submit"
            disabled={submitting || !body.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{visibility === 'internal' ? 'Log Note' : 'Send Message'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="mx-4 mt-3 flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Timeline */}
      <div className="p-4 space-y-3 max-h-[420px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8 text-xs text-slate-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading chatter...</span>
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center py-6 text-xs text-slate-500">
            No chatter messages yet. Start the conversation above.
          </p>
        ) : (
          messages.map((msg) => {
            const canEdit =
              (msg.authorId === currentUser?.id || isOrgAdmin || isPlatformAdmin) &&
              msg.messageType !== 'system' &&
              msg.messageType !== 'activity_log';
            const isEditing = editingId === msg.id;

            return (
              <div
                key={msg.id}
                className={`rounded-lg border p-3 text-xs ${
                  msg.visibility === 'internal'
                    ? 'border-amber-200/80 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0F1C2E]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white">{msg.authorName}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {msg.messageType}
                    </span>
                    {msg.visibility === 'internal' && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        Internal
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{new Date(msg.createdAt).toLocaleString()}</span>
                    {canEdit && !isEditing && (
                      <>
                        <button
                          type="button"
                          aria-label="Edit message"
                          onClick={() => {
                            setEditingId(msg.id);
                            setEditBody(msg.body);
                          }}
                          className="hover:text-brand-blue"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete message"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    {msg.editHistory?.length > 0 && (
                      <button
                        type="button"
                        aria-label="Toggle edit history"
                        onClick={() => setExpandedHistoryId(expandedHistoryId === msg.id ? null : msg.id)}
                        className="inline-flex items-center gap-0.5 hover:text-brand-blue"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>({msg.editHistory.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2 mt-2">
                    <textarea
                      rows={2}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07111F] p-2 text-xs text-slate-900 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(msg.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand-blue text-white text-xs font-semibold"
                      >
                        <Check className="w-3 h-3" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-700 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">{msg.body}</p>
                )}

                {msg.attachments?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.attachments.map((att, idx) => (
                      <span
                        key={att.id || idx}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>{att.fileName}</span>
                        {att.id && (
                          <>
                            <button
                              type="button"
                              aria-label={`Download ${att.fileName}`}
                              onClick={() => chatterApi.downloadAttachment(att.id!, att.fileName).catch((err) => setError(err?.message || 'Download failed'))}
                              className="text-brand-blue hover:text-brand-blue-hover"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                            {(att.uploadedBy === currentUser?.id || isOrgAdmin || isPlatformAdmin) && (
                              <button
                                type="button"
                                aria-label={`Delete ${att.fileName}`}
                                onClick={async () => {
                                  try {
                                    await chatterApi.deleteAttachment(att.id!);
                                    setMessages((prev) =>
                                      prev.map((m) =>
                                        m.id === msg.id
                                          ? { ...m, attachments: m.attachments.filter((a) => a.id !== att.id) }
                                          : m
                                      )
                                    );
                                  } catch (err: any) {
                                    setError(err?.message || 'Delete failed');
                                  }
                                }}
                                className="text-slate-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                {expandedHistoryId === msg.id && msg.editHistory?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Edit History</div>
                    {msg.editHistory.map((h, i) => (
                      <div key={i} className="text-[11px] text-slate-500">
                        <span className="font-medium">{new Date(h.editedAt).toLocaleString()}:</span> {h.previousBody}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {messages.length < total && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={handleLoadMore}
              className="text-xs font-semibold text-brand-blue hover:underline"
            >
              Load older messages ({total - messages.length} remaining)
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
