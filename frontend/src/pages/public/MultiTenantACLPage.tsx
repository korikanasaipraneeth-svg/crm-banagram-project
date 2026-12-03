import React from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Building2, Layers, ShieldAlert, ArrowRight } from 'lucide-react';
import { PublicPageLayout } from '../../components/common/PublicPageLayout';

export const MultiTenantACLPage: React.FC = () => {
  const pillars = [
    {
      icon: <Building2 className="w-7 h-7 text-brand-blue" />,
      title: 'Strict Tenant Isolation',
      description:
        'Every query, API endpoint, and vector knowledge lookup is scoped by verified organization ID—ensuring zero cross-tenant visibility or leakage.',
    },
    {
      icon: <KeyRound className="w-7 h-7 text-emerald-500" />,
      title: 'Role & Policy-Based Access (RBAC / PBAC)',
      description:
        'Granular permissions span all 9 organizational roles—from Platform Admin and Organization Admin down to BDEs, Sales Executives, and Client Portals.',
    },
    {
      icon: <Layers className="w-7 h-7 text-amber-500" />,
      title: 'Department, Region & Team Scoping',
      description:
        'Hierarchical data boundaries automatically restrict pipeline, customer, and commission visibility to each manager’s assigned department, region, or team.',
    },
    {
      icon: <ShieldAlert className="w-7 h-7 text-purple-500" />,
      title: 'Server-Enforced Route & API Guards',
      description:
        'Access control lists are validated on every backend request with signed tokens, 2FA verification support, and fail-closed authorization middleware.',
    },
  ];

  return (
    <PublicPageLayout>
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center justify-center p-3 bg-purple-500/10 rounded-full mb-6 text-purple-500">
          <KeyRound className="w-8 h-8" />
        </div>
        <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">
          Multi-Tenant ACL
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
          Zero-trust tenant isolation and hierarchical access control engineered for complex enterprise organizations.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-16">
        {pillars.map((item) => (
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
          <h3 className="text-2xl font-bold mb-2">Role-Scoped Access Out of the Box</h3>
          <p className="text-slate-600 dark:text-slate-400">
            Log in to review permission matrices, role workspaces, and organization-level security policies.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-blue hover:bg-blue-600 text-white font-semibold transition-colors shrink-0"
        >
          <span>Explore Role Portals</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </PublicPageLayout>
  );
};
