import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '../../components/common/ThemeToggle';

export const PrivacyPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white transition-colors overflow-hidden font-sans">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-brand-blue rounded flex items-center justify-center font-bold text-white group-hover:bg-blue-600 transition-colors">A</div>
            <span className="font-bold font-heading text-lg tracking-tight">ARSP <span className="text-brand-blue">CRM</span></span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to Home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-24 px-4 max-w-4xl mx-auto">
        <div className="mb-12">
          <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 rounded-full mb-6 text-emerald-500">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-4 text-slate-900 dark:text-white">Privacy & Terms</h1>
          <p className="text-slate-500 text-lg">Last updated: October 2026</p>
        </div>

        <div className="space-y-12 bg-white dark:bg-slate-800 p-8 md:p-12 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <section>
            <h2 className="text-2xl font-bold mb-4">1. Data Privacy Framework</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              At ARSP Dynamics CRM, your data security is our paramount concern. We utilize state-of-the-art multi-tenant architectural isolation to ensure your corporate data is completely walled off from other tenants in the system.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              We comply with GDPR, CCPA, HIPAA (on Enterprise Healthcare tiers), and maintain SOC 2 Type II compliance continuously.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4">2. AI and Machine Learning Usage</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Our AI features (including the Agentic Orchestrator and Lead Scoring engines) are trained on generalized, anonymized telemetry. <strong>We do not use your proprietary CRM data to train our foundational models</strong> unless you explicitly opt-in to a private, localized fine-tuning engagement.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4">3. Terms of Service</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              By utilizing the ARSP Dynamics platform, organizations agree to the acceptable use policy, which prohibits reverse engineering, abuse of API rate limits, and unauthorized security scanning. Please contact your dedicated Account Executive for a copy of your specific Master Services Agreement (MSA).
            </p>
          </section>
        </div>
      </main>

      <footer className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm border-t border-slate-200 dark:border-slate-800">
        © 2026 ARSP Dynamics CRM Corporation. All rights reserved.
      </footer>
    </div>
  );
};
