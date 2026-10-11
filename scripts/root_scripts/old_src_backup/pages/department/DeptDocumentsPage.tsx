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

export const DeptDocumentsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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
    alert('Mock: Opening document upload modal...');
  };

  const documents = data?.documents || [];
  const filtered = documents.filter((d: any) =>
    d.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.uploadedBy?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 text-left selection:bg-brand-blue selection:text-white pb-10">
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
                onClick={() => alert(`Previewing ${doc.title}`)}
              >
                View
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 justify-center text-xs h-9 shadow-md shadow-brand-blue/20 hover:shadow-brand-blue/40 transition-all"
                icon={<Download className="w-4 h-4" />}
                onClick={() => alert(`Downloading secure copy of ${doc.title}`)}
              >
                Export
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
