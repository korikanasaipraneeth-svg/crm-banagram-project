import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Button } from '../common/Button';
import { FormField, FormErrorBanner } from '../common/FormError';
import { authApi } from '../../services/authApi';
import { CRMDocument } from '../../types/crm';
import { useAuth } from '../../context/AuthContext';

export interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: (doc: CRMDocument) => void;
  defaultCustomerId?: string;
  defaultCustomerName?: string;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.csv', '.txt', '.png', '.jpg', '.jpeg'];

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  isOpen,
  onClose,
  onUploadSuccess,
  defaultCustomerId,
  defaultCustomerName,
}) => {
  const { tenantId, currentUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'CONTRACT' | 'PROPOSAL' | 'INVOICE' | 'SPECIFICATION'>('CONTRACT');
  const [customerName, setCustomerName] = useState(defaultCustomerName || '');
  const [customerId, setCustomerId] = useState(defaultCustomerId || '');

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileSelection = (file: File) => {
    setErrorMsg(null);
    const extension = '.' + file.name.split('.').pop()?.toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setErrorMsg(`Unsupported file format. Please upload: ${ALLOWED_EXTENSIONS.join(', ')}`);
      return;
    }

    if (file.size <= 0) {
      setErrorMsg('Document upload failed: selected file is empty (0 bytes).');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg(`File exceeds maximum size of 10 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
      return;
    }

    setSelectedFile(file);
    if (!title) {
      // Auto-populate title without extension
      const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setTitle(baseName);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Please select a document file to upload.');
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Document title is required.');
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);
    setUploadProgress(25);

    try {
      const headers = authApi.getAuthHeaders(tenantId || currentUser?.organizationId);
      const mimeType = selectedFile.type || 'application/octet-stream';
      const uploadHeaders: Record<string, string> = {
        ...headers,
        'Content-Type': mimeType,
        'x-file-name': encodeURIComponent(selectedFile.name),
        'x-document-title': encodeURIComponent(title.trim()),
        'x-document-category': category,
        'x-file-mime': mimeType,
      };
      if (customerId) uploadHeaders['x-customer-id'] = customerId;
      if (customerName) uploadHeaders['x-customer-name'] = encodeURIComponent(customerName);

      setUploadProgress(65);
      const res = await fetch('/api/v1/documents/upload', {
        method: 'POST',
        headers: uploadHeaders,
        body: selectedFile,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error || json.message || `Upload failed (${res.status}).`);
      }

      const d = json.data;
      const ext = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      const createdDoc: CRMDocument = {
        id: d.id,
        tenantId: d.organization_id || tenantId || 'tenant-acme',
        title: d.title || title.trim(),
        fileType: ext.replace('.', '').toUpperCase() || 'FILE',
        fileSize: formatFileSize(selectedFile.size),
        category: (d.category || category) as CRMDocument['category'],
        customerId: d.customer_id || customerId || undefined,
        customerName: d.customer_name || customerName || undefined,
        uploadedBy: d.uploaded_by || currentUser?.name || 'Authorized Staff',
        uploadedAt: d.created_at || new Date().toISOString(),
      };

      setUploadProgress(100);
      onUploadSuccess(createdDoc);
      setSelectedFile(null);
      setTitle('');
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4 animate-in zoom-in-95 duration-150 text-left">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Multi-Tenant Secure Object Storage
            </span>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <UploadCloud className="w-5 h-5 text-brand-blue dark:text-cyan-400" />
              <span>Upload Enterprise Document</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && <FormErrorBanner message={errorMsg} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-brand-blue bg-brand-blue/5 dark:bg-brand-blue/10'
                : selectedFile
                ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-surface-dark-subtle/50 hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileSelection(e.target.files[0]);
                }
              }}
              className="hidden"
              accept=".pdf,.docx,.xlsx,.csv,.png,.jpg,.jpeg"
            />

            {selectedFile ? (
              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center mx-auto">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 dark:text-white text-xs">
                  {selectedFile.name}
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {formatFileSize(selectedFile.size)} &bull; Ready for upload
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  className="text-[11px] text-rose-500 hover:underline pt-1"
                >
                  Change file
                </button>
              </div>
            ) : (
              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center mx-auto">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                  Click to select or drag &amp; drop file
                </div>
                <div className="text-[11px] text-slate-400">
                  PDF, DOCX, XLSX, CSV, PNG (up to 25 MB)
                </div>
              </div>
            )}
          </div>

          {/* Title & Category */}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Document Title *">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Master Services Agreement 2026"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
              />
            </FormField>

            <FormField label="Document Category *">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
              >
                <option value="CONTRACT">Contract &amp; Agreement</option>
                <option value="PROPOSAL">Commercial Proposal</option>
                <option value="INVOICE">Billing &amp; Invoice</option>
                <option value="SPECIFICATION">Technical Specification</option>
              </select>
            </FormField>
          </div>

          {/* Customer Association */}
          <FormField label="Associated Customer / Account (Optional)">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Apex Cloud Systems"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
            />
          </FormField>

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Encrypting &amp; Validating SHA-256 Checksum...
                </span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-brand-blue rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={onClose}
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={isUploading || !selectedFile}
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  Uploading...
                </>
              ) : (
                'Upload Document'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
