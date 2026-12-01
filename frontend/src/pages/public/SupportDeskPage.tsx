import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Headphones, ArrowLeft, MessageSquare, BookOpen, Send, CheckCircle2 } from 'lucide-react';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { Button } from '../../components/common/Button';

export const SupportDeskPage = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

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
          <div className="inline-flex items-center justify-center p-3 bg-purple-500/10 rounded-full mb-6 text-purple-500">
            <Headphones className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-6xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">Support Desk</h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed">
            Need help? Our global support team and extensive documentation are here to assist you 24/7.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 mb-20">
          <div className="space-y-6">
            <div className="p-8 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-start gap-4 hover:border-brand-blue transition-colors cursor-pointer">
              <BookOpen className="w-8 h-8 text-brand-blue shrink-0" />
              <div>
                <h3 className="text-xl font-bold mb-2">Knowledge Base</h3>
                <p className="text-slate-500 dark:text-slate-400">Browse tutorials, API documentation, and integration guides.</p>
              </div>
            </div>
            <div className="p-8 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-start gap-4 hover:border-brand-blue transition-colors cursor-pointer">
              <MessageSquare className="w-8 h-8 text-brand-gold shrink-0" />
              <div>
                <h3 className="text-xl font-bold mb-2">Community Forum</h3>
                <p className="text-slate-500 dark:text-slate-400">Connect with other enterprise administrators and developers.</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="text-2xl font-bold mb-6">Contact Support</h3>
            {submitted ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4" />
                <h4 className="text-xl font-bold mb-2">Message Sent</h4>
                <p className="text-slate-500">We'll get back to you within 1 business hour.</p>
                <Button variant="outline" className="mt-6" onClick={() => setSubmitted(false)}>Send Another</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-left">
                <div>
                  <label className="block text-sm font-bold mb-1">Work Email</label>
                  <input type="email" required className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-brand-blue" placeholder="you@company.com" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Issue Category</label>
                  <select required className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-brand-blue">
                    <option value="">Select a category</option>
                    <option value="billing">Billing & Invoices</option>
                    <option value="technical">Technical Issue</option>
                    <option value="access">Access & Permissions</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Description</label>
                  <textarea required rows={4} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:border-brand-blue" placeholder="How can we help?"></textarea>
                </div>
                <Button type="submit" variant="primary" className="w-full" icon={<Send className="w-4 h-4" />}>Submit Ticket</Button>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm border-t border-slate-200 dark:border-slate-800">
        © 2026 TENANTHRX CRM Corporation. All rights reserved.
      </footer>
    </div>
  );
};
