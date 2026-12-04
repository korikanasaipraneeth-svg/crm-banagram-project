import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail } from 'lucide-react';
import { ContactEmailModal } from '../landing/ContactEmailModal';

const FOOTER_ROLES = [
  'Platform Admin',
  'Organization Admin',
  'Department Head',
  'Regional Manager',
  'Sales Manager',
  'Team Lead',
  'Sales Executive',
  'Business Development (BDE)',
  'Customer / Client Portal',
];

interface EnterpriseFooterProps {
  className?: string;
  compact?: boolean;
}

/**
 * Shared enterprise footer used across the landing page, public pages,
 * and all authenticated role workspaces (excluded from Login and Signup).
 */
export const EnterpriseFooter: React.FC<EnterpriseFooterProps> = ({ className = '', compact = false }) => {
  const [contactModalOpen, setContactModalOpen] = useState(false);

  if (compact) {
    return (
      <footer
        className={`py-5 bg-white/80 dark:bg-[#07111F]/80 backdrop-blur-sm text-slate-500 dark:text-slate-400 text-[11px] border-t border-slate-200/80 dark:border-slate-800 ${className}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>© 2026 HRX Tech Solutions. All rights reserved.</div>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/privacy" className="hover:underline">Terms of Service</Link>
            <Link to="/security/audit-logs" className="hover:underline">Compliance</Link>
            <Link to="/support-desk" className="hover:underline">System Status</Link>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <>
      <footer
        className={`py-14 bg-white dark:bg-[#07111F] text-slate-600 dark:text-slate-400 text-xs border-t border-slate-200/80 dark:border-slate-800 ${className}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Social Row */}
          <div className="flex items-center gap-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
            <span>Follow HRX Tech Solutions:</span>
            <a
              href="https://www.linkedin.com/company/hrxtechsolutions/home/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-blue transition-colors"
            >
              LinkedIn
            </a>
          </div>

          {/* Brand Column (Left) + 5 Categorized Columns */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 text-left items-start">
            <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-3.5">
              <Link to="/" className="inline-block group">
                <picture>
                  <source srcSet="/hrx-logo.webp" type="image/webp" />
                  <img
                    src="/hrx-logo.png"
                    alt="HRX Tech Solutions"
                    width={320}
                    height={109}
                    decoding="async"
                    className="h-14 sm:h-16 w-auto -ml-2 object-contain object-left transition-transform duration-200 group-hover:scale-[1.03] dark:bg-white/95 dark:px-2.5 dark:py-1.5 dark:rounded-xl dark:ml-0"
                  />
                </picture>
              </Link>
              <p className="text-[11.5px] italic text-slate-500 dark:text-slate-400 leading-relaxed max-w-[210px]">
                “HRX — Where HR meets innovation.”
              </p>
              <div className="flex flex-col items-start gap-2 pt-0.5">
                <a
                  href="tel:+919100629919"
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-brand-blue dark:text-cyan-400 shrink-0" />
                  <span>+91 91006 29919</span>
                </a>
                <button
                  type="button"
                  onClick={() => setContactModalOpen(true)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-brand-blue dark:text-cyan-400 shrink-0" />
                  <span>hr@hrxtechsolution.com</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">What's New</div>
              <div className="hover:text-brand-blue cursor-pointer">AI Agent Orchestration</div>
              <div className="hover:text-brand-blue cursor-pointer">Explainable Lead Scoring</div>
              <div className="hover:text-brand-blue cursor-pointer">Customer 360 Loop</div>
              <div className="hover:text-brand-blue cursor-pointer">Grounded RAG Engine</div>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">CRM Lifecycle</div>
              <div className="hover:text-brand-blue cursor-pointer">Lead Qualification</div>
              <div className="hover:text-brand-blue cursor-pointer">BDE Forwarding</div>
              <div className="hover:text-brand-blue cursor-pointer">Pipeline Risk Modeling</div>
              <div className="hover:text-brand-blue cursor-pointer">Orders &amp; Billing</div>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Roles &amp; Portals</div>
              {FOOTER_ROLES.map((roleName) => (
                <Link
                  key={roleName}
                  to="/login"
                  className="hover:text-brand-blue block transition-colors"
                >
                  {roleName}
                </Link>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Enterprise Security</div>
              <Link to="/security/hitl-governance" className="hover:text-brand-blue block transition-colors">
                HITL Governance
              </Link>
              <Link to="/security/audit-logs" className="hover:text-brand-blue block transition-colors">
                Immutable Audit Logs
              </Link>
              <Link to="/security/multi-tenant-acl" className="hover:text-brand-blue block transition-colors">
                Multi-Tenant ACL
              </Link>
              <Link to="/security/data-privacy" className="hover:text-brand-blue block transition-colors">
                Data Privacy
              </Link>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Company</div>
              <Link to="/about" className="hover:text-brand-blue block transition-colors">
                About HRX Tech Solutions
              </Link>
              <Link to="/careers" className="hover:text-brand-blue block transition-colors">
                Careers
              </Link>
              <Link to="/privacy" className="hover:text-brand-blue block transition-colors">
                Privacy &amp; Terms
              </Link>
              <Link to="/support-desk" className="hover:text-brand-blue block transition-colors">
                Support Desk
              </Link>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>© 2026 HRX Tech Solutions. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
              <Link to="/privacy" className="hover:underline">Terms of Service</Link>
              <Link to="/security/audit-logs" className="hover:underline">Compliance</Link>
              <Link to="/support-desk" className="hover:underline">System Status</Link>
            </div>
          </div>
        </div>
      </footer>

      <ContactEmailModal isOpen={contactModalOpen} onClose={() => setContactModalOpen(false)} />
    </>
  );
};
