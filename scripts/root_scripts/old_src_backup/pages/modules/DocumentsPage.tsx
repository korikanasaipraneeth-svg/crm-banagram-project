import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { CRMDocument } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  FolderOpen,
  FileText,
  Download,
  Plus,
  Search,
  Lock,
  Building2
} from 'lucide-react';

export const DocumentsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [documents, setDocuments] = useState<CRMDocument[]>(() =>
    crmStorage.getDocuments(tenantId, isPlatformAdmin)
  );

  const handleExportExcel = () => {
    const headers = ['Document ID', 'Title', 'Category', 'File Size', 'Customer Name', 'Uploaded By', 'Uploaded At'];
    const rows = documents.map(d => [
      d.id,
      d.title,
      d.category,
      d.fileSize,
      d.customerName || 'Platform General',
      d.uploadedBy,
      new Date(d.uploadedAt).toLocaleDateString()
    ]);
    exportToExcel('Documents_Repository_Manifest', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Title', 'Category', 'File Size', 'Customer Name', 'Uploaded By', 'Uploaded At'];
    const rows = documents.map(d => [
      d.title,
      d.category,
      d.fileSize,
      d.customerName || 'Platform General',
      d.uploadedBy,
      new Date(d.uploadedAt).toLocaleDateString()
    ]);
    exportToPdf('Enterprise Documents & Contract Repository Manifest', 'Multi-tenant document storage audit and inventory', headers, rows, 'Documents_Repository_Manifest');
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Enterprise Documents & Contract Repository
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Secure multi-tenant object storage with automated SHA-256 integrity validation and role access restrictions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={documents.length === 0}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
            Authorized Tenant Documents ({documents.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Document Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4">Customer Account</th>
                <th className="py-3 px-4">Uploaded By</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {documents.map(doc => (
                <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-brand-blue" />
                      <span className="font-bold text-slate-900 dark:text-white">{doc.title}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant="neutral" size="sm">{doc.category}</Badge>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">{doc.fileSize}</td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                    {doc.customerName || 'Platform General'}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">{doc.uploadedBy}</td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => alert(`Downloading verified document: ${doc.title}`)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-700 dark:text-slate-200 font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
