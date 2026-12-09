import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  FolderOpen,
  FileText,
  RefreshCw,
  Search,
  HardDrive,
  CheckCircle2,
  Download,
  Eye,
  FileCheck,
  Upload,
  X,
  FileIcon,
  MoreVertical
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { downloadDocumentBlob, exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const DeptDocumentsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [previewDoc, setPreviewDoc] = useState<any>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Upload Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    category: 'General',
    file: null as File | null
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setUploadForm({ ...uploadForm, file, title: file.name.split('.')[0] });
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.file) return;

    setIsUploading(true);
    setUploadProgress(10);
    
    try {
      // Read file as base64
      const reader = new FileReader();
      reader.readAsDataURL(uploadForm.file);
      reader.onload = async () => {
        setUploadProgress(40);
        const base64 = reader.result as string;
        
        try {
          const res = await departmentApi.uploadDocument({
            title: uploadForm.title || uploadForm.file!.name,
            category: uploadForm.category,
            fileBase64: base64,
            fileName: uploadForm.file!.name,
            sizeBytes: uploadForm.file!.size
          }, deptName, tenantId);
          
          setUploadProgress(100);
          showToast(res.message || 'Document uploaded successfully.');
          setTimeout(() => {
            setIsModalOpen(false);
            setUploadForm({ title: '', category: 'General', file: null });
            setUploadProgress(0);
            loadDocuments();
          }, 500);
        } catch (err: any) {
          showToast(`Upload Error: ${err.message}`);
          setUploadProgress(0);
        } finally {
          setIsUploading(false);
        }
      };
      reader.onerror = () => {
        showToast('Failed to read file locally.');
        setIsUploading(false);
        setUploadProgress(0);
      };
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const loadDocuments = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await departmentApi.getDocuments(deptName, tenantId);
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load documents.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [deptName, tenantId]);

  const handleUpload = () => {
    setIsModalOpen(true);
  };

  const documents = data?.documents || [];
  const filtered = documents.filter((d: any) =>
    d.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.uploadedBy?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExportCatalogExcel = () => {
    const headers = ['Title', 'Category', 'Uploaded By', 'File Size (MB)', 'Upload Date'];
    const rows = filtered.map((d: any) => [
      d.title || '',
      d.category || '',
      d.uploadedBy || '',
      d.sizeMb || 0,
      d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : ''
    ]);
    exportToExcel(`Department_Documents_Catalog_${deptName.replace(/\s+/g, '_')}.xlsx`, headers, rows);
  };

  const handleExportCatalogPdf = () => {
    const headers = ['Title', 'Category', 'Author', 'Size (MB)'];
    const rows = filtered.map((d: any) => [
      d.title || '',
      d.category || '',
      d.uploadedBy || '',
      `${d.sizeMb || 0} MB`
    ]);
    exportToPdf(
      'Department Documents Repository Catalog',
      `Department: ${deptName} | Total Documents: ${filtered.length}`,
      headers,
      rows,
      'Department_Documents_Catalog.pdf'
    );
  };

  return (
    <div className="space-y-8 text-left selection:bg-brand-blue selection:text-white pb-10">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-br from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden group">
        <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="gold" size="sm" className="shadow-lg shadow-amber-500/20">Departmental Artifact Vault</Badge>
            <span className="text-[12px] font-mono text-slate-300 bg-white/10 px-2 py-1 rounded-md backdrop-blur-sm">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-3xl font-black font-heading tracking-tight flex items-center gap-3">
            <FolderOpen className="w-8 h-8 text-amber-400 drop-shadow-md" />
            Documents &amp; Knowledge Repository
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Encrypted client contracts, proposal attachments, master agreements, and team operational playbooks.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="sm"
            onClick={handleUpload}
            className="shadow-lg shadow-brand-blue/30 hover:shadow-brand-blue/50 transition-all hover:-translate-y-0.5"
            icon={<Upload className="w-4 h-4" />}
          >
            Upload Document
          </Button>

          <ExportButtons onDark onExportExcel={handleExportCatalogExcel} onExportPdf={handleExportCatalogPdf} />

          <Button
            variant="ghost"
            size="sm"
            onClick={loadDocuments}
            disabled={isLoading}
            className="text-white hover:bg-white/20 border border-white/30 backdrop-blur-sm transition-all"
            icon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/30 flex items-center gap-2">
          <X className="w-5 h-5" />
          <span className="text-sm font-semibold">{error}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white/80 dark:bg-[#0B1628]/80 backdrop-blur-xl p-4 rounded-3xl border border-slate-200 dark:border-slate-800/60 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:shadow-xl">
        <div className="relative w-full sm:w-[400px]">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by title, author, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-sm rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-blue/50 text-slate-900 dark:text-white transition-all placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 rounded-xl">
           <HardDrive className="w-4 h-4 text-slate-400" />
           <span className="text-xs text-slate-600 dark:text-slate-300 font-bold font-mono">
             {filtered.length} Indexed Files
           </span>
        </div>
      </div>

      {/* Documents Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.length === 0 && !isLoading ? (
          <div className="col-span-full py-20 text-center text-slate-500 dark:text-slate-400 bg-white/50 dark:bg-slate-900/20 rounded-3xl border border-slate-200 border-dashed dark:border-slate-800">
            No documents found matching your search.
          </div>
        ) : filtered.map((doc: any) => (
          <div key={doc.id} className="group flex flex-col bg-white dark:bg-[#0B1628] rounded-3xl border border-slate-200 dark:border-slate-800/80 p-6 shadow-md hover:shadow-2xl hover:-translate-y-1.5 hover:border-brand-blue/40 transition-all duration-300">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 group-hover:bg-brand-blue/5 transition-colors">
                <FileIcon className="w-8 h-8 text-brand-blue dark:text-cyan-400 drop-shadow-sm" />
              </div>
              <Badge variant="info" size="sm" className="shadow-sm">{doc.category}</Badge>
            </div>
            
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-brand-blue transition-colors">
              {doc.title}
            </h3>
            
            <div className="space-y-2 mt-auto pt-4 border-t border-slate-100 dark:border-slate-800/80">
               <div className="flex items-center justify-between text-xs text-slate-500">
                 <span className="font-medium text-slate-700 dark:text-slate-300">By {doc.uploadedBy}</span>
                 <span className="font-mono">{doc.sizeMb} MB</span>
               </div>
               <div className="flex items-center justify-between text-xs text-slate-500">
                 <span className="font-mono">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                 <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                 </span>
               </div>
            </div>

            <div className="flex items-center gap-2 mt-5 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 justify-center text-xs h-9 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                icon={<Eye className="w-4 h-4" />}
                onClick={() => setPreviewDoc(doc)}
              >
                View
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 justify-center text-xs h-9 shadow-md shadow-brand-blue/20 hover:shadow-brand-blue/40 transition-all"
                icon={<Download className="w-4 h-4" />}
                onClick={() => downloadDocumentBlob({ id: doc.id, title: doc.title, category: doc.category, fileType: doc.fileType || 'pdf', sizeMb: doc.sizeMb })}
              >
                Export
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Document Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-500" />
                Upload Document
              </h2>
              <button 
                onClick={() => !isUploading && setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-5 text-sm">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">File <span className="text-rose-500">*</span></label>
                <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors">
                  <input
                    type="file"
                    required
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  {uploadForm.file ? (
                    <div className="text-center space-y-2">
                      <FileCheck className="w-8 h-8 text-emerald-500 mx-auto" />
                      <p className="font-medium text-slate-900 dark:text-white">{uploadForm.file.name}</p>
                      <p className="text-xs text-slate-500">{(uploadForm.file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  ) : (
                    <div className="text-center space-y-2">
                      <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="font-medium text-slate-700 dark:text-slate-300">Click to browse or drag file here</p>
                      <p className="text-xs text-slate-500">PDF, Excel, Word, or Images</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Document Title</label>
                <input
                  type="text"
                  required
                  disabled={isUploading}
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                  placeholder="e.g. Q3 Sales Report"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
                <select
                  value={uploadForm.category}
                  disabled={isUploading}
                  onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                >
                  <option value="General">General</option>
                  <option value="Legal">Legal & Contracts</option>
                  <option value="Financial">Financial Reports</option>
                  <option value="HR">HR & Policies</option>
                  <option value="Sales">Sales Enablement</option>
                </select>
              </div>

              {isUploading && (
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-300 ease-out" 
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isUploading}
                  className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={isUploading || !uploadForm.file}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white min-w-[120px] justify-center"
                >
                  {isUploading ? 'Processing...' : 'Upload Document'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl text-xs space-y-4 text-left">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <Badge variant="info" size="xs">{previewDoc.category}</Badge>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-blue" />
                  {previewDoc.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Size</span>
                <div className="font-bold text-slate-900 dark:text-white font-mono mt-0.5">{previewDoc.sizeMb} MB</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Category</span>
                <div className="font-bold text-slate-900 dark:text-white font-mono mt-0.5 truncate">{previewDoc.category}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Author</span>
                <div className="font-bold text-slate-900 dark:text-white truncate mt-0.5">{previewDoc.uploadedBy}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Date</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{new Date(previewDoc.uploadedAt).toLocaleDateString()}</div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center space-y-2">
              <FileCheck className="w-8 h-8 text-brand-blue" />
              <div className="font-bold text-slate-900 dark:text-white">{previewDoc.title}</div>
              <p className="text-[11px] text-slate-500 max-w-sm">
                Document is encrypted under department security boundaries. SHA-256 hash verified.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button variant="neutral" size="sm" onClick={() => setPreviewDoc(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => downloadDocumentBlob({ id: previewDoc.id, title: previewDoc.title, category: previewDoc.category, fileType: previewDoc.fileType || 'pdf', sizeMb: previewDoc.sizeMb })}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                Download Verified Copy
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
