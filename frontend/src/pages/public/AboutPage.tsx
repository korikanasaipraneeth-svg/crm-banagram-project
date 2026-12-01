import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Globe, Users, Target, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '../../components/common/ThemeToggle';

export const AboutPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white transition-colors overflow-hidden font-sans">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-brand-blue rounded flex items-center justify-center font-bold text-white group-hover:bg-blue-600 transition-colors">A</div>
            <span className="font-bold font-heading text-lg tracking-tight">TENANTHRX <span className="text-brand-blue">CRM</span></span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to Home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-24 px-4 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">About TENANTHRX</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
            We are redefining the planetary CRM universe with orchestrator-driven architectures and Human-in-the-Loop AI guardrails.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 mb-20 items-center">
          <div className="space-y-6">
            <h2 className="text-3xl font-bold">Our Mission</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-lg">
              TENANTHRX Dynamics was founded on a simple principle: Enterprise software should be as intelligent as the people using it. Our mission is to seamlessly connect sales, support, and executive functions through autonomous AI agents while preserving human oversight.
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
        © 2026 TENANTHRX CRM Corporation. All rights reserved.
      </footer>
    </div>
  );
};
