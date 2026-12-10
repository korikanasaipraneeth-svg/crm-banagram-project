import React, { useState, useEffect, useRef } from 'react';
import { executiveApi, ExecDocument } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf, downloadDocumentBlob } from '../../utils/exportUtils';
import { FolderOpen, FileText, Download, Upload, RefreshCw, FilePlus, CheckCircle2 } from 'lucide-react';

export const ExecutiveDocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<ExecDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadDocs = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getDocuments();
      setDocuments(data || []);
    } catch (err) {
      console.error('Failed to load documents', err);
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadDocs();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const data = documents || [];
    const headers = ['Document Title', 'Category', 'File Type', 'Size', 'Account', 'Uploaded Date', 'Download Link'];
    const rows = data.map(d => [d.title || 'N/A', d.category || 'N/A', d.fileType || 'N/A', d.size || 'N/A', d.customer || 'N/A', d.uploadedAt || 'N/A', d.downloadUrl || 'N/A']);
    exportToExcel('Executive_Enablement_Documents.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const data = documents || [];
    const headers = ['Document Title', 'Category', 'Format', 'Size', 'Account'];
    const rows = data.map(d => [d.title || 'N/A', d.category || 'N/A', d.fileType || 'N/A', d.size || 'N/A', d.customer || 'General']);
    exportToPdf('Executive Enablement & Proposal Collateral Catalog', 'Sales Battlecards & Security Audit Assets', headers, rows, 'Executive_Documents.pdf');
  };

  const handleUploadDocument = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const sizeStr = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
        : `${Math.round(file.size / 1024)} KB`;

      await executiveApi.uploadDocument({
        title: file.name,
        category: 'Proposal',
        fileType: file.name.split('.').pop()?.toUpperCase() || 'PDF',
        size: sizeStr,
        customer: 'General Collateral',
      });
      showToast(`Document "${file.name}" uploaded successfully.`);
      await loadDocs();
    } catch (err: any) {
      console.error('Error uploading document:', err);
      showToast(err.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept=".pdf,.doc,.docx,.xlsx,.csv,.txt"
      />

      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Sales Enablement</Badge>
            <span className="text-xs text-slate-300">&bull; Documents &amp; Attachments</span>
            {liveSynced && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Proposals, Battlecards &amp; Compliance Assets
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Verified collateral including SOC2 audit attestations, competitive battlecards, and pricing sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="primary"
            size="sm"
            onClick={handleUploadDocument}
            loading={uploading}
            icon={<Upload className="w-3.5 h-3.5" />}
          >
            Upload
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadDocs}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(documents || []).length === 0 && !loading && (
          <div className="col-span-3 p-8 text-center text-slate-500 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark">No documents found.</div>
        )}
        {(documents || []).map(doc => (
          <div
            key={doc.id}
            className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-3.5 text-xs hover:border-brand-blue/40 transition-all flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant={doc.category === 'Proposal' ? 'gold' : doc.category === 'Battlecard' ? 'ai' : 'info'} size="xs">
                  {doc.category}
                </Badge>
                <span className="text-[10px] text-slate-400 font-mono">{doc.size}</span>
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{doc.title}</h4>
              {doc.customer && (
                <p className="text-[11px] text-brand-blue font-semibold">Account: {doc.customer}</p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-border-dark flex items-center justify-between">
              <span className="text-[10px] text-slate-400">{doc.uploadedAt}</span>
              <button
                type="button"
                onClick={() => downloadDocumentBlob({
                  id: doc.id,
                  title: doc.title,
                  category: doc.category,
                  fileType: doc.fileType || 'pdf',
                  content: `Asset Title: ${doc.title}\nCategory: ${doc.category}\nAccount: ${doc.customer || 'General'}\nGenerated via TENANTHRX CRM Enablement Hub.`
                })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-surface-dark-subtle hover:bg-brand-blue hover:text-white font-semibold transition-all flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
export default ExecutiveDocumentsPage;
