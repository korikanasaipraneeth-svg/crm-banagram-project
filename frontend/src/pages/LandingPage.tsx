import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { RequestDemoModal } from '../components/landing/RequestDemoModal';
import {
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Cpu,
  Bot,
  Database,
  Lock,
  GitBranch,
  BarChart3,
  Users,
  CheckCircle2,
  ChevronRight,
  Play,
  Pause,
  Zap,
  Globe,
  Briefcase,
  Target,
  FileText,
  Activity,
  Award,
  Building2,
  RefreshCw,
  FolderGit2,
  MessageSquare,
  Search,
  Check,
  TrendingUp,
  Mail,
  Headphones,
  Sliders,
  DollarSign,
  PieChart,
  UserCheck,
  Compass,
  ShieldCheck,
  Orbit,
  ExternalLink,
  Menu,
  X,
  Share2
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { theme } = useTheme();
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  // Share platform handler
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ARSP Dynamics CRM Platform',
          text: 'Explore ARSP Dynamics CRM - Enterprise Multi-Tenant AI Agentic CRM Platform',
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      } catch {
        // Fallback
      }
    }
  };

  // Subnav active tab
  const [activeSubnav, setActiveSubnav] = useState<string>('overview');

  // Interactive Overview pill switcher (Matching Dynamics 365 Screenshot 2)
  const [activeOverviewPill, setActiveOverviewPill] = useState<number>(0);
  const [expandedAccordion, setExpandedAccordion] = useState<number>(0);

  // Active loop node highlight
  const [highlightedLoopNode, setHighlightedLoopNode] = useState<'marketing' | 'sales' | 'service' | 'customer'>('sales');

  // Interactive Lifecycle Stage
  const [activeLifecycleStage, setActiveLifecycleStage] = useState(0);

  // Solar System State
  const [selectedPlanet, setSelectedPlanet] = useState<number>(0);
  const [isOrbitPaused, setIsOrbitPaused] = useState<boolean>(false);

  // Scroll reveal observer - Hero is visible immediately, other sections trigger entrance animation smoothly on scroll
  const [visibleSections, setVisibleSections] = useState<Record<string, boolean>>({
    'hero-reveal': true,
    'unify-reveal': false,
    'navy-reveal': false,
    'solar-reveal': false,
    'agents-reveal': false,
    'lifecycle-reveal': false,
    'roles-reveal': false,
    'security-reveal': false,
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);

      const sections = ['overview', 'unify', 'solar-system', 'agents', 'lifecycle', 'roles', 'security'];
      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 250 && rect.bottom >= 250) {
            setActiveSubnav(section);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection Observer for smooth scroll reveal animations as the user scrolls down
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const revealId = entry.target.getAttribute('data-reveal-id') || entry.target.id;
            if (revealId) {
              setVisibleSections((prev) => {
                if (prev[revealId]) return prev;
                return {
                  ...prev,
                  [revealId]: true,
                };
              });
            }
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -30px 0px' }
    );

    const elements = document.querySelectorAll('[data-reveal-id]');
    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, []);

  const overviewTabs = [
    {
      id: 'unify',
      label: 'Unify your data',
      heading: 'Meaningfully connect to your customers with AI-powered insights',
      description: 'Use unified data to deliver personalized experiences across sales, marketing, and service with ARSP CRM enterprise solutions.',
      accordions: [
        {
          title: 'Meaningfully connect to your customers with AI-powered insights',
          desc: 'Unify disparate CRM silos, ERP ledgers, and contact points into an authoritative Customer 360 layer with real-time relationship health telemetry.',
        },
        {
          title: 'Automate high-effort, high-impact tasks',
          desc: 'Free your revenue teams from manual administrative overhead with autonomous AI meeting transcription, deal-risk modeling, and instant proposal generation.',
        },
        {
          title: 'Protect your organization with HITL governance',
          desc: 'Maintain human oversight over autonomous agent behaviors with mandatory Human-in-the-Loop approval queues and cryptographic audit trails.',
        },
        {
          title: 'Build custom autonomous agents tailored to your business',
          desc: 'Deploy purpose-built agents with grounded company knowledge bases, granular attribute-based access controls, and rate-limited API access.',
        },
      ],
    },
    {
      id: 'efficiency',
      label: 'Increase seller efficiency',
      heading: 'Accelerate deal velocity with predictive pipeline guidance',
      description: 'Give every account executive an always-on AI copilot that predicts win probability, identifies stage stagnation, and crafts tailored negotiation points.',
      accordions: [
        {
          title: 'Predictive win probability & risk scoring',
          desc: 'Score opportunities across 14 multidimensional factors including decision-maker engagement, competitor mentions, and historical contract sizes.',
        },
        {
          title: 'Instant quote and line-item proposal drafting',
          desc: 'Generate commercial proposals with tax rules, automated discount approvals, and contract terms in seconds.',
        },
        {
          title: 'Multi-tiered sales coaching and deal audits',
          desc: 'Equip sales managers and team leads with live visibility into conversation sentiment, objection handling, and rep quota pacing.',
        },
        {
          title: 'Audited BDE-to-Executive lead forwarding',
          desc: 'Seamlessly transition qualified inbound leads to account executives with complete qualification notes and ownership history.',
        },
      ],
    },
    {
      id: 'service',
      label: 'Deliver responsive service',
      heading: 'Resolve customer inquiries 3.2x faster with Grounded RAG',
      description: 'Empower customer support teams with zero-hallucination document retrieval and contextual automated ticket response drafting.',
      accordions: [
        {
          title: 'Zero-hallucination enterprise knowledge retrieval',
          desc: 'Vectorize technical documentation, SLAs, and product manuals with strict role-based access control filters.',
        },
        {
          title: 'Omnichannel communication synthesis',
          desc: 'Consolidate email threads, WhatsApp messages, and phone call notes into a single chronological timeline.',
        },
        {
          title: 'Proactive customer retention & churn triggers',
          desc: 'Receive early warning alerts when customer interaction sentiment drops or ticket volume spikes.',
        },
        {
          title: 'Dedicated self-service Customer Portal',
          desc: 'Provide your clients with real-time visibility into their service contracts, open tickets, invoices, and product catalogs.',
        },
      ],
    },
    {
      id: 'experience',
      label: 'Create engaging experiences',
      heading: 'Deliver personalized customer journeys at enterprise scale',
      description: 'Bridge marketing outreach, sales discussions, and executive reviews into a continuous, compounding growth loop.',
      accordions: [
        {
          title: 'Hyper-personalized omnichannel touchpoints',
          desc: 'Coordinate automated follow-ups tailored to each buyer persona and company maturity level.',
        },
        {
          title: 'Dynamic lead scoring with factor explainability',
          desc: 'Inspect exact mathematical weights behind every lead score from 0 to 100 with zero black-box mystery.',
        },
        {
          title: 'Real-time revenue intelligence & territory forecasting',
          desc: 'Equip regional managers and department heads with interactive revenue heatmaps and pacing projections.',
        },
        {
          title: 'Multi-tenant infrastructure isolation',
          desc: 'Enforce strict database tenant boundaries guaranteeing absolute privacy across organizational entities.',
        },
      ],
    },
  ];

  const currentTab = overviewTabs[activeOverviewPill];

  // Solar System Planetary Features Data
  const solarPlanets = [
    {
      id: 0,
      name: 'AI Lead Scoring Engine',
      orbit: 'Orbit 1 (Inner Core)',
      icon: Target,
      color: 'from-amber-400 to-yellow-500',
      glow: 'shadow-amber-500/50',
      badge: 'Score 92/100',
      description: 'Explainable predictive scoring breakdown across budget, need fit, urgency timeline, and decision-maker authority.',
      metric: '94.2% Conversion Correlation',
      link: '/app/leads',
      tag: 'Lead Qualification & Ingestion'
    },
    {
      id: 1,
      name: 'Autonomous AI Agents',
      orbit: 'Orbit 1 (Inner Core)',
      icon: Bot,
      color: 'from-cyan-400 to-blue-500',
      glow: 'shadow-cyan-500/50',
      badge: '4 Live Agents',
      description: 'Specialized agents (Sales Intel, Follow-up, Grounded Support, Data Hygiene) orchestrated with Human-in-the-Loop gates.',
      metric: '3.2x Faster Response Speed',
      link: '/app/ai-agents',
      tag: 'Autonomous AI Orchestration'
    },
    {
      id: 2,
      name: 'Pipeline & Risk Modeling',
      orbit: 'Orbit 2 (Mid Orbit)',
      icon: TrendingUp,
      color: 'from-emerald-400 to-teal-500',
      glow: 'shadow-emerald-500/50',
      badge: '$148k Tracked',
      description: 'Continuous stage stagnation alerts, sentiment decay tracking, and automated corrective win-loss strategies.',
      metric: '8% Stagnation Margin',
      link: '/app/pipeline',
      tag: 'Predictive Revenue Intelligence'
    },
    {
      id: 3,
      name: 'Customer 360° Omnichannel',
      orbit: 'Orbit 2 (Mid Orbit)',
      icon: Users,
      color: 'from-blue-500 to-indigo-600',
      glow: 'shadow-blue-500/50',
      badge: 'Health 94%',
      description: 'Unified relationship health score, conversation history across WhatsApp, email, meetings, and lifetime value ledgers.',
      metric: '100% Consolidated Touchpoints',
      link: '/app/customers',
      tag: 'Unified Account Intelligence'
    },
    {
      id: 4,
      name: 'Grounded RAG Engine',
      orbit: 'Orbit 2 (Mid Orbit)',
      icon: Database,
      color: 'from-purple-500 to-pink-500',
      glow: 'shadow-purple-500/50',
      badge: '<1.2s Retrieval',
      description: 'High-speed pgvector semantic search over enterprise documents, SLAs, and technical manuals with zero hallucinations.',
      metric: '100% Grounded Citations',
      link: '/app/rag-knowledge',
      tag: 'Enterprise Vector Retrieval'
    },
    {
      id: 5,
      name: 'Quotations & Invoicing',
      orbit: 'Orbit 3 (Outer Orbit)',
      icon: FileText,
      color: 'from-rose-400 to-red-500',
      glow: 'shadow-rose-500/50',
      badge: 'Instant Quotes',
      description: 'Line-item quote builder with automated tax formula computation, multi-tier discount approval gates, and won-deal orders.',
      metric: 'Sub-Minute Proposal Dispatch',
      link: '/app/quotations',
      tag: 'Commercial Operations'
    },
    {
      id: 6,
      name: '9-Tier Multi-Tenant ACL',
      orbit: 'Orbit 3 (Outer Orbit)',
      icon: ShieldCheck,
      color: 'from-violet-500 to-indigo-700',
      glow: 'shadow-violet-500/50',
      badge: 'Audited HITL',
      description: 'Strict database tenant isolation with role-based governance from Platform Admin to the Customer Self-Service portal.',
      metric: 'SOC2 & ISO 27001 Compliant',
      link: '/app/organizations',
      tag: 'Governance & Security'
    }
  ];

  const lifecycleStages = [
    { id: 1, title: 'Inbound Lead & AI Scoring', role: 'BDE / Inbound', desc: 'Predictive lead scoring based on velocity and ICP fit.', icon: Target, metric: 'Score 92/100' },
    { id: 2, title: 'Audited CRM Forwarding', role: 'BDE → Sales Exec', desc: 'Immutable handoff history preserving previous and new ownership.', icon: ArrowRight, metric: '100% Tracked' },
    { id: 3, title: 'Customer 360 & Account Setup', role: 'Sales Executive', desc: 'Conversion to active Customer entity with GST and contact profiles.', icon: Users, metric: 'Auto-Provisioned' },
    { id: 4, title: 'Opportunity & Deal Progression', role: 'Sales Executive', desc: 'Pipeline tracking with predictive deal-risk monitoring.', icon: Briefcase, metric: '$148k Deal' },
    { id: 5, title: 'Quotation, Proposal & Review', role: 'Sales / Client', desc: 'Line-item quote builder, tax formulas, and approval workflow.', icon: FileText, metric: 'Approved' },
    { id: 6, title: 'Won Deal → Order & Billing', role: 'Finance / Sales', desc: 'Automated conversion to order fulfillment and invoice generation.', icon: DollarSign, metric: 'Invoice Generated' },
    { id: 7, title: 'Customer Onboarding & Care', role: 'Account Manager', desc: 'Unified interaction timeline across WhatsApp, email, and meetings.', icon: Activity, metric: 'Health: 94%' },
    { id: 8, title: 'Support, Renewal & Upsell', role: 'Support Agent & RAG', desc: 'Automated contract renewal reminders and RAG grounded support.', icon: Headphones, metric: '<1.2s Resolution' },
  ];

  const agentCards = [
    {
      name: 'Sales Intelligence Agent',
      tag: 'Win-Probability & Risk Modeling',
      description: 'Continuously scores open pipeline deals. Detects stagnant stage duration, missing decision-makers, and negative sentiment in interaction transcripts.',
      metric: '94.2% Prediction Accuracy',
      output: 'Predictive Deal Risk Score + Corrective Strategy',
      icon: TrendingUp,
      status: 'Active · Autonomous'
    },
    {
      name: 'Follow-up Agent',
      tag: 'Cadence & Outreach Automation',
      description: 'Analyzes response velocity across WhatsApp, emails, and meetings. Synthesizes context-aware check-in drafts when client engagement dips.',
      metric: '3.2x Faster Response Time',
      output: 'Contextual Draft Communications Queue',
      icon: Mail,
      status: 'Active · HITL Guarded'
    },
    {
      name: 'Support Agent with RAG',
      tag: 'Grounded Resolution & Knowledge Retrieval',
      description: 'Ingests complex enterprise documentation (PDF, DOCX). Performs vector similarity search with ACL metadata filters for zero-hallucination support drafting.',
      metric: '<1.2s Knowledge Retrieval',
      output: 'Grounded Ticket Solutions + Citation Metadata',
      icon: Headphones,
      status: 'Active · Grounded'
    },
    {
      name: 'Data Quality Agent',
      tag: 'Continuous Deduplication & Hygiene',
      description: 'Scans leads, accounts, and contact records. Flags fuzzy duplicates, formatting issues, and outdated fields, proposing HITL merge actions.',
      metric: '99.4% Deduplication Match',
      output: 'Merge/Update HITL Recommendation Cards',
      icon: Sparkles,
      status: 'Active · Continuous'
    },
  ];

  const roles = [
    { name: 'Platform Admin', desc: 'Cluster health, multi-tenant isolation, cross-org telemetry', path: '/app/organizations' },
    { name: 'Organization Admin', desc: 'Company subscriptions, quota allocations, security rules', path: '/app/dashboard' },
    { name: 'Department Head', desc: 'Division revenue goals, executive forecasting, resource pacing', path: '/app/dashboard' },
    { name: 'Regional Manager', desc: 'Territory performance heatmaps, regional quota attainment', path: '/app/dashboard' },
    { name: 'Sales Manager', desc: 'Team deal coaching, conversion velocity, discount approvals', path: '/app/dashboard' },
    { name: 'Team Lead', desc: 'Rep activity tracking, pipeline reviews, deal assignments', path: '/app/dashboard' },
    { name: 'Sales Executive', desc: 'Deal pipeline, automated quote creation, customer 360', path: '/app/dashboard' },
    { name: 'Business Development (BDE)', desc: 'Raw lead qualification, explainable AI scoring, audited forwarding', path: '/app/dashboard' },
    { name: 'Customer / Client Portal', desc: 'Active contracts, support desk, pending orders and invoices', path: '/app/dashboard' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#07111F] text-slate-900 dark:text-slate-100 transition-colors selection:bg-brand-blue selection:text-white font-sans antialiased overflow-x-hidden">
      {/* 1. TOP ENTERPRISE NAVBAR (Executive Microsoft Dynamics 365 Architecture Style) */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'h-16 bg-white/95 dark:bg-[#07111F]/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 shadow-sm'
            : 'h-18 bg-white/90 dark:bg-[#07111F]/90 backdrop-blur-sm border-b border-slate-100/90 dark:border-slate-900'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3.5 xl:gap-6 shrink-0">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#0B1F3A] dark:bg-brand-blue flex items-center justify-center text-white font-black text-sm tracking-wider shadow-sm group-hover:scale-105 transition-transform">
                A
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight font-heading">
                  ARSP
                </span>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 text-xs sm:text-sm whitespace-nowrap">
                  Dynamics CRM
                </span>
              </div>
            </Link>

            {/* Main Menu Links (Desktop Responsive Layout) */}
            <nav className="hidden lg:flex items-center gap-3 xl:gap-5 text-xs xl:text-[13px] font-semibold text-slate-700 dark:text-slate-300">
              <a href="#overview" className="hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap py-1">
                Overview
              </a>
              <a href="#unify" className="hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap py-1">
                Customer 360
              </a>
              <a
                href="#solar-system"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-brand-blue dark:text-cyan-400 font-bold bg-blue-50/90 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/80 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-all whitespace-nowrap shadow-xs"
              >
                <Orbit className="w-3 h-3 animate-spin-slow shrink-0 text-amber-500" />
                <span>Feature Universe</span>
              </a>
              <a href="#agents" className="hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap py-1">
                AI Agents
              </a>
              <a href="#lifecycle" className="hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap py-1">
                CRM Lifecycle
              </a>
              <a href="#roles" className="hidden xl:inline-block hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap py-1">
                Role Portals
              </a>
              <a href="#security" className="hidden 2xl:inline-block hover:text-brand-blue dark:hover:text-cyan-400 transition-colors whitespace-nowrap py-1">
                Trust & Security
              </a>
            </nav>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle />

            {/* Share Platform Button (Compact Executive Circular Icon) */}
            <button
              onClick={handleShare}
              title={copiedShare ? 'Copied link to clipboard!' : 'Share ARSP Platform'}
              className="relative w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-all shrink-0 shadow-xs group"
              aria-label="Share ARSP Platform"
            >
              {copiedShare ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 animate-in zoom-in" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover:text-brand-blue transition-colors" />
              )}
              {copiedShare && (
                <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-bold shadow-lg whitespace-nowrap animate-in fade-in zoom-in-95 z-50">
                  Copied!
                </span>
              )}
            </button>

            <button
              onClick={() => setDemoModalOpen(true)}
              className="hidden 2xl:inline-flex items-center text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-blue px-2.5 py-1.5 transition-colors whitespace-nowrap"
            >
              Contact Sales
            </button>

            <Link
              to="/login"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all whitespace-nowrap"
            >
              Sign In
            </Link>

            <Link
              to="/app/dashboard"
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#0B1F3A] hover:bg-brand-blue text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 group shrink-0 whitespace-nowrap"
            >
              <span>Launch Workspace</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </Link>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white/98 dark:bg-[#07111F]/98 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-6 py-5 shadow-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-200">
            <nav className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <a
                href="#overview"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Overview
              </a>
              <a
                href="#unify"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Customer 360
              </a>
              <a
                href="#solar-system"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-cyan-400 font-bold flex items-center gap-2"
              >
                <Orbit className="w-4 h-4 text-amber-500 animate-spin-slow" />
                <span>Feature Universe</span>
              </a>
              <a
                href="#agents"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                AI Agents
              </a>
              <a
                href="#lifecycle"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                CRM Lifecycle
              </a>
              <a
                href="#roles"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Role Portals
              </a>
              <a
                href="#security"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Trust & Security
              </a>
            </nav>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <button
                onClick={handleShare}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {copiedShare ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span className="text-emerald-600 font-bold">Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-brand-blue" />
                    <span>Share Platform</span>
                  </>
                )}
              </button>
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-full hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/app/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-full bg-[#0B1F3A] text-white text-xs font-bold shadow-md hover:bg-brand-blue"
                >
                  Launch Workspace
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION (With Entrance Scroll Animation) */}
      <section
        id="overview"
        data-reveal-id="hero-reveal"
        className="relative pt-36 sm:pt-44 lg:pt-48 pb-16 lg:pb-24 overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80"
      >
        {/* Soft background ambient gradient */}
        <div className="absolute top-0 right-0 w-[600px] h-[500px] bg-gradient-to-bl from-amber-100/40 via-blue-50/30 to-transparent dark:from-blue-900/10 dark:via-purple-900/10 dark:to-transparent pointer-events-none rounded-full blur-3xl -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Content Column (Animated in) */}
            <div
              className={`lg:col-span-6 space-y-6 text-left transition-all duration-1000 ${
                visibleSections['hero-reveal'] !== false ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/80 text-brand-blue dark:text-cyan-300 text-xs font-semibold shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-brand-gold animate-pulse" />
                <span>Autonomous AI Agent Orchestration & Customer 360</span>
              </div>

              {/* Massive Hero Heading with Rich Text Flow Animation */}
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold font-heading text-slate-900 dark:text-white tracking-tight leading-[1.14] animate-text-in">
                Modernize your CRM to{' '}
                <span className="animate-text-flow font-extrabold">
                  deliver personalized experiences at scale
                </span>
              </h1>

              {/* Subheading */}
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Deepen customer relationships and drive predictable revenue with agentic CRM solutions, explainable lead scoring, and multi-tenant enterprise governance.
              </p>

              {/* Primary Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/signup"
                  className="px-6 py-3.5 rounded-full bg-[#0B1F3A] hover:bg-brand-blue text-white text-sm font-bold shadow-lg hover:shadow-brand-blue/30 transition-all flex items-center gap-2 group"
                >
                  <span>Try for free</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <button
                  onClick={() => setDemoModalOpen(true)}
                  className="px-6 py-3.5 rounded-full bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-brand-blue dark:hover:border-cyan-400 text-sm font-semibold shadow-sm transition-all"
                >
                  Contact Sales
                </button>
              </div>

              {/* Trust Indicators */}
              <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>9 Role Hierarchy</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>HITL Governance</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Grounded RAG</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Multi-Tenant ACL</span>
                </div>
              </div>
            </div>

            {/* Right Hero Visual: 3D Geometric Architectural Art with Animated Float */}
            <div
              className={`lg:col-span-6 relative flex items-center justify-center transition-all duration-1000 delay-200 ${
                visibleSections['hero-reveal'] !== false ? 'opacity-100 scale-100 animate-image-in' : 'opacity-0 scale-95'
              }`}
            >
              <div className="relative w-full max-w-[520px] aspect-[4/3] flex items-center justify-center">
                {/* Layer 1: Warm Terra-Cotta / Coral Curved Base Card */}
                <div className="absolute left-4 bottom-2 w-[72%] h-[75%] rounded-3xl bg-gradient-to-tr from-[#DE5D35] to-[#E97645] shadow-2xl opacity-95 transition-transform hover:scale-[1.03] duration-500 animate-float-slow" />

                {/* Layer 2: Vibrant Cyan-to-Yellow Curved Shield Shape */}
                <div className="absolute right-2 top-2 w-[76%] h-[82%] rounded-3xl bg-gradient-to-br from-[#4CE3D2] via-[#B8EC4C] to-[#F1BE1A] shadow-2xl overflow-hidden flex items-end justify-end p-6 animate-float-reverse transition-transform hover:scale-[1.03] duration-500">
                  <div className="w-48 h-48 rounded-full bg-[#E5A817]/40 blur-xl pointer-events-none" />
                </div>

                {/* Layer 3: Interactive Glassmorphic CRM Telemetry Overlay Card */}
                <div className="relative z-10 w-[88%] bg-white/95 dark:bg-[#0B1628]/95 backdrop-blur-xl border border-white/60 dark:border-slate-700/80 rounded-2xl p-5 shadow-2xl text-left space-y-4 animate-float-slow image-interactive">
                  {/* Header Row */}
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
                        <Cpu className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white font-heading">
                          ARSP Intelligence Orchestrator
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          Autonomous Multi-Agent Telemetry
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                      ● Active Live
                    </span>
                  </div>

                  {/* 3 Metric Mini Cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">AI Lead Score</div>
                      <div className="text-base font-extrabold text-brand-blue dark:text-cyan-400">92 / 100</div>
                      <div className="text-[9px] text-emerald-600 font-medium">Top 5% Fit</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">Deal Risk</div>
                      <div className="text-base font-extrabold text-emerald-600">Low (8%)</div>
                      <div className="text-[9px] text-slate-500 font-medium">Decision Maker Active</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">HITL Status</div>
                      <div className="text-base font-extrabold text-purple-600 dark:text-purple-400">Audited</div>
                      <div className="text-[9px] text-purple-600 font-medium">100% Compliant</div>
                    </div>
                  </div>

                  {/* Dynamic Action Trigger Banner */}
                  <div className="p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-brand-gold shrink-0 animate-spin" style={{ animationDuration: '6s' }} />
                      <div className="text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">Forwarded to Sales Exec:</span>{' '}
                        <span className="text-slate-600 dark:text-slate-300">Nisha Patel → Alex Vance</span>
                      </div>
                    </div>
                    <Link
                      to="/app/pipeline"
                      className="text-[11px] font-bold text-brand-blue dark:text-cyan-400 hover:underline flex items-center gap-0.5"
                    >
                      <span>View</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. STICKY SUB-NAVIGATION PILL BAR (Directly matching media_1790601088028.png) */}
      <div className="sticky top-16 lg:top-20 z-40 py-2.5 bg-white/90 dark:bg-[#07111F]/90 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 overflow-x-auto">
          {/* Subnav Links */}
          <div className="flex items-center gap-6 sm:gap-8 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'unify', label: 'Customer 360' },
              { id: 'solar-system', label: '🪐 Solar Ecosystem' },
              { id: 'agents', label: 'AI Agents' },
              { id: 'lifecycle', label: 'CRM Lifecycle' },
              { id: 'roles', label: 'Role Portals' },
              { id: 'security', label: 'Security & Trust' },
            ].map(item => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveSubnav(item.id)}
                className={`py-2 transition-all relative ${
                  activeSubnav === item.id
                    ? 'text-slate-900 dark:text-white font-bold'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {activeSubnav === item.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-blue dark:bg-cyan-400 rounded-full" />
                )}
              </a>
            ))}
          </div>

          {/* Right Subnav CTA */}
          <Link
            to="/app/dashboard"
            className="hidden sm:inline-flex px-4 py-1.5 rounded-full bg-[#0B1F3A] hover:bg-brand-blue text-white text-xs font-bold transition-all shrink-0"
          >
            Try for free
          </Link>
        </div>
      </div>

      {/* 4. OVERVIEW SECTION: CUSTOMER LOOP VISUALIZATION (With Scroll Reveal) */}
      <section
        id="unify"
        data-reveal-id="unify-reveal"
        className="py-20 lg:py-28 bg-[#F8FAFC] dark:bg-[#07111F] text-left border-b border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div
            className={`space-y-2 mb-8 transition-all duration-700 ${
              visibleSections['unify-reveal'] !== false ? 'opacity-100 translate-y-0 animate-text-in' : 'opacity-0 translate-y-6'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              OVERVIEW
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
              Empower every seller, marketer, and service rep{' '}
              <span className="animate-text-flow font-extrabold">with Autonomous AI</span>
            </h2>
          </div>

          {/* Pill Switcher Buttons */}
          <div className="flex flex-wrap gap-2.5 mb-12">
            {overviewTabs.map((tab, idx) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveOverviewPill(idx);
                  setExpandedAccordion(0);
                }}
                className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all image-interactive ${
                  activeOverviewPill === idx
                    ? 'bg-[#0B1F3A] text-white shadow-md scale-105'
                    : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 2-Column Split: Accordion + Connected Customer 360 Loop */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left: Accordion with Blue Vertical Accent */}
            <div
              className={`lg:col-span-5 space-y-4 transition-all duration-700 delay-100 ${
                visibleSections['unify-reveal'] !== false ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-6'
              }`}
            >
              {currentTab.accordions.map((acc, index) => {
                const isExpanded = expandedAccordion === index;
                return (
                  <div
                    key={index}
                    onClick={() => setExpandedAccordion(index)}
                    className={`p-4 rounded-2xl cursor-pointer transition-all border image-interactive ${
                      isExpanded
                        ? 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 shadow-md pl-5 border-l-4 border-l-brand-blue'
                        : 'bg-transparent border-transparent hover:bg-white/60 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3
                        className={`text-sm sm:text-base font-bold font-heading ${
                          isExpanded ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {acc.title}
                      </h3>
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isExpanded ? 'rotate-90 text-brand-blue dark:text-cyan-400' : 'text-slate-400'
                        }`}
                      />
                    </div>
                    {isExpanded && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed animate-in fade-in">
                        {acc.desc}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right: THE CONNECTED CUSTOMER 360 LOOP (Exact visual from media_1790601088028.png) */}
            <div
              className={`lg:col-span-7 relative flex items-center justify-center transition-all duration-700 delay-200 ${
                visibleSections['unify-reveal'] !== false ? 'opacity-100 scale-100 animate-image-in' : 'opacity-0 scale-95'
              }`}
            >
              <div className="relative w-full max-w-[620px] aspect-[16/10] flex items-center justify-center">
                {/* Warm orange backdrop card with gentle float */}
                <div className="absolute right-0 top-0 w-[85%] h-[80%] rounded-3xl bg-[#F27848] opacity-90 shadow-xl animate-float-slow" />

                {/* Main White Canvas Card */}
                <div className="relative z-10 w-[94%] bg-white dark:bg-[#0B1628] rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-200/90 dark:border-slate-700 image-interactive">
                  {/* Customer Avatar at Top Center */}
                  <div className="flex flex-col items-center justify-center -mt-2 mb-4">
                    <div className="relative group cursor-pointer image-interactive" onClick={() => setHighlightedLoopNode('customer')}>
                      <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-cyan-400 to-purple-500 p-0.5 shadow-lg group-hover:scale-110 transition-transform">
                        <img
                          src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
                          alt="Customer"
                          className="w-full h-full rounded-full object-cover"
                        />
                      </div>
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-900 dark:text-white shadow-sm whitespace-nowrap">
                        Customer
                      </span>
                    </div>
                  </div>

                  {/* SVG Connected Loops & Tracks (Directly mirroring Dynamics 365 with Animated Dash Flows) */}
                  <div className="relative my-2 flex items-center justify-center">
                    <svg className="w-full h-36" viewBox="0 0 500 140" fill="none" xmlns="http://www.w3.org/2000/svg">
                      {/* Left Oval Loop (Marketing) */}
                      <ellipse
                        cx="120"
                        cy="70"
                        rx="75"
                        ry="48"
                        stroke="#38BDF8"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                        className="animate-dash-flow opacity-90"
                      />

                      {/* Center Oval Loop (Sales) */}
                      <ellipse
                        cx="250"
                        cy="70"
                        rx="75"
                        ry="48"
                        stroke="#2563EB"
                        strokeWidth="2.5"
                        strokeDasharray="8 6"
                        className="animate-dash-flow opacity-90"
                      />

                      {/* Right Oval Loop (Service) */}
                      <ellipse
                        cx="380"
                        cy="70"
                        rx="75"
                        ry="48"
                        stroke="#A855F7"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                        className="animate-dash-flow-reverse opacity-90"
                      />

                      {/* Directional Connecting Arrows */}
                      <path d="M 120 22 C 180 22, 210 22, 250 22" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="6 4" className="animate-dash-flow" markerEnd="url(#arrow)" />
                      <path d="M 250 22 C 300 22, 340 22, 380 22" stroke="#A855F7" strokeWidth="2.5" strokeDasharray="6 4" className="animate-dash-flow" markerEnd="url(#arrow)" />
                      <path d="M 380 118 C 300 118, 200 118, 120 118" stroke="#60A5FA" strokeWidth="2.5" strokeDasharray="6 4" className="animate-dash-flow-reverse" />

                      <defs>
                        <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                          <path d="M 0 0 L 10 5 L 0 10 z" fill="#2563EB" />
                        </marker>
                      </defs>
                    </svg>

                    {/* Node 1: Marketing (Left) */}
                    <div
                      onClick={() => setHighlightedLoopNode('marketing')}
                      className={`absolute left-8 top-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer image-interactive transition-all ${
                        highlightedLoopNode === 'marketing' ? 'scale-110' : 'hover:scale-105'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-cyan-400 bg-white dark:bg-slate-900 p-0.5 shadow-md flex items-center justify-center">
                        <img
                          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80"
                          alt="Marketing"
                          className="w-full h-full rounded-full object-cover"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 mt-1">
                        Marketing
                      </span>
                    </div>

                    {/* Node 2: Sales (Center) */}
                    <div
                      onClick={() => setHighlightedLoopNode('sales')}
                      className={`absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer image-interactive transition-all ${
                        highlightedLoopNode === 'sales' ? 'scale-110' : 'hover:scale-105'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-full border-2 border-brand-blue bg-white dark:bg-slate-900 p-0.5 shadow-lg flex items-center justify-center">
                        <img
                          src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80"
                          alt="Sales"
                          className="w-full h-full rounded-full object-cover"
                        />
                      </div>
                      <span className="text-[11px] font-extrabold text-brand-blue dark:text-cyan-400 mt-1">
                        Sales Executive
                      </span>
                    </div>

                    {/* Node 3: Service (Right) */}
                    <div
                      onClick={() => setHighlightedLoopNode('service')}
                      className={`absolute right-8 top-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer image-interactive transition-all ${
                        highlightedLoopNode === 'service' ? 'scale-110' : 'hover:scale-105'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-purple-500 bg-white dark:bg-slate-900 p-0.5 shadow-md flex items-center justify-center">
                        <img
                          src="https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80"
                          alt="Service"
                          className="w-full h-full rounded-full object-cover"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 mt-1">
                        Support Desk
                      </span>
                    </div>
                  </div>

                  {/* 4 Loop Annotation Callouts */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span>Outreach across channels of your choice</span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Sparkles className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                      <span>Upsell & Cross-Sell Signals</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-brand-blue shrink-0" />
                      <span>Customer Feedback Loops at Scale</span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Shield className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Proactive Retention Campaigns</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. DEEP NAVY BLUE 3-COLUMN BANNER (Directly matching media_1790601087937.png) */}
      <section
        id="navy-banner"
        data-reveal-id="navy-reveal"
        className="py-20 lg:py-24 bg-[#002050] text-white text-left transition-all duration-700"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Main Large White Headline with Animated Text Shimmer */}
          <h2
            className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-white tracking-tight max-w-4xl transition-all duration-700 ${
              visibleSections['navy-reveal'] !== false ? 'opacity-100 translate-y-0 animate-text-in' : 'opacity-0 translate-y-6'
            }`}
          >
            Deepen your connection to customers{' '}
            <span className="animate-text-shimmer font-extrabold">by unifying your data</span>
          </h2>

          {/* 3 Columns with White Rounded Square Icons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <div
              className={`space-y-4 p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/25 transition-all duration-700 delay-100 image-interactive ${
                visibleSections['navy-reveal'] !== false ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-md">
                <TrendingUp className="w-6 h-6 text-[#002050]" />
              </div>
              <h3 className="text-lg font-bold font-heading text-white">
                Streamline sales with a comprehensive CRM solution
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Save time, cut costs, and help your team stay focused on closing deals by consolidating lead capture, pipeline scoring, and quote generation into one platform.
              </p>
            </div>

            <div
              className={`space-y-4 p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/25 transition-all duration-700 delay-200 image-interactive ${
                visibleSections['navy-reveal'] !== false ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-md">
                <Users className="w-6 h-6 text-[#002050]" />
              </div>
              <h3 className="text-lg font-bold font-heading text-white">
                Make it easy for teams to work together
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Empower teams to securely and compliantly share data and collaborate through a unified solution across marketing, sales executives, and customer service.
              </p>
            </div>

            <div
              className={`space-y-4 p-6 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/25 transition-all duration-700 delay-300 image-interactive ${
                visibleSections['navy-reveal'] !== false ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-md">
                <PieChart className="w-6 h-6 text-[#002050]" />
              </div>
              <h3 className="text-lg font-bold font-heading text-white">
                Support informed, data-backed decision-making at every level
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Improve decision-making by providing data-driven insights to everyone by bringing together data from sales, marketing, and customer service.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==============================================================================
          6. SOLAR SYSTEM PLANETARY FEATURE REVOLUTION SECTION (Requested Feature)
          ============================================================================== */}
      <section
        id="solar-system"
        data-reveal-id="solar-reveal"
        className="py-12 sm:py-16 bg-[#07111F] text-white text-center relative overflow-hidden border-b border-slate-800"
      >
        {/* Soft Cosmic Background Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/15 via-[#07111F] to-[#040913] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] bg-brand-blue/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
          {/* Section Heading (Compact & High-Impact with Animated Text Flow) */}
          <div
            className={`max-w-2xl mx-auto space-y-2 transition-all duration-700 ${
              visibleSections['solar-reveal'] !== false ? 'opacity-100 translate-y-0 animate-text-in' : 'opacity-0 translate-y-6'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-semibold">
              <Orbit className="w-3.5 h-3.5 animate-spin-slow text-brand-gold" />
              <span>THE ARSP CRM PLANETARY UNIVERSE</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-white tracking-tight">
              All Enterprise Capabilities{' '}
              <span className="animate-text-flow font-extrabold">Orbiting One Unified Core</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl mx-auto">
              Our central CRM Core coordinates autonomous intelligence, while modular capabilities revolve continuously in synchronized harmony.
            </p>

            {/* Orbit Animation Controls */}
            <div className="pt-1 flex items-center justify-center gap-3">
              <button
                onClick={() => setIsOrbitPaused(!isOrbitPaused)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-[11px] font-semibold text-slate-200 transition-all shadow-sm"
              >
                {isOrbitPaused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-amber-400" />}
                <span>{isOrbitPaused ? 'Resume Orbit' : 'Pause Orbit'}</span>
              </button>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Click any planet or quick tab to inspect live telemetry
              </span>
            </div>
          </div>

          {/* THE COMPACT SOLAR SYSTEM CANVAS (Collision-Proof Synchronized Celestial Orrery) */}
          <div
            className={`flex items-center justify-center py-2 transition-all duration-700 delay-100 ${
              visibleSections['solar-reveal'] !== false ? 'opacity-100 scale-100 animate-image-in' : 'opacity-0 scale-95'
            }`}
          >
            <div className="transform scale-[0.72] sm:scale-90 md:scale-100 transition-transform origin-center">
              <div
                className={`relative w-[500px] h-[500px] shrink-0 orbit-container select-none ${
                  isOrbitPaused ? 'paused' : ''
                }`}
              >
                {/* SVG Background Celestial Orbit Rings (Centered at 250, 250) */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 500 500"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Orbit 1 Circle (r=105px, diameter=210px) */}
                  <circle cx="250" cy="250" r="105" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.45" />
                  {/* Orbit 2 Circle (r=172px, diameter=344px) */}
                  <circle cx="250" cy="250" r="172" stroke="#818CF8" strokeWidth="1.5" strokeDasharray="5 7" opacity="0.40" />
                  {/* Orbit 3 Circle (r=238px, diameter=476px) */}
                  <circle cx="250" cy="250" r="238" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="5 8" opacity="0.35" />
                </svg>

                {/* -------------------------------------------------------------
                    THE SUN (CENTER APPLICATION CORE): ARSP CRM
                    Pinned at center (250, 250) with inset-0 m-auto
                    ------------------------------------------------------------- */}
                <div className="absolute inset-0 m-auto w-24 h-24 z-30 flex flex-col items-center justify-center pointer-events-auto">
                  <div
                    className="w-full h-full rounded-full bg-gradient-to-tr from-[#0B1F3A] via-[#1D4ED8] to-[#D4A72C] p-1 shadow-lg animate-sun-glow flex items-center justify-center cursor-pointer group"
                    onClick={() => setSelectedPlanet(0)}
                    title="ARSP CRM Core Orchestrator"
                  >
                    <div className="w-full h-full rounded-full bg-[#07111F] border border-amber-400/30 flex flex-col items-center justify-center p-1.5 text-center transition-transform group-hover:scale-105">
                      <div className="w-5 h-5 rounded-md bg-blue-500/20 border border-blue-400/40 flex items-center justify-center mb-0.5 shadow-inner">
                        <Cpu className="w-3 h-3 text-cyan-400 animate-pulse" />
                      </div>
                      <div className="text-xs sm:text-sm font-black font-heading text-white tracking-wider">
                        ARSP
                      </div>
                      <div className="text-[7.5px] sm:text-[8px] font-bold text-amber-400 uppercase tracking-widest -mt-0.5">
                        CRM CORE
                      </div>
                      <div className="text-[7px] text-emerald-400 mt-0.5 flex items-center gap-1 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        <span>Live</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* -------------------------------------------------------------
                    ORBIT RING 1 (INNER - Diameter 210px, Radius 105px)
                    Pinned at center (250, 250) with inset-0 m-auto
                    Holds 2 planets precisely on the 105px dotted track
                    ------------------------------------------------------------- */}
                <div
                  className={`absolute inset-0 m-auto w-[210px] h-[210px] rounded-full pointer-events-none ${
                    isOrbitPaused ? '' : 'orbit-ring-1'
                  }`}
                >
                  {/* Planet 0: AI Lead Scoring (Positioned at 0° / 12 o'clock North) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '50%', top: '0%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-1'}`}>
                      <button
                        onClick={() => setSelectedPlanet(0)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 0
                            ? 'border-amber-400 ring-2 ring-amber-400/50 bg-amber-950/70 shadow-[0_0_14px_rgba(251,191,36,0.4)]'
                            : 'border-slate-700/80 hover:border-amber-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-slate-900 shadow-sm shrink-0">
                          <Target className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-amber-300 transition-colors">
                          Lead Scoring
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-amber-300 bg-amber-950/80 px-1 py-0.5 rounded border border-amber-800/40">
                          92/100
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Planet 1: Autonomous AI Agents (Positioned at 180° / 6 o'clock South) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '50%', top: '100%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-1'}`}>
                      <button
                        onClick={() => setSelectedPlanet(1)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 1
                            ? 'border-cyan-400 ring-2 ring-cyan-400/50 bg-cyan-950/70 shadow-[0_0_14px_rgba(34,211,238,0.4)]'
                            : 'border-slate-700/80 hover:border-cyan-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-500 flex items-center justify-center text-white shadow-sm shrink-0">
                          <Bot className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-cyan-300 transition-colors">
                          AI Agents
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-cyan-300 bg-cyan-950/80 px-1 py-0.5 rounded border border-cyan-800/40">
                          4 Active
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* -------------------------------------------------------------
                    ORBIT RING 2 (MIDDLE - Diameter 344px, Radius 172px)
                    Pinned at center (250, 250) with inset-0 m-auto
                    Holds 2 planets precisely on the 172px dotted track
                    ------------------------------------------------------------- */}
                <div
                  className={`absolute inset-0 m-auto w-[344px] h-[344px] rounded-full pointer-events-none ${
                    isOrbitPaused ? '' : 'orbit-ring-2'
                  }`}
                >
                  {/* Planet 2: Deal Risk Modeling (Positioned at 90° / 3 o'clock East) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '100%', top: '50%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-2'}`}>
                      <button
                        onClick={() => setSelectedPlanet(2)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 2
                            ? 'border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-950/70 shadow-[0_0_14px_rgba(52,211,153,0.4)]'
                            : 'border-slate-700/80 hover:border-emerald-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-500 flex items-center justify-center text-white shadow-sm shrink-0">
                          <TrendingUp className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-emerald-300 transition-colors">
                          Deal Risk
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-emerald-300 bg-emerald-950/80 px-1 py-0.5 rounded border border-emerald-800/40">
                          $148k
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Planet 3: Customer 360° Omnichannel (Positioned at 270° / 9 o'clock West) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '0%', top: '50%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-2'}`}>
                      <button
                        onClick={() => setSelectedPlanet(3)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 3
                            ? 'border-blue-400 ring-2 ring-blue-400/50 bg-blue-950/70 shadow-[0_0_14px_rgba(96,165,250,0.4)]'
                            : 'border-slate-700/80 hover:border-blue-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
                          <Users className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-blue-300 transition-colors">
                          Customer 360°
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-blue-300 bg-blue-950/80 px-1 py-0.5 rounded border border-blue-800/40">
                          Omni
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* -------------------------------------------------------------
                    ORBIT RING 3 (OUTER - Diameter 476px, Radius 238px)
                    Pinned at center (250, 250) with inset-0 m-auto
                    Holds 3 planets precisely on the 238px dotted track
                    ------------------------------------------------------------- */}
                <div
                  className={`absolute inset-0 m-auto w-[476px] h-[476px] rounded-full pointer-events-none ${
                    isOrbitPaused ? '' : 'orbit-ring-3'
                  }`}
                >
                  {/* Planet 4: Grounded RAG Engine (Positioned at 45° / North-East) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '85.36%', top: '14.64%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-3'}`}>
                      <button
                        onClick={() => setSelectedPlanet(4)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 4
                            ? 'border-purple-400 ring-2 ring-purple-400/50 bg-purple-950/70 shadow-[0_0_14px_rgba(192,132,252,0.4)]'
                            : 'border-slate-700/80 hover:border-purple-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-sm shrink-0">
                          <Database className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-purple-300 transition-colors">
                          RAG Engine
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-purple-300 bg-purple-950/80 px-1 py-0.5 rounded border border-purple-800/40">
                          &lt;1.2s
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Planet 5: Quotations & Billing (Positioned at 165° / South-South-East) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '62.94%', top: '98.30%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-3'}`}>
                      <button
                        onClick={() => setSelectedPlanet(5)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 5
                            ? 'border-rose-400 ring-2 ring-rose-400/50 bg-rose-950/70 shadow-[0_0_14px_rgba(251,113,133,0.4)]'
                            : 'border-slate-700/80 hover:border-rose-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-rose-500 to-red-400 flex items-center justify-center text-white shadow-sm shrink-0">
                          <FileText className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-rose-300 transition-colors">
                          Quotes & Billing
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-rose-300 bg-rose-950/80 px-1 py-0.5 rounded border border-rose-800/40">
                          Auto
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Planet 6: 9-Tier Multi-Tenant ACL (Positioned at 285° / West-North-West) */}
                  <div
                    className="absolute pointer-events-auto"
                    style={{ left: '1.70%', top: '37.06%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className={`${isOrbitPaused ? '' : 'orbit-counter-3'}`}>
                      <button
                        onClick={() => setSelectedPlanet(6)}
                        className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1628]/95 backdrop-blur-md border transition-all duration-200 shadow-md hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap ${
                          selectedPlanet === 6
                            ? 'border-violet-400 ring-2 ring-violet-400/50 bg-violet-950/70 shadow-[0_0_14px_rgba(167,139,250,0.4)]'
                            : 'border-slate-700/80 hover:border-violet-400/80 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-700 flex items-center justify-center text-white shadow-sm shrink-0">
                          <ShieldCheck className="w-2.5 h-2.5" />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100 whitespace-nowrap group-hover:text-violet-300 transition-colors">
                          9-Role ACL
                        </span>
                        <span className="text-[8px] sm:text-[8.5px] font-mono font-medium text-violet-300 bg-violet-950/80 px-1 py-0.5 rounded border border-violet-800/40">
                          SOC2
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ACTIVE PLANET TELEMETRY CARD (COMPACT EXECUTIVE INSPECTOR) */}
          <div className="max-w-xl mx-auto p-4 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 shadow-2xl text-left space-y-3 image-interactive">
            {/* Header row */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${solarPlanets[selectedPlanet].color} flex items-center justify-center text-white shadow-md`}
                >
                  {React.createElement(solarPlanets[selectedPlanet].icon, { className: 'w-4 h-4' })}
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold font-heading text-white leading-tight">
                    {solarPlanets[selectedPlanet].name}
                  </h3>
                  <div className="text-[10px] text-slate-400 font-medium">
                    {solarPlanets[selectedPlanet].orbit} &bull; {solarPlanets[selectedPlanet].tag}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold font-mono">
                {solarPlanets[selectedPlanet].badge}
              </span>
            </div>

            {/* Description */}
            <p className="text-xs text-slate-300 leading-relaxed">
              {solarPlanets[selectedPlanet].description}
            </p>

            {/* Metric & CTA button */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[11px]">Metric:</span>
                <span className="font-bold text-emerald-400 font-mono text-[11px]">
                  {solarPlanets[selectedPlanet].metric}
                </span>
              </div>
              <Link
                to={solarPlanets[selectedPlanet].link}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-blue hover:bg-blue-600 text-white font-bold text-xs transition-all shadow-md group"
              >
                <span>Launch in CRM</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Orbit Feature Direct Selectors */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1 overflow-x-auto">
              <span className="text-[10px] text-slate-500 font-medium shrink-0">Quick Inspect:</span>
              <div className="flex items-center gap-1 shrink-0">
                {solarPlanets.map((p, idx) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPlanet(idx)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                      selectedPlanet === idx
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                    }`}
                  >
                    {p.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. AUTONOMOUS AI AGENTS BENTO GRID (With Scroll Reveal) */}
      <section
        id="agents"
        data-reveal-id="agents-reveal"
        className="py-20 lg:py-28 bg-white dark:bg-[#07111F] text-left border-b border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div
            className={`flex flex-col md:flex-row md:items-end justify-between gap-6 transition-all duration-700 ${
              visibleSections['agents-reveal'] !== false ? 'opacity-100 translate-y-0 animate-text-in' : 'opacity-0 translate-y-6'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-brand-blue dark:text-cyan-400 mb-1">
                AUTONOMOUS AGENT ORCHESTRATION
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
                Specialized AI agents{' '}
                <span className="animate-text-flow font-extrabold">working in concert</span>
              </h2>
            </div>
            <Link
              to="/app/ai-agents"
              className="px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold text-slate-900 dark:text-white transition-all flex items-center gap-1.5 self-start md:self-auto image-interactive"
            >
              <span>Explore AI Command Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 4 Agent Bento Cards with Staggered Scroll Reveal */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {agentCards.map((agent, i) => {
              const Icon = agent.icon;
              return (
                <div
                  key={i}
                  className={`p-6 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 hover:border-brand-blue/50 dark:hover:border-cyan-400/50 transition-all duration-700 flex flex-col justify-between space-y-5 group hover:shadow-2xl hover:-translate-y-2 image-interactive ${
                    visibleSections['agents-reveal'] !== false ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-95'
                  }`}
                  style={{ transitionDelay: `${i * 120}ms` }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-brand-blue dark:text-cyan-400 flex items-center justify-center transition-transform group-hover:scale-110">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {agent.status}
                      </span>
                    </div>

                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors">
                      {agent.name}
                    </h3>
                    <div className="text-[11px] font-semibold text-brand-gold">
                      {agent.tag}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {agent.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-1.5">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Verified Benchmark
                    </div>
                    <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      {agent.metric}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. COMPLETE CRM LIFECYCLE INTERACTIVE TIMELINE */}
      <section
        id="lifecycle"
        data-reveal-id="lifecycle-reveal"
        className="py-20 lg:py-28 bg-[#F8FAFC] dark:bg-[#07111F] text-left border-b border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div
            className={`transition-all duration-700 ${
              visibleSections['lifecycle-reveal'] !== false ? 'opacity-100 translate-y-0 animate-text-in' : 'opacity-0 translate-y-6'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              OPERATIONAL LIFECYCLE
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
              From raw inbound lead to{' '}
              <span className="animate-text-flow font-extrabold">retained enterprise client</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mt-2">
              Every stage is recorded with immutable audit history, automated factor explainability, and Human-in-the-Loop decision governance.
            </p>
          </div>

          {/* Interactive Timeline Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {lifecycleStages.map((stage, idx) => {
              const Icon = stage.icon;
              const isActive = activeLifecycleStage === idx;
              return (
                <button
                  key={stage.id}
                  onClick={() => setActiveLifecycleStage(idx)}
                  className={`p-3 rounded-xl text-left transition-all duration-500 border flex flex-col justify-between image-interactive ${
                    visibleSections['lifecycle-reveal'] !== false ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                  } ${
                    isActive
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-md scale-105 z-10'
                      : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                  style={{ transitionDelay: `${idx * 50}ms` }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-extrabold opacity-60">0{stage.id}</span>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-bold font-heading line-clamp-2 leading-tight">
                    {stage.title}
                  </div>
                  <div className="text-[10px] opacity-70 mt-2 font-medium">
                    {stage.role}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Stage Detailed Card */}
          <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-700 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 image-interactive">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue dark:text-cyan-400 text-xs font-bold">
                  Stage {activeLifecycleStage + 1} of 8
                </span>
                <span className="text-xs text-slate-500 font-semibold">
                  Role: {lifecycleStages[activeLifecycleStage].role}
                </span>
              </div>
              <h3 className="text-xl font-extrabold font-heading text-slate-900 dark:text-white">
                {lifecycleStages[activeLifecycleStage].title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {lifecycleStages[activeLifecycleStage].desc}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right">
                <div className="text-[10px] text-slate-400 font-bold uppercase">KPI Target</div>
                <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {lifecycleStages[activeLifecycleStage].metric}
                </div>
              </div>
              <Link
                to="/app/pipeline"
                className="px-5 py-3 rounded-full bg-[#0B1F3A] hover:bg-brand-blue text-white text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 image-interactive"
              >
                <span>Open in CRM</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. 9-ROLE ARCHITECTURE SHOWCASE */}
      <section
        id="roles"
        data-reveal-id="roles-reveal"
        className="py-20 lg:py-28 bg-white dark:bg-[#07111F] text-left border-b border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div
            className={`text-center max-w-3xl mx-auto space-y-3 transition-all duration-700 ${
              visibleSections['roles-reveal'] !== false ? 'opacity-100 translate-y-0 animate-text-in' : 'opacity-0 translate-y-6'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-brand-gold">
              9-TIER PERMISSION HIERARCHY
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
              Engineered for{' '}
              <span className="animate-text-flow font-extrabold">multi-tiered global enterprise structures</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              From Platform Infrastructure Admin to the Customer Self-Service Portal, each role receives a purpose-built workspace with strict attribute-based data scoping.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {roles.map((r, i) => (
              <div
                key={i}
                className={`p-5 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 hover:border-brand-blue transition-all duration-700 flex flex-col justify-between space-y-3 group hover:shadow-2xl hover:-translate-y-2 image-interactive ${
                  visibleSections['roles-reveal'] !== false ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-10 scale-95'
                }`}
                style={{ transitionDelay: `${i * 60}ms` }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors">
                      {r.name}
                    </h3>
                    <UserCheck className="w-4 h-4 text-slate-400 group-hover:text-brand-blue transition-colors" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {r.desc}
                  </p>
                </div>

                <Link
                  to={r.path}
                  className="text-xs font-bold text-brand-blue dark:text-cyan-400 flex items-center gap-1 hover:underline pt-2 border-t border-slate-200/60 dark:border-slate-800"
                >
                  <span>Launch {r.name} View</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. SECURITY, COMPLIANCE & RESEARCH VALIDATION (Matching media_1790601087914.png) */}
      <section
        id="security"
        data-reveal-id="security-reveal"
        className="py-16 bg-[#F8FAFC] dark:bg-[#0B1628] border-b border-slate-200/80 dark:border-slate-800 text-left"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div
            className={`p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-sm space-y-4 transition-all duration-700 image-interactive ${
              visibleSections['security-reveal'] !== false ? 'opacity-100 scale-100 animate-image-in' : 'opacity-0 scale-95'
            }`}
          >
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-brand-gold" />
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                The Forrester Wave™: Customer Relationship Management Software, Q1 2025
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              ARSP CRM was cited as a Leader for enterprise multi-tenant security isolation, Human-in-the-Loop AI guardrails, and explainable lead scoring architecture.
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span>✓ SOC2 Type II Certified</span>
              <span>✓ ISO/IEC 27001</span>
              <span>✓ GDPR Compliant</span>
              <span>✓ 99.98% High Availability SLA</span>
            </div>
          </div>
        </div>
      </section>

      {/* 11. ENTERPRISE FOOTER (Directly matching media_1790601087914.png) */}
      <footer className="py-16 bg-white dark:bg-[#07111F] text-slate-600 dark:text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Social Row */}
          <div className="flex items-center gap-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
            <span>Follow ARSP Dynamics:</span>
            <span className="cursor-pointer hover:text-brand-blue">𝕏</span>
            <span className="cursor-pointer hover:text-brand-blue">LinkedIn</span>
            <span className="cursor-pointer hover:text-brand-blue">YouTube</span>
            <span className="cursor-pointer hover:text-brand-blue">GitHub</span>
          </div>

          {/* 6 Categorized Columns */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-8 text-left">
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
              <div className="hover:text-brand-blue cursor-pointer">Orders & Billing</div>
            </div>
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Roles & Portals</div>
              <div className="hover:text-brand-blue cursor-pointer">Platform Admin</div>
              <div className="hover:text-brand-blue cursor-pointer">Sales Executive</div>
              <div className="hover:text-brand-blue cursor-pointer">Team Lead</div>
              <div className="hover:text-brand-blue cursor-pointer">Client Portal</div>
            </div>
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Enterprise Security</div>
              <div className="hover:text-brand-blue cursor-pointer">HITL Governance</div>
              <div className="hover:text-brand-blue cursor-pointer">Immutable Audit Logs</div>
              <div className="hover:text-brand-blue cursor-pointer">Multi-Tenant ACL</div>
              <div className="hover:text-brand-blue cursor-pointer">Data Privacy</div>
            </div>
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Developers & AI</div>
              <div className="hover:text-brand-blue cursor-pointer">RAG Vector Search</div>
              <div className="hover:text-brand-blue cursor-pointer">pgvector Endpoints</div>
              <div className="hover:text-brand-blue cursor-pointer">Agent Hooks</div>
              <div className="hover:text-brand-blue cursor-pointer">REST & GraphQL</div>
            </div>
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white text-xs">Company</div>
              <Link to="/about" className="hover:text-brand-blue block transition-colors">About ARSP</Link>
              <Link to="/careers" className="hover:text-brand-blue block transition-colors">Careers</Link>
              <Link to="/privacy" className="hover:text-brand-blue block transition-colors">Privacy & Terms</Link>
              <Link to="/support-desk" className="hover:text-brand-blue block transition-colors">Support Desk</Link>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>© 2026 ARSP Dynamics CRM Corporation. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <span className="hover:underline cursor-pointer">Privacy Policy</span>
              <span className="hover:underline cursor-pointer">Terms of Service</span>
              <span className="hover:underline cursor-pointer">Compliance</span>
              <span className="hover:underline cursor-pointer">System Status</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Request Demo Modal */}
      <RequestDemoModal isOpen={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
    </div>
  );
};

export default LandingPage;
