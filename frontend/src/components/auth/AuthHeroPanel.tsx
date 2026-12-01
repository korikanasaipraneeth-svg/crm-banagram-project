import React from 'react';
import { ShieldCheck, Sparkles, Activity, Lock } from 'lucide-react';

export interface AuthHeroPanelProps {
  variant: 'login' | 'signup';
}

const HIGHLIGHTS = {
  login: [
    {
      icon: ShieldCheck,
      title: 'Multi-Tenant RLS Isolation',
      desc: 'Database-enforced tenant boundaries and role-scoped access.',
    },
    {
      icon: Activity,
      title: 'Real-Time Pipeline & Chatter',
      desc: 'Instant SSE updates across deals, activities, and team notes.',
    },
    {
      icon: Lock,
      title: 'Enterprise Governance',
      desc: 'Immutable audit trails, HITL approvals, and ABAC controls.',
    },
  ],
  signup: [
    {
      icon: Sparkles,
      title: 'Unified Revenue Workspace',
      desc: 'Leads, opportunities, quotes, and Customer 360 in one platform.',
    },
    {
      icon: ShieldCheck,
      title: 'Isolated Organization Tenant',
      desc: 'Dedicated workspace provisioned with strict role permissions.',
    },
    {
      icon: Activity,
      title: 'Activity Plans & Forecasting',
      desc: 'Automated follow-up sequences and weighted pipeline analytics.',
    },
  ],
} as const;

/**
 * Branded executive left-hand hero panel for Login and Signup pages.
 */
export const AuthHeroPanel: React.FC<AuthHeroPanelProps> = ({ variant }) => {
  const isLogin = variant === 'login';
  const items = HIGHLIGHTS[variant];

  return (
    <aside
      aria-label="ARSP CRM Platform Highlights"
      className="flex h-full w-full flex-col justify-between rounded-[20px] bg-gradient-to-br from-[#0B1F3A] via-[#0F2A4E] to-[#071426] p-7 text-white shadow-inner"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue font-heading text-lg font-extrabold text-white shadow-md">
            A
          </div>
          <div>
            <div className="font-heading text-base font-bold tracking-tight text-white">
              ARSP CRM
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-cyan-300">
              Enterprise Platform
            </div>
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <h2 className="font-heading text-2xl font-bold leading-snug text-white">
            {isLogin
              ? 'Welcome back to your revenue command center.'
              : 'Launch your enterprise CRM workspace in seconds.'}
          </h2>
          <p className="text-sm leading-relaxed text-slate-200">
            {isLogin
              ? 'Sign in to manage pipelines, customer interactions, and team approvals with real-time precision.'
              : 'Create your organization account with multi-tenant isolation, role governance, and full pipeline visibility.'}
          </p>
        </div>

        <ul className="space-y-4 pt-2">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-cyan-300">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="text-xs leading-relaxed text-slate-300">{item.desc}</div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-8 border-t border-white/10 pt-4 text-[11px] text-slate-300">
        SOC2-Aligned Controls • PostgreSQL RLS • Real-Time SSE
      </div>
    </aside>
  );
};
