import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ArrowLeft, ArrowRight, Zap, Coffee, Heart } from 'lucide-react';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { Button } from '../../components/common/Button';

export const CareersPage = () => {
  const jobs = [
    { title: 'Senior AI Systems Engineer', dept: 'Engineering', location: 'San Francisco, CA (Hybrid)' },
    { title: 'Enterprise Account Executive', dept: 'Sales', location: 'New York, NY (Remote)' },
    { title: 'Platform Security Architect', dept: 'Engineering', location: 'London, UK (Hybrid)' },
    { title: 'Director of Customer Success', dept: 'Customer Support', location: 'Austin, TX' },
  ];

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
          <div className="inline-flex items-center justify-center p-3 bg-brand-blue/10 rounded-full mb-6 text-brand-blue">
            <Briefcase className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">Join the Revolution</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
            Help us build the next generation of AI-driven enterprise CRM. We're looking for passionate builders, thinkers, and innovators.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 text-center">
            <Zap className="w-8 h-8 text-amber-500 mx-auto mb-4" />
            <h3 className="font-bold mb-2">Fast-Paced Impact</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Ship code that affects millions of B2B transactions globally.</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 text-center">
            <Heart className="w-8 h-8 text-rose-500 mx-auto mb-4" />
            <h3 className="font-bold mb-2">Comprehensive Health</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Top-tier medical, dental, and vision for you and your family.</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 text-center">
            <Coffee className="w-8 h-8 text-emerald-500 mx-auto mb-4" />
            <h3 className="font-bold mb-2">Flexible Work</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Work from our beautiful hubs or remotely. You choose.</p>
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold mb-8 text-center">Open Positions</h2>
          <div className="space-y-4 max-w-4xl mx-auto">
            {jobs.map((job, idx) => (
              <div key={idx} className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-brand-blue transition-colors cursor-pointer group">
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors">{job.title}</h4>
                  <p className="text-sm text-slate-500 mt-1">{job.dept} • {job.location}</p>
                </div>
                <div className="mt-4 md:mt-0">
                  <Button variant="outline" size="sm" icon={<ArrowRight className="w-4 h-4" />}>Apply Now</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm border-t border-slate-200 dark:border-slate-800">
        © 2026 TENANTHRX CRM Corporation. All rights reserved.
      </footer>
    </div>
  );
};
