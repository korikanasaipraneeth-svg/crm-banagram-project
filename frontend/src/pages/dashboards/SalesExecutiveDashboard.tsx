import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import {
  executiveApi,
  ExecOverviewData,
  ExecLead,
  ExecDeal,
  ExecOpportunity,
  ExecCustomer,
  ExecTask,
  ExecTicket,
  ExecReport,
  ExecNotification,
  ExecCustomer360,
} from '../../services/executiveApi';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { AIInsightCard } from '../../components/cards/AIInsightCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { DashboardTabBar } from '../../components/common/DashboardTabBar';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { LeadScoreModal } from '../../components/ai/LeadScoreModal';
import {
  PhoneCall,
  Mail,
  Calendar,
  Clock,
  Briefcase,
  Users,
  Target,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  FileText,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  CheckSquare,
  LifeBuoy,
  BarChart3,
  Bot,
  Bell,
  ExternalLink,
  ChevronRight,
  Send,
  Building,
  UserCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';

export const SalesExecutiveDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'leads' | 'deals' | 'customers' | 'tasks' | 'tickets' | 'reports' | 'ai' | 'notifications'>('overview');
  
  // Data States
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<ExecOverviewData | null>(null);
  const [leads, setLeads] = useState<ExecLead[]>([]);
  const [deals, setDeals] = useState<ExecDeal[]>([]);
  const [opportunities, setOpportunities] = useState<ExecOpportunity[]>([]);
  const [customers, setCustomers] = useState<ExecCustomer[]>([]);
  const [tasks, setTasks] = useState<ExecTask[]>([]);
  const [tickets, setTickets] = useState<ExecTicket[]>([]);
  const [reports, setReports] = useState<ExecReport | null>(null);
  const [notifications, setNotifications] = useState<ExecNotification[]>([]);
  const [sectionErrors, setSectionErrors] = useState<Record<string, string>>({});
  const [retryingSection, setRetryingSection] = useState<string | null>(null);
  
  // Real-Time Analytics Hook (Single Source of Truth)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics({ period: '30D' });

  // Synchronize 3D Pipeline Stage Composition directly with live deals
  const synchronizedStageDistribution = useMemo(() => {
    if (analyticsData?.pipelineStageDistribution && analyticsData.pipelineStageDistribution.some(st => st.count > 0 || st.value > 0)) {
      return analyticsData.pipelineStageDistribution;
    }
    const stages: Record<string, { count: number; value: number }> = {};
    deals.forEach((d) => {
      const stage = d.stage || 'Discovery';
      if (!stages[stage]) stages[stage] = { count: 0, value: 0 };
      stages[stage].count += 1;
      stages[stage].value += Number(d.value || 0);
    });
    return Object.entries(stages).map(([stage, stats]) => ({
      stage,
      count: stats.count,
      value: stats.value,
    }));
  }, [analyticsData?.pipelineStageDistribution, deals]);

  // Synchronize Lead Conversion Funnel directly with live assigned leads
  const synchronizedLeadFunnel = useMemo(() => {
    if (analyticsData?.leadFunnel && analyticsData.leadFunnel.some(lf => lf.count > 0)) {
      return analyticsData.leadFunnel;
    }
    const total = leads.length;
    const contacted = leads.filter(l => l.status === 'CONTACTED' || l.status === 'QUALIFIED' || l.status === 'CONVERTED').length;
    const qualified = leads.filter(l => l.status === 'QUALIFIED' || l.status === 'CONVERTED').length;
    const oppCount = opportunities.length;
    const converted = leads.filter(l => l.status === 'CONVERTED').length;

    return [
      { stage: 'Inbound Inquiries', count: total, dropRatePct: 0 },
      { stage: 'Contacted & Engaged', count: contacted, dropRatePct: total > 0 ? Math.round(((total - contacted) / total) * 100) : 0 },
      { stage: 'MQL / SQL Qualified', count: qualified, dropRatePct: contacted > 0 ? Math.round(((contacted - qualified) / contacted) * 100) : 0 },
      { stage: 'Opportunity Pipeline', count: oppCount, dropRatePct: qualified > 0 ? Math.round(((qualified - oppCount) / qualified) * 100) : 0 },
      { stage: 'Deals Closed Won', count: converted, dropRatePct: oppCount > 0 ? Math.round(((oppCount - converted) / oppCount) * 100) : 0 },
    ];
  }, [analyticsData?.leadFunnel, leads, opportunities]);

  // Synchronize Trajectory Growth Points directly with live deals and leads
  const synchronizedGrowthData = useMemo(() => {
    if (analyticsData?.salesGrowth && analyticsData.salesGrowth.length > 0) {
      return analyticsData.salesGrowth;
    }
    if (deals.length === 0 && leads.length === 0) return [];

    const monthBuckets: Record<string, { revenue: number; pipeline: number; deals: number; leads: number }> = {};
    deals.forEach((d) => {
      const dDateStr = d.expectedClose || d.lastActivity || (d as any).updatedAt || (d as any).createdAt;
      let monthName = 'Current';
      if (dDateStr) {
        const dt = new Date(dDateStr);
        if (!isNaN(dt.getTime())) {
          monthName = dt.toLocaleDateString(undefined, { month: 'short' });
        }
      }
      if (!monthBuckets[monthName]) monthBuckets[monthName] = { revenue: 0, pipeline: 0, deals: 0, leads: 0 };
      if (d.stage === 'Closed Won' || d.status === 'WON') {
        monthBuckets[monthName].revenue += Number(d.value || 0);
        monthBuckets[monthName].deals += 1;
      } else if (d.stage !== 'Closed Lost' && d.status !== 'LOST') {
        monthBuckets[monthName].pipeline += Number(d.value || 0);
      }
    });

    leads.forEach((l) => {
      let monthName = 'Current';
      if (l.createdAt) {
        const dt = new Date(l.createdAt);
        if (!isNaN(dt.getTime())) {
          monthName = dt.toLocaleDateString(undefined, { month: 'short' });
        }
      }
      if (!monthBuckets[monthName]) monthBuckets[monthName] = { revenue: 0, pipeline: 0, deals: 0, leads: 0 };
      monthBuckets[monthName].leads += 1;
    });

    return Object.entries(monthBuckets).map(([month, stats]) => ({
      month,
      revenue: stats.revenue,
      pipeline: stats.pipeline,
      deals: stats.deals,
      leads: stats.leads,
    }));
  }, [analyticsData?.salesGrowth, deals, leads]);
  
  // Modals & UI States
  const [selectedLeadForScore, setSelectedLeadForScore] = useState<any | null>(null);
  const [selectedCustomer360, setSelectedCustomer360] = useState<ExecCustomer360 | null>(null);
  const [c360Loading, setC360Loading] = useState(false);
  const [convertingLeadId, setConvertingLeadId] = useState<string | null>(null);
  const [conversionSuccessMessage, setConversionSuccessMessage] = useState<string | null>(null);

  // AI Assistant Tab state
  const [aiQuery, setAiQuery] = useState('');
  const [aiThinking, setAiThinking] = useState(false);
  const [aiChat, setAiChat] = useState<Array<{ sender: 'user' | 'assistant'; text: string; recs?: string[]; conf?: number }>>([
    {
      sender: 'assistant',
      text: `Hello ${currentUser?.name || 'Representative'}. I am your Scoped AI Sales Assistant. I have indexed your assigned accounts, pipeline deals, today’s demos, and quota pacing for ${currentUser?.organizationName || 'your enterprise'}.`,
      recs: [
        'Analyze risk on Vance Refrigeration deal',
        'Review Jordan Hayes qualification notes',
        'Check month-to-date quota pacing'
      ],
      conf: 98
    }
  ]);

  // Dedicated independent section reloader
  const reloadSection = async (section: string) => {
    try {
      setRetryingSection(section);
      switch (section) {
        case 'overview': {
          const ov = await executiveApi.getOverview();
          setOverview(ov);
          setSectionErrors(prev => { const n = { ...prev }; delete n.overview; return n; });
          break;
        }
        case 'leads': {
          const lds = await executiveApi.getLeads();
          setLeads(Array.isArray(lds) ? lds : []);
          setSectionErrors(prev => { const n = { ...prev }; delete n.leads; return n; });
          break;
        }
        case 'deals': {
          const dls = await executiveApi.getDeals();
          setDeals(Array.isArray(dls) ? dls : []);
          setSectionErrors(prev => { const n = { ...prev }; delete n.deals; return n; });
          break;
        }
        case 'opportunities': {
          const opps = await executiveApi.getOpportunities();
          setOpportunities(Array.isArray(opps) ? opps : []);
          setSectionErrors(prev => { const n = { ...prev }; delete n.opportunities; return n; });
          break;
        }
        case 'customers': {
          const custs = await executiveApi.getCustomers();
          setCustomers(Array.isArray(custs) ? custs : []);
          setSectionErrors(prev => { const n = { ...prev }; delete n.customers; return n; });
          break;
        }
        case 'tasks': {
          const tskObj = await executiveApi.getTasks();
          const rawTasks = Array.isArray(tskObj) ? tskObj : (tskObj?.tasks || []);
          setTasks(rawTasks);
          setSectionErrors(prev => { const n = { ...prev }; delete n.tasks; return n; });
          break;
        }
        case 'tickets': {
          const tkts = await executiveApi.getTickets();
          setTickets(Array.isArray(tkts) ? tkts : []);
          setSectionErrors(prev => { const n = { ...prev }; delete n.tickets; return n; });
          break;
        }
        case 'reports': {
          const rpt = await executiveApi.getReports();
          setReports(rpt || null);
          setSectionErrors(prev => { const n = { ...prev }; delete n.reports; return n; });
          break;
        }
        case 'notifications': {
          const notifObj = await executiveApi.getNotifications();
          const rawNotifs = Array.isArray(notifObj) ? notifObj : (notifObj?.notifications || []);
          setNotifications(rawNotifs);
          setSectionErrors(prev => { const n = { ...prev }; delete n.notifications; return n; });
          break;
        }
      }
    } catch (err: any) {
      console.warn(`Section reload failed for ${section}:`, err);
      setSectionErrors(prev => ({ ...prev, [section]: err.message || `Failed to reload ${section}` }));
    } finally {
      setRetryingSection(null);
    }
  };

  // Load all dashboard data with independent Promise.allSettled resilience
  const loadData = async () => {
    try {
      setLoading(true);
      const results = await Promise.allSettled([
        executiveApi.getOverview(),       // 0: overview
        executiveApi.getLeads(),          // 1: leads
        executiveApi.getDeals(),          // 2: deals
        executiveApi.getOpportunities(),  // 3: opportunities
        executiveApi.getCustomers(),      // 4: customers
        executiveApi.getTasks(),          // 5: tasks
        executiveApi.getTickets(),        // 6: tickets
        executiveApi.getReports(),        // 7: reports
        executiveApi.getNotifications()   // 8: notifications
      ]);

      const newErrors: Record<string, string> = {};

      // 0: Overview
      if (results[0].status === 'fulfilled') {
        setOverview(results[0].value);
      } else {
        newErrors.overview = results[0].reason?.message || 'Failed to load executive overview';
        console.warn('SalesExec Overview load error:', results[0].reason);
      }

      // 1: Leads
      if (results[1].status === 'fulfilled') {
        setLeads(Array.isArray(results[1].value) ? results[1].value : []);
      } else {
        newErrors.leads = results[1].reason?.message || 'Failed to load assigned leads';
      }

      // 2: Deals
      if (results[2].status === 'fulfilled') {
        setDeals(Array.isArray(results[2].value) ? results[2].value : []);
      } else {
        newErrors.deals = results[2].reason?.message || 'Failed to load deals';
      }

      // 3: Opportunities
      if (results[3].status === 'fulfilled') {
        setOpportunities(Array.isArray(results[3].value) ? results[3].value : []);
      } else {
        newErrors.opportunities = results[3].reason?.message || 'Failed to load opportunities';
      }

      // 4: Customers
      if (results[4].status === 'fulfilled') {
        setCustomers(Array.isArray(results[4].value) ? results[4].value : []);
      } else {
        newErrors.customers = results[4].reason?.message || 'Failed to load customers';
      }

      // 5: Tasks
      if (results[5].status === 'fulfilled') {
        const rawTasks = Array.isArray(results[5].value) ? results[5].value : (results[5].value?.tasks || []);
        setTasks(rawTasks);
      } else {
        newErrors.tasks = results[5].reason?.message || 'Failed to load tasks';
      }

      // 6: Tickets
      if (results[6].status === 'fulfilled') {
        setTickets(Array.isArray(results[6].value) ? results[6].value : []);
      } else {
        newErrors.tickets = results[6].reason?.message || 'Failed to load tickets';
      }

      // 7: Reports
      if (results[7].status === 'fulfilled') {
        setReports(results[7].value || null);
      } else {
        newErrors.reports = results[7].reason?.message || 'Failed to load reports';
      }

      // 8: Notifications
      if (results[8].status === 'fulfilled') {
        const rawNotifs = Array.isArray(results[8].value) ? results[8].value : (results[8].value?.notifications || []);
        setNotifications(rawNotifs);
      } else {
        newErrors.notifications = results[8].reason?.message || 'Failed to load notifications';
      }

      setSectionErrors(newErrors);
    } catch (err) {
      console.error('Failed to load Sales Executive data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Subscribe to real-time events
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event, data) => {
      console.log('[SSE Event]', event, data);
      if (event === 'lead:converted' || event === 'deal:updated' || event === 'task:updated' || event === 'activity:logged') {
        loadData();
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // 1-Click Lead Conversion Handler
  const handleConvertLead = async (leadId: string) => {
    try {
      setConvertingLeadId(leadId);
      const res: any = await executiveApi.convertLead(leadId);
      const companyName = res?.lead?.company || res?.data?.lead?.company || res?.customer?.company || res?.data?.customer?.company || 'Lead';
      setConversionSuccessMessage(`Successfully converted ${companyName} into active Customer & Opportunity!`);
      setTimeout(() => setConversionSuccessMessage(null), 6000);
      await loadData();
    } catch (err: any) {
      appToast.error(`Conversion error: ${err.message}`);
    } finally {
      setConvertingLeadId(null);
    }
  };

  // Customer 360 viewer
  const handleViewCustomer360 = async (customerId: string) => {
    try {
      setC360Loading(true);
      const c360: any = await executiveApi.getCustomer360(customerId);
      const unwrapped = c360?.data && (c360.data.customer || c360.data.deals) ? c360.data : c360;
      setSelectedCustomer360(unwrapped);
    } catch (err: any) {
      appToast.error(`Could not load Customer 360: ${err.message}`);
    } finally {
      setC360Loading(false);
    }
  };

  // Task Status Toggle
  const handleToggleTask = async (taskId: string, currentStatus: ExecTask['status']) => {
    try {
      const nextStatus = currentStatus === 'Completed' ? 'Today' : 'Completed';
      await executiveApi.updateTaskStatus(taskId, nextStatus);
      await loadData();
    } catch (err: any) {
      appToast.error(`Failed to update task: ${err.message}`);
    }
  };

  // AI Prompt Send
  const handleSendAIQuery = async (queryText?: string) => {
    const textToSend = queryText || aiQuery;
    if (!textToSend.trim()) return;

    const userMessage = { sender: 'user' as const, text: textToSend };
    setAiChat(prev => [...prev, userMessage]);
    setAiQuery('');
    setAiThinking(true);

    try {
      const resp = await executiveApi.queryAIAssistant(textToSend);
      setAiChat(prev => [
        ...prev,
        {
          sender: 'assistant',
          text: resp.answer,
          recs: resp.recommendations,
          conf: Math.round(resp.confidence * 100)
        }
      ]);
    } catch (err: any) {
      setAiChat(prev => [
        ...prev,
        {
          sender: 'assistant',
          text: 'Error contacting AI Sales Assistant. Please try again.',
          conf: 0
        }
      ]);
    } finally {
      setAiThinking(false);
    }
  };

  if (loading && !overview && Object.keys(sectionErrors).length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-brand-blue animate-spin" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Loading Sales Executive Operations for {currentUser?.name || 'Sales Executive'}...
        </p>
      </div>
    );
  }

  const handleExportExcel = () => {
    if (activeTab === 'leads') {
      const headers = ['Company', 'Contact Name', 'Title', 'Email', 'Source', 'Status', 'AI Score'];
      const rows = leads.map(l => [l.company, `${l.firstName} ${l.lastName}`, l.title, l.email, l.source, l.status, l.aiScore]);
      exportToExcel('SalesExec_Assigned_Leads.xlsx', headers, rows);
    } else if (activeTab === 'deals') {
      const headers = ['Deal Title', 'Customer', 'Value ($)', 'Stage', 'Status', 'Win Prob (%)', 'Expected Close'];
      const rows = deals.map(d => [d.title, d.customer, d.value, d.stage, d.status, d.winProbability, d.expectedClose]);
      exportToExcel('SalesExec_Active_Deals.xlsx', headers, rows);
    } else if (activeTab === 'customers') {
      const headers = ['Company Name', 'Contact Person', 'Email', 'Tier', 'ARR ($)', 'Open Deals', 'Status'];
      const rows = customers.map(c => [c.companyName, c.contactPerson, c.email, c.tier, c.arr, c.openDealsCount, c.status]);
      exportToExcel('SalesExec_Customer_Accounts.xlsx', headers, rows);
    } else if (activeTab === 'tasks') {
      const headers = ['Task Title', 'Type', 'Priority', 'Status', 'Due Date', 'Related Entity'];
      const rows = tasks.map(t => [t.title, t.type, t.priority, t.status, t.dueDate, t.relatedEntity || 'N/A']);
      exportToExcel('SalesExec_Tasks_Followups.xlsx', headers, rows);
    } else if (activeTab === 'tickets') {
      const headers = ['Ticket Number', 'Customer', 'Category', 'Priority', 'Status', 'Subject'];
      const rows = tickets.map(tk => [tk.ticketNumber, tk.customer, tk.category, tk.priority, tk.status, tk.subject]);
      exportToExcel('SalesExec_Support_Tickets.xlsx', headers, rows);
    } else {
      const headers = ['KPI Metric', 'Current Value', 'Pacing / Change', 'Subtitle'];
      const rows = [
        ['Assigned Opportunities', overview?.kpis.assignedOpportunities.value || opportunities.length, overview?.kpis.assignedOpportunities.change || '', overview?.kpis.assignedOpportunities.subtitle || ''],
        ['Active Pipeline Value', overview?.kpis.activePipelineValue.value || '', overview?.kpis.activePipelineValue.change || '', overview?.kpis.activePipelineValue.subtitle || ''],
        ['Leads in Qualification', overview?.kpis.leadsInQualification.value || assignedLeads.length, overview?.kpis.leadsInQualification.change || '', overview?.kpis.leadsInQualification.subtitle || ''],
        ['Sales Quota Target', overview?.kpis.salesQuotaTarget.percentage || '', overview?.kpis.salesQuotaTarget.closedAmount || '', overview?.kpis.salesQuotaTarget.subtitle || ''],
      ];
      exportToExcel('SalesExec_Overview_Report.xlsx', headers, rows);
    }
  };

  const handleExportPdf = () => {
    if (activeTab === 'leads') {
      const headers = ['Company', 'Contact', 'Title', 'Status', 'Score'];
      const rows = leads.map(l => [l.company, `${l.firstName} ${l.lastName}`, l.title, l.status, `${l.aiScore}/100`]);
      exportToPdf('Sales Executive Assigned Leads', 'Lead Qualification & Conversion Pipeline', headers, rows, 'SalesExec_Leads.pdf');
    } else if (activeTab === 'deals') {
      const headers = ['Deal Title', 'Customer', 'Value', 'Stage', 'Win Prob'];
      const rows = (deals || []).map(d => [d.title, d.customer, `$${Number(d.value || 0).toLocaleString()}`, d.stage, `${d.winProbability || 0}%`]);
      exportToPdf('Sales Executive Active Deals', 'Pipeline Opportunity Breakdown & Stage Velocity', headers, rows, 'SalesExec_Deals.pdf');
    } else {
      const headers = ['Metric', 'Value', 'Target / Status'];
      const rows = [
        ['Assigned Opportunities', `${overview?.kpis.assignedOpportunities.value || opportunities.length}`, 'Active in Qualification'],
        ['Active Pipeline Value', `${overview?.kpis.activePipelineValue.value || '$609k'}`, 'In Proposal & Negotiation'],
        ['Leads in Qualification', `${overview?.kpis.leadsInQualification.value || assignedLeads.length}`, 'Forwarded from BDE'],
        ['Month-to-Date Quota', `${overview?.kpis.salesQuotaTarget.percentage || '91.2%'}`, overview?.kpis.salesQuotaTarget.subtitle || '$110k Closed / $120k Target'],
      ];
      exportToPdf('Sales Executive Operational Summary', `Rep: ${currentUser?.name || 'Sales Executive'} - ${overview?.salesExecutive.team || currentUser?.teamName || 'Assigned Squad'}`, headers, rows, 'SalesExec_Summary.pdf');
    }
  };

  const assignedLeads = leads.filter(l => l.status !== 'CONVERTED');

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Top Banner (Responsive to Zoom & Screen Width) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-full opacity-10 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Sales Desk</Badge>
            <span className="text-xs text-slate-300">&bull; {overview?.salesExecutive?.team || currentUser?.teamName || 'Assigned Squad'}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-white">
            Today's Operational Priorities — {currentUser?.name || overview?.salesExecutive?.name || 'Sales Executive'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Review assigned leads, conduct customer discovery, advance opportunities to proposals and negotiations, and monitor deals nearing closure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 z-10 shrink-0">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Link to="/app/executive/pipeline">
            <Button variant="premium" size="sm" icon={<Briefcase className="w-4 h-4" />}>
              Open Pipeline Bill Board
            </Button>
          </Link>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadData}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Overview Error Alert */}
      {sectionErrors.overview && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Warning:</strong> Executive overview metrics could not be loaded ({sectionErrors.overview}).
            </span>
          </div>
          <Button
            variant="neutral"
            size="xs"
            onClick={() => reloadSection('overview')}
            icon={<RefreshCw className={`w-3 h-3 ${retryingSection === 'overview' ? 'animate-spin' : ''}`} />}
          >
            Retry Overview
          </Button>
        </div>
      )}

      {/* Conversion Banner Alert */}
      {conversionSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span className="font-semibold">{conversionSuccessMessage}</span>
          </div>
          <Button size="xs" variant="neutral" onClick={() => setActiveTab('customers')}>
            View in Customers &rarr;
          </Button>
        </div>
      )}

      {/* KPI Cards Row (Responsive Grid: 1 col mobile, 2 col laptop/zoom-in, 4 col desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
        <KPICard
          title="Assigned Opportunities"
          value={overview?.kpis?.assignedOpportunities?.value ?? opportunities.length}
          change={overview?.kpis?.assignedOpportunities?.change || "+2 This Week"}
          changeType="positive"
          icon={<Briefcase className="w-5 h-5 text-brand-blue" />}
          subtitle={overview?.kpis?.assignedOpportunities?.subtitle || "Enterprise accounts in qualification"}
        />

        <KPICard
          title="Active Pipeline Value"
          value={overview?.kpis?.activePipelineValue?.value || "$110.4k"}
          change={overview?.kpis?.activePipelineValue?.change || "85% Win Prob"}
          changeType="positive"
          icon={<DollarSign className="w-5 h-5 text-emerald-500" />}
          subtitle={overview?.kpis?.activePipelineValue?.subtitle || "Deals in proposal & negotiation"}
        />

        <KPICard
          title="Leads In Qualification"
          value={overview?.kpis?.leadsInQualification?.value ?? leads.length}
          change={overview?.kpis?.leadsInQualification?.change || "3 Need Follow-up"}
          changeType="neutral"
          icon={<Target className="w-5 h-5 text-purple-500" />}
          subtitle={overview?.kpis?.leadsInQualification?.subtitle || "Forwarded from BDE Nisha"}
        />

        <PremiumKPICard
          title="Month-to-Date Quota"
          value={overview?.kpis?.salesQuotaTarget?.percentage || "91.2%"}
          subtitle={overview?.kpis?.salesQuotaTarget?.subtitle || "$110k Closed / $120k Target"}
          icon={<TrendingUp className="w-5 h-5 text-brand-gold" />}
          badgeText="Sales Quota Target"
        />
      </div>

      {/* 9 Major Dashboard Sections Tab Bar (With Navigation Arrows & Auto-Scroll) */}
      <DashboardTabBar
        className="overflow-x-auto whitespace-nowrap"
        tabs={[
          { id: 'overview', label: '1. My Sales Overview', icon: Briefcase },
          { id: 'leads', label: `2. My Leads (${leads?.length || 0})`, icon: Target },
          { id: 'deals', label: `3. Deals & Pipeline (${deals?.length || 0})`, icon: DollarSign },
          { id: 'customers', label: `4. My Customers (${customers?.length || 0})`, icon: Users },
          { id: 'tasks', label: `5. Follow-ups & Tasks (${tasks?.length || 0})`, icon: CheckSquare },
          { id: 'tickets', label: `6. Support Tickets (${tickets?.length || 0})`, icon: LifeBuoy },
          { id: 'reports', label: '7. Reports & Pacing', icon: BarChart3 },
          { id: 'ai', label: '8. AI Sales Assistant', icon: Bot },
          { id: 'notifications', label: `9. Notifications (${(notifications || []).filter(n => !n.read).length})`, icon: Bell },
        ]}
        activeTab={activeTab}
        onChangeTab={(tabId) => setActiveTab(tabId as any)}
      />

      {/* Section Level Error Notice */}
      {sectionErrors[activeTab] && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Notice:</strong> Unable to load {activeTab} data ({sectionErrors[activeTab]}).
            </span>
          </div>
          <Button
            variant="neutral"
            size="xs"
            onClick={() => reloadSection(activeTab)}
            icon={<RefreshCw className={`w-3 h-3 ${retryingSection === activeTab ? 'animate-spin' : ''}`} />}
          >
            Retry {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
          </Button>
        </div>
      )}

      {/* TAB 1: MY SALES OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Executive Sales & Revenue Trajectory Chart */}
          <LiveTrajectoryChart
            data={analyticsData?.salesGrowth && analyticsData.salesGrowth.length > 0 ? analyticsData.salesGrowth : synchronizedGrowthData}
            period="30D"
            title="Sales & Revenue Growth Trajectory"
            subtitle="Authoritative live tracking of revenue, won deals, pipeline volume, and converted leads"
            isLoading={isAnalyticsLoading}
          />

          {/* Lead Funnel & 3D Pipeline Stage Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeadFunnelChart
              funnel={analyticsData?.leadFunnel && analyticsData.leadFunnel.some(f => f.count > 0) ? analyticsData.leadFunnel : synchronizedLeadFunnel}
              title="Lead Conversion & Funnel Velocity"
              subtitle="End-to-end conversion progression from initial inbound contact to Closed Won"
            />
            <ThreeDPieChart
              data={synchronizedStageDistribution.map((st) => ({
                label: st.stage,
                value: st.value,
                sublabel: `${st.count} deals`,
              }))}
              title="3D Pipeline Stage Composition"
              subtitle="Distribution of opportunity capital across operational sales stages"
              unit="$"
              centerLabel="Pipeline"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
            {/* Left Column: Leads & Deals */}
            <div className="xl:col-span-8 space-y-5 sm:space-y-6">
              {/* Qualified Leads & Account Conversion Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
                <div>
                  <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                    Today's Qualified Leads & Account Conversion
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Review leads forwarded by BDEs and convert qualified prospects to active Customer accounts
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('leads')}
                  className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
                >
                  All Leads ({leads.length})
                </button>
              </div>

              <div className="space-y-3">
                {leads.slice(0, 4).map(lead => (
                  <div
                    key={lead.id}
                    className="p-4 rounded-xl border border-slate-100 dark:border-border-dark/80 bg-slate-50/50 dark:bg-surface-dark-subtle/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:border-brand-blue/30 transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {lead.firstName} {lead.lastName}
                        </span>
                        <button
                          onClick={() => setSelectedLeadForScore({
                            id: lead.id,
                            name: `${lead.firstName} ${lead.lastName}`,
                            company: lead.company,
                            score: lead.aiScore,
                            factors: [
                              { factor: 'Job Title & Authority', weight: 'High', impact: '+28 pts', rationale: `${lead.title} holds budget authority` },
                              { factor: 'Company Size & Velocity', weight: 'High', impact: '+25 pts', rationale: 'Series B high-growth FinTech' },
                              { factor: 'Compliance & Integration Match', weight: 'Medium', impact: '+22 pts', rationale: 'Required SOC2 and WhatsApp integrations confirmed' },
                              { factor: 'Inbound Response Speed', weight: 'Medium', impact: '+17 pts', rationale: 'Forwarded directly from BDE' }
                            ]
                          })}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-[10px] font-bold"
                          title="View AI Lead Score Breakdown"
                        >
                          <Sparkles className="w-3 h-3" />
                          AI Score: {lead.aiScore}
                        </button>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                        {lead.title} at <strong className="text-slate-700 dark:text-slate-300">{lead.company}</strong> &bull; Source: {lead.source}
                      </div>
                      {lead.notes && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 italic">
                          "{lead.notes}"
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        onClick={() => setSelectedLeadForScore({
                          id: lead.id,
                          name: `${lead.firstName} ${lead.lastName}`,
                          company: lead.company,
                          score: lead.aiScore,
                          factors: [
                            { factor: 'Job Title & Authority', weight: 'High', impact: '+28 pts', rationale: `${lead.title} holds budget authority` },
                            { factor: 'Company Size & Velocity', weight: 'High', impact: '+25 pts', rationale: 'Series B high-growth FinTech' },
                            { factor: 'Compliance & Integration Match', weight: 'Medium', impact: '+22 pts', rationale: 'Required SOC2 and WhatsApp integrations confirmed' },
                            { factor: 'Inbound Response Speed', weight: 'Medium', impact: '+17 pts', rationale: 'Forwarded directly from BDE' }
                          ]
                        })}
                        className="p-2 rounded-xl border border-slate-200 dark:border-border-dark hover:bg-slate-100 dark:hover:bg-surface-dark-elevated text-slate-600 dark:text-slate-300"
                        title="Inspect Scoring Rationale"
                      >
                        <Target className="w-4 h-4" />
                      </button>

                      {lead.status !== 'CONVERTED' ? (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={convertingLeadId === lead.id}
                          onClick={() => handleConvertLead(lead.id)}
                          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        >
                          Convert to Customer & Opp
                        </Button>
                      ) : (
                        <Badge variant="success" size="sm">
                          Converted
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Deals In Negotiation Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
                <div>
                  <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                    Active Deals Nearing Closure
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Track proposal status, win probability, and customer negotiation requests
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('deals')}
                  className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
                >
                  Pipeline View ({deals.length})
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-3">Deal / Account</th>
                      <th className="pb-3">Value</th>
                      <th className="pb-3">Stage</th>
                      <th className="pb-3">Win Prob</th>
                      <th className="pb-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                    {deals.map(deal => (
                      <tr key={deal.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                        <td className="py-3.5">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {deal.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {deal.customer} &bull; Close: {deal.expectedClose}
                          </div>
                        </td>

                        <td className="py-3.5 font-bold font-heading text-slate-900 dark:text-white">
                          ${Number(deal.value || 0).toLocaleString()}
                        </td>

                        <td className="py-3.5">
                          <Badge variant={deal.stage === 'Closed Won' ? 'success' : 'info'} size="sm">
                            {deal.stage}
                          </Badge>
                        </td>

                        <td className="py-3.5">
                          <Badge variant={deal.winProbability >= 80 ? 'success' : 'warning'} size="sm">
                            {deal.winProbability}%
                          </Badge>
                        </td>

                        <td className="py-3.5 text-right">
                          <Link
                            to="/app/executive/quotations"
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-surface-dark-subtle hover:bg-brand-blue hover:text-white text-[11px] font-semibold transition-all inline-block"
                          >
                            View Quote & Proposal
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: AI Deal-Risk Recommendations & Today's Schedule */}
          <div className="xl:col-span-4 space-y-5">
            {/* AI Deal Risk Alert Card */}
            <AIInsightCard
              title={overview?.aiInsight?.title || "Deal Risk Alert: Vance Refrigeration"}
              confidenceScore={89}
              recommendation={overview?.aiInsight?.explanation || "Stagnant stage duration (18 days) without response. Negative sentiment detected regarding migration timeline."}
              supportingData={overview?.aiInsight?.signal || "SIGNAL: Deal: $24,000 | Missing VP Eng Stakeholder"}
              actionLabel="Engage VP Engineering"
              onAction={() => {
                setActiveTab('ai');
                handleSendAIQuery('Analyze risk and next steps for Vance Refrigeration deal');
              }}
            />

            {/* Today's Scheduled Activities Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Today's Scheduled Activities
                </h4>
                <Link to="/app/executive/calendar" className="text-[11px] text-brand-blue dark:text-cyan-400 hover:underline">
                  Full Calendar
                </Link>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white">09:30 AM — FinTech Velocity SLA Review</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Elena Rostova (CTO) & Solution Architect</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-start gap-2.5">
                  <PhoneCall className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white">10:15 AM — FinTech Scale Corp Touchpoint</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Jordan Hayes — Review SOC2 & WhatsApp scope</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-start gap-2.5">
                  <Briefcase className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white">03:00 PM — Apex Cloud Systems Demo</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">David Chen — RAG latency benchmarks presentation</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions Shortcuts */}
            <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-2.5 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Executive Action Center
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <Link to="/app/executive/quotations">
                  <Button variant="neutral" size="sm" className="w-full justify-start text-[11px]">
                    Create Quote
                  </Button>
                </Link>
                <Link to="/app/executive/activities">
                  <Button variant="neutral" size="sm" className="w-full justify-start text-[11px]">
                    Log Activity
                  </Button>
                </Link>
                <Link to="/app/executive/contacts">
                  <Button variant="neutral" size="sm" className="w-full justify-start text-[11px]">
                    Contacts
                  </Button>
                </Link>
                <Link to="/app/executive/performance">
                  <Button variant="neutral" size="sm" className="w-full justify-start text-[11px]">
                    My Pacing
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* TAB 2: MY LEADS */}
      {activeTab === 'leads' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Assigned Prospect Leads & Qualification
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inbound and BDE-qualified prospects assigned specifically to {currentUser?.name || 'your pipeline'}
              </p>
            </div>
            <Link to="/app/executive/leads">
              <Button variant="primary" size="sm">
                Open Full Leads Module &rarr;
              </Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                  <th className="pb-3">Lead / Company</th>
                  <th className="pb-3">Title</th>
                  <th className="pb-3">AI Score</th>
                  <th className="pb-3">Source</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {leads.map(lead => (
                  <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                    <td className="py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{lead.firstName} {lead.lastName}</div>
                      <div className="text-[11px] text-slate-500">{lead.company} &bull; {lead.email}</div>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{lead.title}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-bold text-[10px]">
                        AI: {lead.aiScore}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500">{lead.source}</td>
                    <td className="py-3">
                      <Badge variant={lead.status === 'CONVERTED' ? 'success' : lead.status === 'QUALIFIED' ? 'gold' : 'info'} size="sm">
                        {lead.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      {lead.status !== 'CONVERTED' ? (
                        <Button
                          size="xs"
                          variant="primary"
                          loading={convertingLeadId === lead.id}
                          onClick={() => handleConvertLead(lead.id)}
                        >
                          Convert
                        </Button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-semibold">Active Customer</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DEALS & PIPELINE */}
      {activeTab === 'deals' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Opportunities & Active Deals Pipeline
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage deal progressions, probabilities, and closing deadlines
              </p>
            </div>
            <Link to="/app/executive/pipeline">
              <Button variant="primary" size="sm">
                Open Pipeline Board &rarr;
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deals.map(deal => (
              <div key={deal.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/40 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={deal.stage === 'Negotiation' ? 'gold' : 'info'} size="sm">
                    {deal.stage}
                  </Badge>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {deal.winProbability}% Win Prob
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{deal.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{deal.customer}</p>
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-border-dark">
                  <span className="font-bold font-heading text-sm text-slate-900 dark:text-white">${Number(deal.value || 0).toLocaleString()}</span>
                  <span className="text-slate-500">Target: {deal.expectedClose}</span>
                </div>
                {deal.products && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {deal.products.map((p, i) => (
                      <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-border-dark text-slate-600 dark:text-slate-300">
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MY CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Assigned Accounts & Customer 360° Profiles
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Accounts under your direct management, ARR contribution, and health metrics
              </p>
            </div>
            <Link to="/app/executive/customers">
              <Button variant="primary" size="sm">
                Customer Management &rarr;
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {customers.map(cust => (
              <div key={cust.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/40 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={cust.status === 'Active' ? 'success' : 'warning'} size="sm">
                    {cust.status}
                  </Badge>
                  <span className="text-[11px] text-slate-500">{cust.tier}</span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">{cust.companyName}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{cust.contactPerson}</p>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  ARR: <strong className="text-emerald-600 dark:text-emerald-400">${cust.arr.toLocaleString()}</strong>
                </div>
                <Button
                  variant="neutral"
                  size="xs"
                  className="w-full"
                  onClick={() => handleViewCustomer360(cust.id)}
                >
                  View 360° Profile
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TASKS & FOLLOW-UPS */}
      {activeTab === 'tasks' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Daily Follow-up Tasks & Reminders
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calls, demos, reviews, and contract check-ins scheduled for today
              </p>
            </div>
            <Link to="/app/executive/tasks">
              <Button variant="primary" size="sm">
                Full Task Center &rarr;
              </Button>
            </Link>
          </div>

          <div className="space-y-2.5">
            {tasks.map(task => (
              <div
                key={task.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark flex items-start justify-between gap-3 text-xs hover:border-brand-blue/30 transition-all"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={task.status === 'Completed'}
                    onChange={() => handleToggleTask(task.id, task.status)}
                    className="mt-1 rounded text-brand-blue cursor-pointer"
                  />
                  <div>
                    <h4 className={`font-bold ${task.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                      {task.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{task.description}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                      <span>Related: {task.relatedEntity}</span>
                      <span>&bull;</span>
                      <span>Due: {task.dueDate} {task.dueTime || ''}</span>
                    </div>
                  </div>
                </div>

                <Badge variant={task.priority === 'Critical' ? 'danger' : task.priority === 'High' ? 'warning' : 'neutral'} size="sm">
                  {task.priority}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: SUPPORT TICKETS */}
      {activeTab === 'tickets' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Account Support Tickets & Escalations
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Technical integrations and billing issues logged for {currentUser?.name ? `${currentUser.name}'s` : 'your'} customer accounts
              </p>
            </div>
            <Link to="/app/executive/tickets">
              <Button variant="primary" size="sm">
                Support Desk &rarr;
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {tickets.map(tkt => (
              <div key={tkt.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-400 text-[11px]">{tkt.ticketNumber}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{tkt.subject}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {tkt.customer} &bull; Category: {tkt.category} &bull; SLA: {tkt.slaDeadline}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      tkt.priority === 'Critical'
                        ? 'danger'
                        : tkt.priority === 'High'
                        ? 'warning'
                        : tkt.priority === 'Medium'
                        ? 'info'
                        : 'neutral'
                    }
                    size="sm"
                  >
                    {tkt.priority}
                  </Badge>
                  <Badge variant={tkt.status === 'Open' ? 'info' : 'success'} size="sm">
                    {tkt.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: REPORTS & PACING */}
      {activeTab === 'reports' && reports && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Sales Reports & Individual Pacing
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Month-to-date attainment, pipeline stage distribution, and conversion metrics
              </p>
            </div>
            <Link to="/app/executive/reports">
              <Button variant="primary" size="sm">
                Detailed Analytics &rarr;
              </Button>
            </Link>
          </div>

          {/* Quota Progress Bar */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Attainment</span>
                <div className="text-2xl font-black font-heading text-slate-900 dark:text-white">
                  {reports.summary.achievementPct}%
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  ${Number(reports.summary.achieved || 0).toLocaleString()} Closed
                </div>
                <div className="text-slate-400">
                  Target: ${Number(reports.summary.target || 0).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="w-full bg-slate-200 dark:bg-border-dark h-3 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-brand-blue to-emerald-500 h-full rounded-full transition-all duration-1000"
                style={{ width: `${Math.min(Number(reports.summary.achievementPct || 0), 100)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Remaining to Goal: ${Number(reports.summary.remainingTarget || 0).toLocaleString()}</span>
              <span className="text-emerald-600 font-semibold">Status: ON_TRACK</span>
            </div>
          </div>

          {/* Real-time Sales Trajectory & Pipeline Breakdown */}
          <LiveTrajectoryChart
            data={analyticsData?.salesGrowth && analyticsData.salesGrowth.length > 0 ? analyticsData.salesGrowth : synchronizedGrowthData}
            period="30D"
            title="Revenue & Pipeline Trajectory"
            subtitle="Closed deals, win pace, and quota attainment progress"
            isLoading={isAnalyticsLoading}
          />

          <ThreeDPieChart
            data={synchronizedStageDistribution.map((st) => ({
              label: st.stage,
              value: st.value,
              sublabel: `${st.count} deals`,
            }))}
            title="3D Opportunity Capital Distribution"
            subtitle="Pipeline composition by current stage"
            unit="$"
            centerLabel="My Pipeline"
          />
        </div>
      )}

      {/* TAB 8: AI SALES ASSISTANT */}
      {activeTab === 'ai' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-border-dark">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-cyan-400 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                  AI Sales Assistant ({currentUser?.name || 'Sales Executive'} Context)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Strictly ACL-scoped to your assigned leads, deals, quota pacing, and calendar
                </p>
              </div>
            </div>
            <Badge variant="ai" size="sm">
              98% Scoped Model
            </Badge>
          </div>

          {/* Conversation stream */}
          <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
            {aiChat.map((msg, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl text-xs space-y-2.5 ${
                  msg.sender === 'user'
                    ? 'bg-brand-blue text-white ml-8 sm:ml-24'
                    : 'bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark mr-8 sm:mr-24 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-[11px] opacity-75">
                  <span>{msg.sender === 'user' ? (currentUser?.name || 'You') : 'AI Sales Intelligence'}</span>
                  {msg.conf && <span>Confidence: {msg.conf}%</span>}
                </div>
                <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
                {msg.recs && msg.recs.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/50 dark:border-border-dark/50 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recommended Next Steps:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.recs.map((rec, rIdx) => (
                        <button
                          key={rIdx}
                          onClick={() => handleSendAIQuery(rec)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-[11px] font-medium hover:border-brand-blue transition-all"
                        >
                          &rarr; {rec}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {aiThinking && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-xs text-slate-500 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-brand-blue" />
                <span>AI analyzing {currentUser?.name ? `${currentUser.name}'s` : 'your'} deals and account signals...</span>
              </div>
            )}
          </div>

          {/* Prompt input */}
          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={aiQuery}
              onChange={e => setAiQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendAIQuery()}
              placeholder="Ask about Vance Refrigeration risk, Jordan Hayes next steps, quota pacing..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            />
            <Button
              variant="primary"
              size="sm"
              loading={aiThinking}
              onClick={() => handleSendAIQuery()}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              Ask AI
            </Button>
          </div>
        </div>
      )}

      {/* TAB 9: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Sales Alerts & Operational Notifications
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time lead assignments, stagnant deal warnings, and customer SLA milestones
              </p>
            </div>
            <Link to="/app/executive/notifications">
              <Button variant="primary" size="sm">
                Notifications Hub &rarr;
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {notifications.map(n => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-xs transition-all ${
                  n.read
                    ? 'border-slate-100 dark:border-border-dark bg-white dark:bg-surface-dark opacity-70'
                    : 'border-brand-blue/30 bg-blue-50/20 dark:bg-blue-900/10'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{n.title}</span>
                    <Badge variant={n.severity === 'urgent' ? 'danger' : n.severity === 'warning' ? 'warning' : 'info'} size="sm">
                      {n.severity}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">{n.description}</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">{n.timestamp}</span>
                </div>
                {!n.read && (
                  <Button
                    size="xs"
                    variant="neutral"
                    onClick={async () => {
                      await executiveApi.markNotificationRead(n.id);
                      await loadData();
                    }}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer 360 Drawer Modal */}
      {selectedCustomer360 && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-2xl w-full p-6 space-y-5 border border-slate-200 dark:border-border-dark shadow-2xl max-h-[90vh] overflow-y-auto text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  {selectedCustomer360.customer?.companyName || (selectedCustomer360.customer as any)?.name || 'Customer'} &bull; 360° Profile
                </h3>
                <p className="text-xs text-slate-500">{selectedCustomer360.customer?.contactPerson || '—'} &bull; {selectedCustomer360.customer?.email || '—'}</p>
              </div>
              <button
                onClick={() => setSelectedCustomer360(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
                <div className="text-[10px] uppercase text-slate-400 font-bold">ARR Value</div>
                <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  ${Number(selectedCustomer360.customer?.arr ?? (selectedCustomer360.customer as any)?.annualRevenue ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Active Deals</div>
                <div className="text-base font-bold text-brand-blue">
                  {(selectedCustomer360.deals || []).length} Deals
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Account Tier</div>
                <div className="text-base font-bold text-purple-600">
                  {selectedCustomer360.customer?.tier || 'Standard'}
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Active Commercial Deals</h4>
              <div className="space-y-2">
                {(selectedCustomer360.deals || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No active commercial deals for this account.</p>
                ) : (
                  (selectedCustomer360.deals || []).map(d => (
                    <div key={d.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle flex justify-between">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-white">{d.title}</div>
                        <div className="text-[11px] text-slate-500">Stage: {d.stage} &bull; Close: {d.expectedClose}</div>
                      </div>
                      <div className="font-bold font-heading text-slate-900 dark:text-white">${Number(d.value || 0).toLocaleString()}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-border-dark flex justify-end">
              <Button size="sm" variant="neutral" onClick={() => setSelectedCustomer360(null)}>
                Close Profile
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* AI Lead Scoring Modal */}
      <LeadScoreModal
        lead={selectedLeadForScore}
        isOpen={!!selectedLeadForScore}
        onClose={() => setSelectedLeadForScore(null)}
      />
    </div>
  );
};
export default SalesExecutiveDashboard;
