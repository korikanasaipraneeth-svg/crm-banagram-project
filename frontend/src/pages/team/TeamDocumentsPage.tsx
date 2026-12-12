import React, { useState, useEffect, useRef } from 'react';
import { teamApi, TeamDocument } from '../../services/teamApi';
import { authApi } from '../../services/authApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import {
  FolderOpen,
  FileText,
  Download,
  Plus,
  Search,
  CheckCircle2,
  FileSpreadsheet,
  FileCode2,
  FileBox,
  FileImage,
  UploadCloud,
  File
} from 'lucide-react';

export const TeamDocumentsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [documents, setDocuments] = useState<TeamDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newDoc, setNewDoc] = useState({
    title: '',
    category: 'Playbook' as TeamDocument['category'],
    fileType: 'PDF',
    size: '1.4 MB',
  });
  const [liveSynced, setLiveSynced] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file?: globalThis.File | null) => {
    if (!file) return;
    setSelectedFileName(file.name);
    const ext = file.name.split('.').pop()?.toUpperCase() || 'PDF';
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setNewDoc((prev) => ({
      ...prev,
      title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
      fileType: ['PDF', 'DOCX', 'XLSX', 'PPTX', 'PNG'].includes(ext) ? ext : prev.fileType,
      size: sizeLabel,
    }));
  };

  const handleDownload = async (doc: TeamDocument) => {
    try {
      let blob: Blob | null = null;
      if (doc.downloadUrl && doc.downloadUrl !== '#') {
        const res = await fetch(doc.downloadUrl, { headers: authApi.getAuthHeaders() });
        if (res.ok) {
          blob = await res.blob();
        }
      }
      if (!blob) {
        const content = [
          `Title: ${doc.title}`,
          `Category: ${doc.category}`,
          `Format: ${doc.fileType}`,
          `Size: ${doc.size}`,
          `Uploaded By: ${doc.uploadedBy}`,
          `Updated At: ${doc.updatedAt}`,
        ].join('\n');
        blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(doc.title || 'resource').replace(/[^a-zA-Z0-9._-]+/g, '_')}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading document:', err);
    }
  };

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getDocuments();
      setDocuments(res || []);
    } catch (err) {
      console.error('Error fetching documents:', err);
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
    const unsubscribe = teamApi.subscribeToTeamEvents(() => {
      setLiveSynced(true);
      fetchDocs();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!documents?.length) return;
    const headers = ['Title', 'Category', 'File Format', 'Size', 'Uploaded By', 'Last Updated', 'Download URL'];
    const rows = documents.map(d => [d.title, d.category, d.fileType, d.size, d.uploadedBy, d.updatedAt, d.downloadUrl]);
    exportToExcel('Squad_Knowledge_Documents.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!documents?.length) return;
    const headers = ['Title', 'Category', 'Format', 'Size', 'Uploaded By'];
    const rows = documents.map(d => [d.title, d.category, d.fileType, d.size, d.uploadedBy]);
    exportToPdf('Squad Knowledge & Playbooks Catalog', 'Enterprise Sales Battlecards & Contract Assets', headers, rows, 'Squad_Documents.pdf');
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDoc.title) return;

    try {
      await teamApi.uploadDocument(newDoc);
      setIsUploadModalOpen(false);
      setSelectedFileName('');
      setNewDoc({
        title: '',
        category: 'Playbook',
        fileType: 'PDF',
        size: '1.4 MB',
      });
      fetchDocs();
    } catch (err) {
      console.error('Error uploading document:', err);
    }
  };

  const filteredDocs = documents.filter(d => {
    const matchesSearch = (d?.title || '').toLowerCase().includes((search || '').toLowerCase()) || (d?.category || '').toLowerCase().includes((search || '').toLowerCase());
    const matchesCategory = categoryFilter === 'all' || d.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getFileIcon = (fileType: string) => {
    switch (fileType?.toUpperCase()) {
      case 'PDF': return <FileText className="w-6 h-6 text-red-500" />;
      case 'XLSX':
      case 'CSV': return <FileSpreadsheet className="w-6 h-6 text-emerald-500" />;
      case 'DOCX': return <FileText className="w-6 h-6 text-blue-500" />;
      case 'PPTX': return <FileBox className="w-6 h-6 text-orange-500" />;
      case 'PNG':
      case 'JPG': return <FileImage className="w-6 h-6 text-purple-500" />;
      default: return <File className="w-6 h-6 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="relative p-6 rounded-3xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 border border-slate-200 dark:border-border-dark shadow-sm overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <FolderOpen className="w-48 h-48 text-amber-500" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="gold" size="sm">Knowledge Assets</Badge>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Primary Squad'}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE SYNC
              </span>
            </div>
            <h1 className="text-3xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-3 mt-2">
              <div className="p-2 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl shadow-lg">
                <FolderOpen className="w-6 h-6 text-white" />
              </div>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">Team Resources & Documents</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl">
              Enterprise battlecards, objection handling playbooks, contract templates, and pricing calculators.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2 flex-wrap">
            <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsUploadModalOpen(true)}
              icon={<UploadCloud className="w-4 h-4" />}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg hover:shadow-amber-500/25 transition-all text-white border-none"
            >
              Upload Resource
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search battlecards, templates, playbooks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 w-full focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-slate-500 dark:text-slate-400 text-sm font-medium">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-elevated text-slate-700 dark:text-slate-200 font-semibold focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm"
          >
            <option value="all">All Categories</option>
            <option value="Battlecard">Battlecard</option>
            <option value="Playbook">Playbook</option>
            <option value="Pricing">Pricing</option>
            <option value="Template">Template</option>
            <option value="Compliance">Compliance</option>
          </select>
        </div>
      </div>

      {/* Grid of Documents */}
      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin shadow-lg" />
        </div>
      ) : !documents || documents.length === 0 ? (
        <div className="p-16 text-center rounded-3xl border-2 border-dashed border-slate-300 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-elevated/50 flex flex-col items-center justify-center gap-3 animate-in fade-in zoom-in duration-500">
          <div className="p-4 bg-amber-500/10 rounded-full">
            <FolderOpen className="w-12 h-12 text-amber-500" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No resources found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">Upload playbooks, templates, and battlecards to empower your squad.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDocs.map((doc, idx) => (
            <div
              key={doc.id}
              className="group relative p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm flex flex-col justify-between gap-4 transition-all duration-300 hover:shadow-md hover:-translate-y-1 hover:border-amber-500/40 animate-in fade-in slide-in-from-bottom-2"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated border border-slate-100 dark:border-slate-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  {getFileIcon(doc.fileType)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                      {doc.category}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                      {doc.fileType}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors" title={doc.title}>
                    {doc.title}
                  </h3>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-border-dark flex items-center justify-between mt-auto">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-col">
                  <span>{doc.size}</span>
                  <span className="text-[10px]">by {doc.uploadedBy}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated border border-slate-200 dark:border-border-dark hover:bg-amber-50 dark:hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-200 dark:hover:border-amber-500/30 text-slate-600 dark:text-slate-300 transition-all shadow-sm"
                  title="Download resource"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-4">
              <h3 className="font-bold text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-amber-500" />
                Upload Squad Resource
              </h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
                &times;
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q4 Competitor Feature Matrix"
                  value={newDoc.title}
                  onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder:text-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">Category</label>
                  <select
                    value={newDoc.category}
                    onChange={(e) => setNewDoc({ ...newDoc, category: e.target.value as any })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                  >
                    <option value="Battlecard">Battlecard</option>
                    <option value="Playbook">Playbook</option>
                    <option value="Pricing">Pricing</option>
                    <option value="Template">Template</option>
                    <option value="Compliance">Compliance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">Format</label>
                  <select
                    value={newDoc.fileType}
                    onChange={(e) => setNewDoc({ ...newDoc, fileType: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                  >
                    <option value="PDF">PDF</option>
                    <option value="DOCX">DOCX</option>
                    <option value="XLSX">XLSX</option>
                    <option value="PPTX">PPTX</option>
                    <option value="PNG">PNG</option>
                  </select>
                </div>
              </div>
              
              <div className="pt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.txt"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFileChange(e.dataTransfer.files?.[0] || null);
                  }}
                  className="border-2 border-dashed border-slate-200 dark:border-border-dark rounded-xl p-8 flex flex-col items-center justify-center text-center bg-slate-50/50 dark:bg-surface-dark-elevated/50 hover:bg-slate-50 dark:hover:bg-surface-dark-elevated transition-colors cursor-pointer group"
                >
                  <div className="p-3 bg-amber-500/10 rounded-full group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-6 h-6 text-amber-500" />
                  </div>
                  <span className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-300">
                    {selectedFileName ? `Selected: ${selectedFileName}` : 'Click to browse or drag file here'}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">Supports PDF, DOCX, XLSX, PPTX</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-border-dark">
                <Button variant="outline" size="sm" onClick={() => setIsUploadModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="sm" type="submit" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md text-white border-none">Confirm Upload</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
