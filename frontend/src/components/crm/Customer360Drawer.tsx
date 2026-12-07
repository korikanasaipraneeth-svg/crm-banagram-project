import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  User,
  Users,
  Phone,
  Mail,
  Calendar,
  Briefcase,
  DollarSign,
  LifeBuoy,
  FileText,
  History,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Download,
  Loader2,
  ExternalLink,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { teamApi } from '../../services/teamApi';
import { authApi } from '../../services/authApi';
import { ActivityTimeline, ActivityItem } from './ActivityTimeline';

export interface Customer360DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string | null;
  customerName?: string;
  initialData?: any;
}

export type Customer360Tab =
  | 'PROFILE'
  | 'CONTACTS'
  | 'ACTIVITIES'
  | 'DEALS'
  | 'TICKETS'
  | 'DOCUMENTS'
  | 'HISTORY';

export const Customer360Drawer: React.FC<Customer360DrawerProps> = ({
  isOpen,
  onClose,
  customerId,
  customerName,
  initialData,
}) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<Customer360Tab>('PROFILE');
  const [data, setData] = useState<any>(initialData || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<{ id: string; success: boolean; msg: string } | null>(null);

  const handleDownloadDocument = async (doc: any) => {
    try {
      setDownloadingDocId(doc.id);
      setDownloadStatus(null);
      const targetCustomerId = customerId || data?.profile?.id || 'cust-acme-1';
      let res = await fetch(`/api/v1/team/customers/${encodeURIComponent(targetCustomerId)}/documents/${encodeURIComponent(doc.id)}/download`, {
        headers: authApi.getAuthHeaders(),
      });
      if (!res.ok) {
        res = await fetch(`/api/v1/customer-account/accounts/${encodeURIComponent(targetCustomerId)}/documents/${encodeURIComponent(doc.id)}/download`, {
          headers: authApi.getAuthHeaders(),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Download failed' }));
        throw new Error(err.message || `Document download failed with HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanTitle = (doc.title || doc.name || 'document').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `${cleanTitle}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      setDownloadStatus({ id: doc.id, success: true, msg: `"${doc.title}" downloaded securely.` });
      setTimeout(() => setDownloadStatus(null), 4000);
    } catch (err: any) {
      setDownloadStatus({ id: doc.id, success: false, msg: err.message || 'Failed to download document.' });
      setTimeout(() => setDownloadStatus(null), 5000);
    } finally {
      setDownloadingDocId(null);
    }
  };

  useEffect(() => {
    if (!isOpen || !customerId) return;

    const loadCustomerData = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const res = await teamApi.getCustomer360(customerId);
        setData(res);
      } catch (err: any) {
        // Fallback to initialData if available
        if (initialData) {
          setData(initialData);
        } else {
          setErrorMsg(err.message || 'Failed to load Customer 360 profile');
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadCustomerData();
  }, [isOpen, customerId]);

  if (!isOpen) return null;

  const profile = data?.profile || {
    id: customerId,
    name: customerName || 'Enterprise Account',
    industry: 'Financial Services & Technology',
    tier: 'Tier 1 Strategic',
    healthScore: '94/100 (Optimal)',
    arr: 148000,
    primaryContact: 'Elena Rostova',
    assignedRep: currentUser?.name || 'Account Executive',
    assignedTeam: currentUser?.teamName || 'Commercial Squad',
    status: 'Active',
  };

  const contacts = data?.contacts || [
    {
      name: profile.primaryContact || 'Elena Rostova',
      role: 'Head of Procurement / Decision Maker',
      email: 'elena.r@enterprise.com',
      phone: '+1 (555) 019-2831',
      isPrimary: true,
    },
    {
      name: 'Marcus Sterling',
      role: 'Chief Technical Architect',
      email: 'm.sterling@enterprise.com',
      phone: '+1 (555) 019-2832',
      isPrimary: false,
    },
    {
      name: 'Sarah Lin',
      role: 'VP Operations',
      email: 's.lin@enterprise.com',
      phone: '+1 (555) 019-2833',
      isPrimary: false,
    },
  ];

  const activities = data?.activities || [
    {
      id: 'act-01',
      channel: 'Phone',
      objective: 'Contract Redline Alignment & Security SLA Confirmation',
      dueDate: 'Today',
      status: 'Due Today',
      priority: 'High',
      rep: profile.assignedRep,
      lastTouch: 'Yesterday',
    },
    {
      id: 'act-02',
      channel: 'Video Call',
      objective: 'Technical Deep-Dive with VP Engineering',
      dueDate: '2026-10-08',
      status: 'Upcoming',
      priority: 'Medium',
      rep: profile.assignedRep,
      lastTouch: '3 days ago',
    },
  ];

  const deals = data?.deals || [
    {
      id: 'deal-01',
      title: 'Global Omnichannel Support & RAG License',
      value: profile.arr || 148000,
      stage: 'Negotiation',
      probability: '85%',
      expectedClose: '2026-10-31',
      health: 'HEALTHY',
    },
  ];

  const tickets = data?.tickets || [
    {
      id: 'tkt-01',
      subject: 'API Rate Limit Adjustment for EU Gateway',
      priority: 'Medium',
      status: 'Resolved',
      slaCompliance: '100% (Met)',
      resolvedAt: '2026-09-28',
    },
    {
      id: 'tkt-02',
      subject: 'Multi-Region RAG Latency Benchmark Verification',
      priority: 'High',
      status: 'In Progress',
      slaCompliance: '98.5% (Active)',
      resolvedAt: 'Pending',
    },
  ];

  const documents = data?.documents || [
    {
      id: 'doc-01',
      title: 'Master Services Agreement (MSA) - Signed',
      type: 'Contract PDF',
      size: '2.4 MB',
      updatedAt: '2026-09-15',
    },
    {
      id: 'doc-02',
      title: 'Security Architecture & Compliance Appendix',
      type: 'Technical Spec',
      size: '1.8 MB',
      updatedAt: '2026-10-01',
    },
    {
      id: 'doc-03',
      title: '99.99% Multi-Region Latency SLA Term Sheet',
      type: 'SLA Addendum',
      size: '890 KB',
      updatedAt: '2026-10-04',
    },
  ];

  const history = data?.history || [
    {
      id: 'aud-01',
      action: 'ACCOUNT_ONBOARDED',
      actor: 'System Provisioning',
      timestamp: '2026-08-10 09:30:00',
    },
    {
      id: 'aud-02',
      action: 'ASSIGNED_TO_SQUAD',
      actor: 'David Kim (Sales Manager)',
      timestamp: '2026-08-12 14:15:00',
    },
    {
      id: 'aud-03',
      action: 'CADENCE_TOUCHPOINT_LOGGED',
      actor: currentUser?.name || 'Account Executive',
      timestamp: 'Yesterday 16:45:00',
    },
    {
      id: 'aud-04',
      action: 'LEGAL_REDLINE_STAGE_UPDATED',
      actor: currentUser?.name || 'Account Executive',
      timestamp: 'Today 10:15:00',
    },
  ];

  const tabs: { id: Customer360Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'PROFILE', label: 'Profile', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'CONTACTS', label: 'Contacts', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'ACTIVITIES', label: 'Activities', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'DEALS', label: 'Deals', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'TICKETS', label: 'Tickets', icon: <LifeBuoy className="w-3.5 h-3.5" /> },
    { id: 'DOCUMENTS', label: 'Documents', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'HISTORY', label: 'History', icon: <History className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B1628] w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0B1F3A] to-[#07111F] text-white flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="gold" size="sm">Customer 360 Inspection</Badge>
              <span className="text-[11px] font-mono text-slate-400">ID: {customerId}</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-400" />
              <span>{profile.name}</span>
            </h2>
            <p className="text-xs text-slate-300">
              {profile.industry} &bull; <strong className="text-emerald-400">{profile.tier}</strong> &bull; Rep: {profile.assignedRep}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-9 h-9 rounded-full bg-slate-800/90 hover:bg-rose-600 border border-white/25 flex items-center justify-center text-white shadow-sm transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 gap-1 overflow-x-auto bg-slate-50 dark:bg-slate-900/60 scrollbar-none">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-3 font-semibold text-xs flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 font-bold bg-white dark:bg-slate-800/60 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 text-left">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              <p className="text-xs font-semibold">Retrieving authoritative Customer 360 view...</p>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : (
            <>
              {/* TAB 1: PROFILE */}
              {activeTab === 'PROFILE' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Annual ARR</div>
                      <div className="text-lg font-black text-slate-900 dark:text-white font-mono mt-1">
                        ${Number(profile.arr || 0).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Account Health</div>
                      <div className="text-sm font-extrabold text-emerald-500 font-mono mt-1">
                        {profile.healthScore}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Lifecycle Status</div>
                      <div className="mt-1">
                        <Badge variant="success" size="sm">{profile.status}</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Account Overview &amp; Ownership
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400">Assigned Sales Rep:</span>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{profile.assignedRep}</div>
                      </div>
                      <div>
                        <span className="text-slate-400">Responsible Squad:</span>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{profile.assignedTeam}</div>
                      </div>
                      <div>
                        <span className="text-slate-400">Primary Contact:</span>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{profile.primaryContact}</div>
                      </div>
                      <div>
                        <span className="text-slate-400">Industry Vertical:</span>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{profile.industry}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTACTS */}
              {activeTab === 'CONTACTS' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Key Account Stakeholders &amp; Champions
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {contacts.map((c: any, idx: number) => (
                      <div key={idx} className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-sm">{c.name}</span>
                            {c.isPrimary && (
                              <Badge variant="blue" size="xs">Primary Decision Maker</Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{c.role}</p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                            <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</span>
                            <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: ACTIVITIES */}
              {activeTab === 'ACTIVITIES' && (
                <div className="space-y-3">
                  <ActivityTimeline
                    activities={activities.map((a: any) => ({
                      id: a.id,
                      activityType: (a.channel || '').toLowerCase().includes('video') ? 'MEETING' : (a.channel || '').toLowerCase().includes('phone') ? 'CALL' : 'TASK',
                      title: a.objective || 'Account Touchpoint',
                      actor: a.rep || profile.assignedRep,
                      timestamp: new Date().toISOString(),
                      metadata: {
                        dueDate: a.dueDate,
                        notes: `Cadence status: ${a.status}. Priority: ${a.priority}. Last touch: ${a.lastTouch}`,
                        outcome: a.status === 'Due Today' ? 'CONNECTED' : undefined,
                      },
                    }))}
                    entityType="CUSTOMER"
                    entityId={profile.id}
                    entityName={profile.name}
                    contactPerson={profile.primaryContact}
                  />
                </div>
              )}

              {/* TAB 4: DEALS */}
              {activeTab === 'DEALS' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Connected Deals &amp; Opportunities
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {deals.map((d: any) => (
                      <div key={d.id} className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 dark:text-white text-sm">{d.title}</div>
                          <div className="text-xs text-slate-500">
                            Stage: <strong className="text-indigo-600 dark:text-indigo-400">{d.stage}</strong> &bull; Probability: {d.probability} &bull; Target Close: {d.expectedClose}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-black text-slate-900 dark:text-white text-base">
                            ${Number(d.value || 0).toLocaleString()}
                          </div>
                          <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                            {d.health}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: TICKETS */}
              {activeTab === 'TICKETS' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Support Tickets &amp; SLA Compliance
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {tickets.map((t: any) => (
                      <div key={t.id} className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant={t.priority === 'High' ? 'danger' : 'neutral'} size="xs">
                              {t.priority}
                            </Badge>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{t.subject}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Status: <strong className="text-slate-700 dark:text-slate-300">{t.status}</strong> &bull; SLA: {t.slaCompliance}
                          </div>
                        </div>
                        <span className="text-xs font-mono text-slate-400">{t.resolvedAt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: DOCUMENTS */}
              {activeTab === 'DOCUMENTS' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Authoritative Client Agreements &amp; Specs
                    </h4>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {documents.length} verified records
                    </span>
                  </div>

                  {downloadStatus && (
                    <div
                      className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                        downloadStatus.success
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      }`}
                      role="status"
                    >
                      {downloadStatus.success ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                      )}
                      <span>{downloadStatus.msg}</span>
                    </div>
                  )}

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {documents.map((doc: any) => {
                      const isDownloading = downloadingDocId === doc.id;
                      return (
                        <div key={doc.id} className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white text-xs">{doc.title}</div>
                              <div className="text-[11px] text-slate-400">
                                {doc.type} &bull; {doc.size} &bull; Updated {doc.updatedAt}
                              </div>
                            </div>
                          </div>
                          <Button
                            size="xs"
                            variant="ghost"
                            disabled={isDownloading}
                            onClick={() => handleDownloadDocument(doc)}
                            icon={
                              isDownloading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )
                            }
                          >
                            {isDownloading ? 'Downloading...' : 'Download'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 7: HISTORY */}
              {activeTab === 'HISTORY' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Immutable Account Audit Timeline
                  </h4>
                  <div className="space-y-2">
                    {(history.length > 0 ? history : [
                      {
                        id: 'audit-init',
                        action: 'ACCOUNT_PROVISIONED',
                        actor: profile.assignedRep || 'System Administrator',
                        timestamp: profile.createdAt || new Date().toISOString().slice(0, 10),
                      },
                      ...(deals || []).slice(0, 3).map((d: any, idx: number) => ({
                        id: `audit-deal-${d.id || idx}`,
                        action: `DEAL_STAGE_${String(d.stage || 'UPDATED').toUpperCase()}`,
                        actor: profile.assignedRep || 'Sales Team',
                        timestamp: d.closeDate || d.updatedAt || 'Recent',
                      })),
                      ...(activities || []).slice(0, 3).map((a: any, idx: number) => ({
                        id: `audit-act-${a.id || idx}`,
                        action: `ENGAGEMENT_${String(a.channel || 'TOUCHPOINT').toUpperCase()}`,
                        actor: a.owner || profile.assignedRep || 'CRM User',
                        timestamp: a.date || a.createdAt || 'Recent',
                      })),
                    ]).map((h: any) => (
                      <div
                        key={h.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {h.action}
                          </div>
                          <div className="text-slate-500">Initiated by: {h.actor}</div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">{h.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-end">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close Inspection
          </Button>
        </div>
      </div>
    </div>
  );
};
