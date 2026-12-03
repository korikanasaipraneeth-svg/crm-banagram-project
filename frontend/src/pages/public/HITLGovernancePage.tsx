import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, UserCheck, Sliders, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { PublicPageLayout } from '../../components/common/PublicPageLayout';

export const HITLGovernancePage: React.FC = () => {
  const controls = [
    {
      icon: <UserCheck className="w-7 h-7 text-brand-blue" />,
      title: 'Mandatory Approval Gates',
      description:
        'High-impact AI actions—including enterprise discount approvals, quote generation, and BDE-to-Sales lead forwarding—pause for explicit human sign-off before execution.',
    },
    {
      icon: <Sliders className="w-7 h-7 text-emerald-500" />,
      title: 'Configurable Confidence Thresholds',
      description:
        'Administrators define per-workflow confidence thresholds and escalation rules so low-certainty predictions are automatically routed to team leads or managers.',
    },
    {
      icon: <AlertTriangle className="w-7 h-7 text-amber-500" />,
      title: 'Instant Override & Rollback',
      description:
        'Every AI recommendation displays its explainable reasoning, source citations, and one-click reject or modify controls with full operator attribution.',
    },
    {
      icon: <CheckCircle2 className="w-7 h-7 text-purple-500" />,
      title: 'Policy-Bound Agent Execution',
      description:
        'Autonomous agents operate strictly within the invoking user’s role permissions and tenant boundaries—never bypassing organizational approval hierarchies.',
    },
  ];

  return (
    <PublicPageLayout>
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center justify-center p-3 bg-brand-blue/10 rounded-full mb-6 text-brand-blue">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">
          HITL Governance
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
          Human-in-the-Loop AI governance ensures autonomous CRM workflows accelerate your teams without sacrificing human judgment, compliance, or executive control.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-16">
        {controls.map((item) => (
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
          <h3 className="text-2xl font-bold mb-2">Experience Governed AI in Action</h3>
          <p className="text-slate-600 dark:text-slate-400">
            Sign in to explore live approval queues, explainable lead scoring, and role-scoped AI orchestration.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-blue hover:bg-blue-600 text-white font-semibold transition-colors shrink-0"
        >
          <span>Sign In to Platform</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </PublicPageLayout>
  );
};
