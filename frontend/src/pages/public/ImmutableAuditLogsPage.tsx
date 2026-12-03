import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, Lock, History, Download, Shield, ArrowRight } from 'lucide-react';
import { PublicPageLayout } from '../../components/common/PublicPageLayout';

export const ImmutableAuditLogsPage: React.FC = () => {
  const capabilities = [
    {
      icon: <Lock className="w-7 h-7 text-brand-blue" />,
      title: 'Append-Only Ledger',
      description:
        'Every authentication event, permission change, record mutation, and AI decision is recorded to an append-only audit stream that cannot be altered or deleted.',
    },
    {
      icon: <History className="w-7 h-7 text-emerald-500" />,
      title: 'Complete Actor & State Attribution',
      description:
        'Each log entry captures the exact user ID, role, tenant organization, IP/session metadata, UTC timestamp, and before/after field diffs.',
    },
    {
      icon: <Download className="w-7 h-7 text-amber-500" />,
      title: 'Audit-Ready Exports',
      description:
        'Generate structured CSV, JSON, and printable compliance reports filtered by date range, module, actor, or action severity in seconds.',
    },
    {
      icon: <Shield className="w-7 h-7 text-purple-500" />,
      title: 'SOC 2 & Regulatory Alignment',
      description:
        'Designed to satisfy SOC 2 Type II, GDPR accountability, and enterprise internal-audit retention policies across multi-tenant deployments.',
    },
  ];

  return (
    <PublicPageLayout>
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 rounded-full mb-6 text-emerald-500">
          <FileCheck2 className="w-8 h-8" />
        </div>
        <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">
          Immutable Audit Logs
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
          Tamper-evident observability across every human action and AI agent workflow in HRX Tech Solutions CRM.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-16">
        {capabilities.map((item) => (
          <div
            key={item.title}
            className="p-8 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="mb-4">{item.icon}</div>
            <h2 className="text-xl font-bold mb-2">{item.title}</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-sm sm:text-base">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-800 p-8 md:p-10 rounded-3xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h3 className="text-2xl font-bold mb-2">Inspect Live Compliance Telemetry</h3>
          <p className="text-slate-600 dark:text-slate-400">
            Access real-time audit trails and exportable governance reports from the Platform & Organization Admin consoles.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-blue hover:bg-blue-600 text-white font-semibold transition-colors shrink-0"
        >
          <span>Open Audit Console</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </PublicPageLayout>
  );
};
