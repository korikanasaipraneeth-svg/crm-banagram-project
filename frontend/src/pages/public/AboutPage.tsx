import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Globe, Users, Target } from 'lucide-react';
import { PublicNavbar } from '../../components/common/PublicNavbar';

export const AboutPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white transition-colors overflow-x-clip font-sans">
      <PublicNavbar />

      <main className="pt-14 sm:pt-16 pb-24 px-4 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">About HRX Tech Solutions</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
            Where HR meets innovation — we build multi-tenant enterprise CRM with AI agent orchestration, explainable lead scoring, and Human-in-the-Loop governance.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 mb-20 items-center">
          <div className="space-y-6">
            <h2 className="text-3xl font-bold">Our Mission</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-lg">
              HRX Tech Solutions was founded on a simple principle: enterprise software should be as intelligent as the people using it. Our Dynamics CRM platform seamlessly connects sales, BDE, support, and executive teams through autonomous AI agents while preserving strict human oversight.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <Globe className="w-10 h-10 text-brand-blue mb-4" />
              <h3 className="font-bold text-lg mb-2">Global Scale</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Deployed in 140+ countries with localized compliance.</p>
            </div>
            <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <Users className="w-10 h-10 text-emerald-500 mb-4" />
              <h3 className="font-bold text-lg mb-2">Multi-Tenant</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Strict isolation layer for ultimate enterprise security.</p>
            </div>
            <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <Target className="w-10 h-10 text-brand-gold mb-4" />
              <h3 className="font-bold text-lg mb-2">Precision AI</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Proprietary lead scoring and outcome prediction.</p>
            </div>
            <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <Building2 className="w-10 h-10 text-purple-500 mb-4" />
              <h3 className="font-bold text-lg mb-2">Enterprise Ready</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Built for complex org hierarchies and reporting.</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm border-t border-slate-200 dark:border-slate-800">
        © 2026 HRX Tech Solutions. All rights reserved.
      </footer>
    </div>
  );
};
