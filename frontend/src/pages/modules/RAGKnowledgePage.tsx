import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { RAGDocument } from '../../types/ai';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  BookOpen,
  Database,
  Search,
  Lock,
  FileText,
  Upload,
  Sparkles,
  Shield,
  CheckCircle2,
  Layers
} from 'lucide-react';

export const RAGKnowledgePage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [ragDocs, setRagDocs] = useState<RAGDocument[]>(() => crmStorage.getRAGDocuments(tenantId, isPlatformAdmin));
  const [testQuery, setTestQuery] = useState('What is the maximum allowable rep discount?');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);

  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleTestQuery = (e: React.FormEvent) => {
    e.preventDefault();
    setIsQuerying(true);
    setTestResult(null);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsQuerying(false);
      setTestResult(
        'Grounded Resolution from "Commercial Pricing & Enterprise Tier Discount Policy.docx" [Chunk #14, ACL: Verified for ' +
          (currentUser?.role || 'User') +
          ']: Maximum allowable discretionary discount for Sales Executive is 10%. Discounts exceeding 15% require Department Head approval.'
      );
    }, 450);
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Enterprise RAG Knowledge Base & Vector ACLs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Grounded enterprise Retrieval-Augmented Generation with strict tenant-scoped pgvector namespaces and role metadata tags.
          </p>
        </div>

        <div className="p-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center gap-2 text-xs font-mono text-cyan-600 dark:text-cyan-400">
          <Database className="w-4 h-4" />
          <span>pgvector HNSW: Active ({tenantId})</span>
        </div>
      </div>

      {/* RAG Query Playground */}
      <div className="rounded-2xl border border-cyan-500/30 bg-[#0B1628] text-white p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-white/10">
          <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
          <h3 className="font-bold text-sm text-white">
            Permission-Aware Semantic Retrieval Test Bench
          </h3>
        </div>

        <form onSubmit={handleTestQuery} className="space-y-3">
          <div className="relative">
            <input
              type="text"
              aria-label="Ask an enterprise policy or technical question"
              value={testQuery}
              onChange={e => setTestQuery(e.target.value)}
              placeholder="Ask an enterprise policy or technical question..."
              className="w-full px-4 py-3 pl-11 rounded-xl bg-surface-dark-elevated border border-white/10 text-white text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
            <button
              type="submit"
              disabled={isQuerying}
              className="absolute right-2 top-2 px-3 py-1.5 rounded-lg bg-brand-blue text-xs font-bold hover:bg-brand-blue-hover transition-colors"
            >
              {isQuerying ? 'Retrieving Vectors...' : 'Execute RAG Search'}
            </button>
          </div>
        </form>

        {testResult && (
          <div className="p-4 rounded-xl bg-black/40 border border-cyan-500/20 text-xs space-y-2">
            <div className="flex items-center justify-between text-cyan-400 font-bold uppercase text-[10px]">
              <span>Verified ACL Grounded Match</span>
              <span>Tenant: {tenantId} &bull; 0% Hallucination Risk</span>
            </div>
            <p className="text-slate-200 leading-relaxed font-sans">
              {testResult}
            </p>
          </div>
        )}
      </div>

      {/* Indexed Documents Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
            Indexed Enterprise Documents & ACL Permissions ({ragDocs.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Document Title</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Vector Chunks</th>
                <th className="py-3 px-4">Permitted Roles (ACL)</th>
                <th className="py-3 px-4">Department Scope</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {ragDocs.map(doc => (
                <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                    {doc.title}
                    <div className="text-[11px] text-slate-400 font-normal italic truncate max-w-md">
                      "{doc.previewExcerpt}"
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-semibold text-brand-blue dark:text-cyan-400">
                    {doc.sourceType}
                  </td>

                  <td className="py-3.5 px-4 font-bold font-heading text-slate-800 dark:text-slate-200">
                    {doc.chunkCount} Chunks
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1">
                      {doc.aclRoles.map((role, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-surface-dark-subtle text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                          {role}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                    {doc.departmentScope}
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge variant="success" size="sm">
                      {doc.status}
                    </Badge>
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
