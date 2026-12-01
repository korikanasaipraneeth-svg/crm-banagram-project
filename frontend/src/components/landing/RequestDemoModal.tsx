import React, { useState } from 'react';
import { crmStorage } from '../../services/crmStorage';
import { X, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '../common/Button';

interface RequestDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RequestDemoModal: React.FC<RequestDemoModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    title: 'VP of Sales',
    teamSize: '50-250',
    primaryInterest: 'Autonomous AI Agents & HITL Governance',
  });
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Persist real lead into CRM storage under default tenant
    crmStorage.createLead({
      tenantId: 'tenant-acme',
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      company: formData.company,
      title: formData.title,
      source: 'Website',
      status: 'NEW',
      notes: `Requested Demo. Primary Interest: ${formData.primaryInterest}. Team size: ${formData.teamSize}.`,
    });

    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-cyan-500/30 bg-[#07111F] text-white shadow-2xl overflow-hidden">
        {/* Top Glow */}
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-blue via-purple-500 to-cyan-400" />

        <div className="p-7">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-500/20 text-cyan-400 border border-purple-500/30">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-heading text-white">
                  Experience TENANTHRX CRM Live
                </h3>
                <p className="text-xs text-slate-400">
                  Private enterprise demonstration with autonomous AI agents
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 animate-bounce">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold font-heading text-white">
                Demonstration Scheduled & Recorded
              </h4>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                Thank you, <strong>{formData.firstName}</strong>. Your organization profile for <strong>{formData.company}</strong> has been ingested into our live CRM lead scoring pipeline. An Enterprise Solution Architect will contact you shortly.
              </p>
              <Button
                variant="primary"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="mt-4"
              >
                Close Window
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="Jordan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Hayes"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Corporate Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="jordan@company.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Phone / Mobile *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 (555) 019-2834"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={e => setFormData({ ...formData, company: e.target.value })}
                    placeholder="FinTech Scale Corp"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    placeholder="VP of Sales / COO"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Primary Enterprise Focus
                </label>
                <select
                  value={formData.primaryInterest}
                  onChange={e => setFormData({ ...formData, primaryInterest: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-dark-elevated border border-white/10 text-white text-xs focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                >
                  <option value="Autonomous AI Agents & HITL Governance">Autonomous AI Agents & HITL Governance</option>
                  <option value="Explainable AI Lead Scoring & Deal Risk">Explainable AI Lead Scoring & Deal Risk</option>
                  <option value="Omnichannel Customer 360 Context Engine">Omnichannel Customer 360 Context Engine</option>
                  <option value="Enterprise RAG with ACL Vector Isolation">Enterprise RAG with ACL Vector Isolation</option>
                  <option value="Multi-Tenant Corporate Hierarchy Control">Multi-Tenant Corporate Hierarchy Control</option>
                </select>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-blue via-purple-600 to-cyan-500 hover:from-brand-blue-hover hover:to-cyan-600 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-ai-glow transition-all"
                >
                  <span>Request Guided Enterprise Session</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
