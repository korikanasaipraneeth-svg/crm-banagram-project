import React from 'react';
import { Link } from 'react-router-dom';
import { DatabaseZap, Shield, EyeOff, GlobeLock, ArrowRight } from 'lucide-react';
import { PublicPageLayout } from '../../components/common/PublicPageLayout';

export const DataPrivacyPage: React.FC = () => {
  const protections = [
    {
      icon: <GlobeLock className="w-7 h-7 text-brand-blue" />,
      title: 'Encryption in Transit & at Rest',
      description:
        'All customer records, documents, and API payloads are protected with TLS 1.3 in transit and AES-256 encryption at rest across managed storage.',
    },
    {
      icon: <EyeOff className="w-7 h-7 text-emerald-500" />,
      title: 'Zero Foundation-Model Training',
      description:
        'Your proprietary CRM leads, deals, and communications are never used to train external or shared foundational AI models.',
    },
    {
      icon: <DatabaseZap className="w-7 h-7 text-amber-500" />,
      title: 'Scoped RAG Knowledge Grounding',
      description:
        'Vector embeddings and document repositories are partitioned per organization so AI answers are grounded exclusively in your authorized data.',
    },
    {
      icon: <Shield className="w-7 h-7 text-purple-500" />,
      title: 'GDPR, CCPA & Data Residency',
      description:
        'Built-in support for data subject access requests, retention schedules, PII redaction, and regional compliance controls.',
    },
  ];

  return (
    <PublicPageLayout>
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center justify-center p-3 bg-cyan-500/10 rounded-full mb-6 text-cyan-600 dark:text-cyan-400">
          <Shield className="w-8 h-8" />
        </div>
        <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">
          Data Privacy
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
          Enterprise-grade data protection, encryption, and AI privacy guarantees built into every layer of HRX Tech Solutions CRM.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-16">
        {protections.map((item) => (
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
          <h3 className="text-2xl font-bold mb-2">Review Full Privacy & Terms</h3>
          <p className="text-slate-600 dark:text-slate-400">
            Read our complete legal commitments, acceptable use policy, and Master Services Agreement details.
          </p>
        </div>
        <Link
          to="/privacy"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-blue hover:bg-blue-600 text-white font-semibold transition-colors shrink-0"
        >
          <span>View Privacy & Terms</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </PublicPageLayout>
  );
};
