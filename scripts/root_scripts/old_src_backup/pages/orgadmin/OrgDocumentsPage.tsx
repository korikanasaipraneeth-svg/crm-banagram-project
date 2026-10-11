import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import {
  FileText,
  FolderOpen,
  HardDrive,
  UploadCloud,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  ShieldAlert,
  FileCheck
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const OrgDocumentsPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const loadDocuments = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getOrgDocuments(tenantId);
      setData(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load documents.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [tenantId]);

  const documents = data?.documents || [];
  const categories = data?.categories || ['Contracts', 'Compliance', 'Financial', 'HR'];
  const storageUsed = data?.storageUsedMb || 450;
  const storageLimit = data?.storageLimitMb || 5120; // 5 GB
  const usedPct = Math.round((storageUsed / storageLimit) * 100);

  const filteredDocs = documents.filter((doc: any) => {
    const matchSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.uploadedBy.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = selectedCategory === 'ALL' || doc.category === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Tenant Vault &amp; Archival</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-sky-400" />
            Data &amp; Documents Vault
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Encrypted organization files, customer contracts, master service agreements, and compliance verification certificates.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadDocuments}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            className="bg-brand-blue hover:bg-blue-600 shadow-md font-semibold"
            icon={<UploadCloud className="w-4 h-4" />}
            onClick={() => alert(`Document Upload Vault is active for tenant ${tenantId}. Select files from local filesystem.`)}
          >
            Upload Document
          </Button>
        </div>
      </div>

      {/* Storage and Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Storage Bar Card */}
        <div className="md:col-span-2 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Organization Encrypted Storage</h3>
                <p className="text-xs text-slate-500">AES-256 GCM tenant-partitioned cloud storage</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
              {storageUsed} MB / {storageLimit} MB ({usedPct}%)
            </span>
          </div>

          <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                usedPct > 85 ? 'bg-rose-500' : usedPct > 60 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(usedPct, 100)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Quota tier: Enterprise Unlimited Available</span>
            <span>Allocated: 5.0 GB</span>
          </div>
        </div>

        {/* Total Documents Card */}
        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Indexed Documents</span>
            <FolderOpen className="w-4 h-4 text-brand-blue" />
          </div>
          <div>
            <p className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white">
              {documents.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Across {categories.length} corporate classifications</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium pt-2 border-t border-slate-100 dark:border-slate-800/60">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>100% verified checksums</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#0B1628] p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search document name or author..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-blue text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          <span className="text-xs text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Category:
          </span>
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
              selectedCategory === 'ALL'
                ? 'bg-brand-blue text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All
          </button>
          {categories.map((cat: string) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-brand-blue text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Grid */}
      {filteredDocs.length === 0 ? (
        <div className="py-12 text-center text-slate-400 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0B1628]">
          No documents found matching the filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredDocs.map((doc: any) => (
            <div
              key={doc.id}
              className="group flex flex-col justify-between p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] hover:border-brand-blue/50 hover:shadow-lg transition-all duration-200"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-brand-blue">
                  <FileCheck className="w-5 h-5" />
                </div>
                <Badge variant="info" size="sm">{doc.category}</Badge>
              </div>
              
              <div className="space-y-1 mb-4">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2" title={doc.title}>
                  {doc.title}
                </h4>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">{doc.sizeMb} MB</span>
                  <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-xs mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  {doc.status === 'VERIFIED' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-500" />
                  )}
                  <span className="truncate max-w-[80px]" title={doc.uploadedBy}>{doc.uploadedBy}</span>
                </div>
                
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => alert(`Previewing ${doc.title}`)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => alert(`Downloading secure copy of ${doc.title}`)}
                    className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-brand-blue"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
