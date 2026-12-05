import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CheckCircle2, FileSignature, PenTool, Plus, RefreshCw } from 'lucide-react';

interface DocSignRequest {
  id: string;
  document_title: string;
  signer_name: string;
  signer_email: string;
  related_entity?: string | null;
  status: string;
  signature_text?: string | null;
  signed_at?: string | null;
  created_at: string;
}

export const DocSignsPage: React.FC = () => {
  const [docs, setDocs] = useState<DocSignRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'signed'>('all');
  const [signingId, setSigningId] = useState<string | null>(null);
  const [signatureText, setSignatureText] = useState('');
  const [submittingSign, setSubmittingSign] = useState(false);

  const [form, setForm] = useState({
    documentTitle: '',
    signerName: '',
    signerEmail: '',
    relatedEntity: '',
  });

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/operations/doc-signs', {
        headers: authApi.getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load signature requests');
      setDocs(data.data || []);
    } catch (err: any) {
      appToast.error('Doc Signs', err.message || 'Unable to load documents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.documentTitle.trim() || !form.signerName.trim() || !form.signerEmail.trim()) {
      appToast.warning('Doc Signs', 'Document title, signer name, and email are required.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/v1/operations/doc-signs', {
        method: 'POST',
        headers: {
          ...authApi.getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentTitle: form.documentTitle.trim(),
          signerName: form.signerName.trim(),
          signerEmail: form.signerEmail.trim(),
          relatedEntity: form.relatedEntity.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create signature request');
      appToast.success('Doc Signs', 'Signature request created.');
      setForm({ documentTitle: '', signerName: '', signerEmail: '', relatedEntity: '' });
      await loadDocs();
    } catch (err: any) {
      appToast.error('Doc Signs', err.message || 'Failed to create request');
    } finally {
      setCreating(false);
    }
  };

  const handleSignSubmit = async (id: string) => {
    if (!signatureText.trim()) {
      appToast.warning('Doc Signs', 'Please enter a signature to complete signing.');
      return;
    }
    setSubmittingSign(true);
    try {
      const res = await fetch(`/api/v1/operations/doc-signs/${id}/sign`, {
        method: 'POST',
        headers: {
          ...authApi.getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ signatureText: signatureText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sign document');
      appToast.success('Doc Signs', 'Document signed successfully.');
      setSigningId(null);
      setSignatureText('');
      await loadDocs();
    } catch (err: any) {
      appToast.error('Doc Signs', err.message || 'Failed to sign document');
    } finally {
      setSubmittingSign(false);
    }
  };

  const filteredDocs = docs.filter((d) =>
    filter === 'all' ? true : d.status.toLowerCase() === filter
  );
  const pendingCount = docs.filter((d) => d.status.toLowerCase() !== 'signed').length;
  const signedCount = docs.filter((d) => d.status.toLowerCase() === 'signed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileSignature className="w-6 h-6 text-indigo-600" />
            Doc Signs
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Send agreements for electronic signature and track signed documents.
          </p>
        </div>
        <Button variant="secondary" onClick={loadDocs} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Total Documents</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{docs.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-amber-600 uppercase">Awaiting Signature</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{pendingCount}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-emerald-600 uppercase">Signed</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{signedCount}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            New Signature Request
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Title</label>
            <input
              type="text"
              value={form.documentTitle}
              onChange={(e) => setForm({ ...form, documentTitle: e.target.value })}
              placeholder="e.g. Master Services Agreement 2026"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Signer Name</label>
            <input
              type="text"
              value={form.signerName}
              onChange={(e) => setForm({ ...form, signerName: e.target.value })}
              placeholder="e.g. Jordan Lee"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Signer Email</label>
            <input
              type="email"
              value={form.signerEmail}
              onChange={(e) => setForm({ ...form, signerEmail: e.target.value })}
              placeholder="jordan@company.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Related Deal / Account (optional)
            </label>
            <input
              type="text"
              value={form.relatedEntity}
              onChange={(e) => setForm({ ...form, relatedEntity: e.target.value })}
              placeholder="e.g. Acme Corp Enterprise Deal"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <Button type="submit" disabled={creating} className="w-full">
            {creating ? 'Sending...' : 'Request Signature'}
          </Button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Signature Queue</h2>
            <div className="flex items-center gap-2">
              {(['all', 'pending', 'signed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition ${
                    filter === tab
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading documents...</div>
          ) : filteredDocs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No documents match this filter yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredDocs.map((doc) => {
                const isSigned = doc.status.toLowerCase() === 'signed';
                return (
                  <div key={doc.id} className="py-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 text-sm">
                            {doc.document_title}
                          </span>
                          <Badge variant={isSigned ? 'success' : 'warning'}>
                            {isSigned ? 'Signed' : 'Pending'}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          Signer: {doc.signer_name} ({doc.signer_email})
                          {doc.related_entity ? ` · ${doc.related_entity}` : ''}
                        </div>
                        {isSigned && doc.signature_text && (
                          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 text-xs font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Signed as &ldquo;{doc.signature_text}&rdquo;
                            {doc.signed_at
                              ? ` on ${new Date(doc.signed_at).toLocaleDateString()}`
                              : ''}
                          </div>
                        )}
                      </div>
                      {!isSigned && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSigningId(signingId === doc.id ? null : doc.id);
                            setSignatureText(doc.signer_name);
                          }}
                        >
                          <PenTool className="w-3.5 h-3.5 mr-1.5" />
                          Sign Now
                        </Button>
                      )}
                    </div>

                    {signingId === doc.id && !isSigned && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={signatureText}
                          onChange={(e) => setSignatureText(e.target.value)}
                          placeholder="Type full legal name to sign"
                          className="flex-1 min-w-[200px] px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <Button
                          size="sm"
                          onClick={() => handleSignSubmit(doc.id)}
                          disabled={submittingSign}
                        >
                          {submittingSign ? 'Signing...' : 'Confirm Signature'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSigningId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
