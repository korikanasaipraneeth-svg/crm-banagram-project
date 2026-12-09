import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Download,
  Edit2,
  Trash2,
  Eye,
  ShieldCheck,
  Calendar,
  User,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { FormField } from '../common/FormError';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CRMDocument } from '../../types/crm';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';

function resolveDocumentExt(fileType?: string, fileName?: string): string {
  const ft = String(fileType || '').trim().toLowerCase();
  const mimeMap: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'text/plain': 'txt',
    'text/csv': 'csv',
    'application/json': 'json',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  };
  const cleanFt = ft.split(';')[0].trim();
  if (mimeMap[cleanFt]) return mimeMap[cleanFt];
  if (cleanFt && !cleanFt.includes('/')) return cleanFt.replace(/^\./, '');
  if (fileName && fileName.includes('.')) {
    return fileName.split('.').pop()!.toLowerCase();
  }
  return cleanFt || 'pdf';
}

export interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: CRMDocument | null;
  onDownload: (doc: CRMDocument) => void;
  onRename: (doc: CRMDocument) => void;
  onDelete: (doc: CRMDocument) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  document: doc,
  onDownload,
  onRename,
  onDelete,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !doc) {
      setPreviewUrl(null);
      setTextPreview(null);
      setPreviewError(null);
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;

    const loadPreview = async () => {
      setPreviewLoading(true);
      setPreviewError(null);
      setTextPreview(null);
      try {
        const localDataUrl = (doc as any).fileDataUrl || (doc as any).dataUrl || (doc as any).url;
        if (localDataUrl && typeof localDataUrl === 'string') {
          const ext = (doc.fileType || '').toLowerCase();
          if (localDataUrl.startsWith('data:text/') || ['txt', 'csv', 'json', 'md', 'log'].includes(ext)) {
            const res = await fetch(localDataUrl);
            const text = await res.text();
            if (!cancelled) setTextPreview(text);
          } else {
            if (!cancelled) setPreviewUrl(localDataUrl);
          }
          return;
        }

        const token = authApi.getToken();
        const tenantId = authApi.getTenantId() || 'tenant-acme';
        const res = await fetch(`/api/v1/documents/${encodeURIComponent(doc.id)}/download?inline=1`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'x-tenant-id': tenantId,
          },
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => null);
          throw new Error(errJson?.error || errJson?.message || `Document not found or unavailable (${res.status})`);
        }
        const blob = await res.blob();
        if (cancelled) return;

        const contentType = (res.headers.get('content-type') || blob.type || '').toLowerCase();
        const ext = resolveDocumentExt(doc.fileType, (doc as any).fileName);
        if (['txt', 'csv', 'json', 'md', 'log'].includes(ext) || contentType.startsWith('text/') || contentType.includes('json')) {
          const text = await blob.text();
          if (!cancelled) setTextPreview(text);
        } else {
          objectUrl = URL.createObjectURL(blob);
          setPreviewUrl(objectUrl);
        }
      } catch (err: any) {
        if (!cancelled) {
          setPreviewError(err?.message || 'Unable to load document preview.');
        }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    };

    loadPreview();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isOpen, doc?.id]);

  if (!isOpen || !doc) return null;

  const ext = resolveDocumentExt(doc.fileType, (doc as any).fileName);
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext);
  const isPdf = ext === 'pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-5 animate-in zoom-in-95 duration-150 text-left">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Badge variant="blue" size="xs">
                {doc.category}
              </Badge>
              <span className="text-[10px] font-mono text-slate-400">ID: {doc.id}</span>
            </div>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 mt-1">
              <FileText className="w-4 h-4 text-brand-blue" />
              <span>{doc.title}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Document Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Format</div>
            <div className="font-bold text-slate-900 dark:text-white font-mono mt-0.5">
              {doc.fileType}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">File Size</div>
            <div className="font-bold text-slate-900 dark:text-white font-mono mt-0.5">
              {doc.fileSize}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Uploaded By</div>
            <div className="font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {doc.uploadedBy}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Date</div>
            <div className="font-bold text-slate-900 dark:text-white mt-0.5">
              {new Date(doc.uploadedAt).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Live Document Preview Canvas */}
        <div className="border border-slate-200 dark:border-border-dark rounded-2xl p-4 bg-slate-100/50 dark:bg-surface-dark-subtle flex flex-col items-center justify-center text-center min-h-[240px]">
          {previewLoading ? (
            <div className="flex flex-col items-center gap-2 py-8">
              <div className="w-7 h-7 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Loading secure document preview...</span>
            </div>
          ) : previewError ? (
            <div className="py-6 space-y-2">
              <p className="text-xs font-semibold text-rose-500">{previewError}</p>
              <p className="text-[11px] text-slate-400">You can still download a verified copy below.</p>
            </div>
          ) : textPreview !== null ? (
            <pre className="w-full max-h-[380px] overflow-auto text-left text-xs font-mono p-4 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-800 whitespace-pre-wrap break-words">
              {textPreview}
            </pre>
          ) : isImage && previewUrl ? (
            <img
              src={previewUrl}
              alt={doc.title}
              className="max-h-[400px] w-auto mx-auto rounded-xl object-contain shadow-sm"
            />
          ) : isPdf && previewUrl ? (
            <iframe
              src={previewUrl}
              title={doc.title}
              className="w-full h-[420px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
            />
          ) : (
            <div className="py-6 space-y-3 flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-surface-dark shadow-sm flex items-center justify-center text-brand-blue border border-slate-200 dark:border-border-dark">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                  {doc.title}.{doc.fileType.toLowerCase()}
                </div>
                <p className="text-[11px] text-slate-400 max-w-sm mt-0.5">
                  Inline preview is not available for .{doc.fileType.toLowerCase()} files. Click Download Verified Copy below to open locally.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>Anti-virus scanned &bull; Tamper proof</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
          <Button
            variant="danger"
            size="sm"
            onClick={() => onDelete(doc)}
            icon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Delete
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onRename(doc)}
              icon={<Edit2 className="w-3.5 h-3.5" />}
            >
              Rename
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onDownload(doc)}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Download Verified Copy
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface RenameDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: CRMDocument | null;
  onRenamed: (newTitle: string) => void;
}

export const RenameDocumentModal: React.FC<RenameDocumentModalProps> = ({
  isOpen,
  onClose,
  document: doc,
  onRenamed,
}) => {
  const [newTitle, setNewTitle] = useState(doc?.title || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNewTitle(doc?.title || '');
    setError(null);
  }, [doc?.id, isOpen]);

  if (!isOpen || !doc) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setError('Document title cannot be empty.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/documents/${encodeURIComponent(doc.id)}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ title: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || `Rename failed (${res.status})`);
      }
      appToast.success('Document renamed.');
      onRenamed(trimmed);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to rename document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4 animate-in zoom-in-95 duration-150 text-left">
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Edit2 className="w-4 h-4 text-brand-blue" />
              <span>Rename Document</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Document Title *" error={error || undefined}>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                setError(null);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
            />
          </FormField>

          <div className="flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <Button variant="ghost" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={saving} loading={saving}>
              Save Title
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * Universal document download helper that generates a clean blob download
 * rather than displaying a browser alert().
 */
export async function downloadDocumentFile(doc: CRMDocument) {
  const ext = resolveDocumentExt(doc.fileType, (doc as any).fileName);
  const filename = `${(doc.title || 'document').replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext || 'pdf'}`;

  const localDataUrl = (doc as any).fileDataUrl || (doc as any).dataUrl || (doc as any).url;
  if (localDataUrl && typeof localDataUrl === 'string') {
    const link = document.createElement('a');
    link.href = localDataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  try {
    const token = authApi.getToken();
    const tenantId = authApi.getTenantId() || 'tenant-acme';
    const res = await fetch(`/api/v1/documents/${encodeURIComponent(doc.id)}/download`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-tenant-id': tenantId,
      },
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.error || errJson?.message || `Download failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err: any) {
    appToast.error(err?.message || 'Failed to download document.');
  }
}
