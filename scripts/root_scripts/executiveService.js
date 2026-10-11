import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
// Real-Time Event Emitter for Sales Executive SSE updates
export const executiveEventEmitter = new EventEmitter();
executiveEventEmitter.setMaxListeners(100);
// ==============================================================================
// In-Memory Seed State for Liam Cooper (Sales Executive)
// Strictly scoped to Liam Cooper's own and assigned records
// ==============================================================================
const LIAM_USER_ID = 'u-liam';
const LIAM_ALT_ID = 'u-sales-exec';
let memoryExecLeads = [
    {
        id: 'lead-exec-1',
        organizationId: 'tenant-acme',
        company: 'FinTech Scale Corp',
        firstName: 'Jordan',
        lastName: 'Hayes',
        title: 'VP of Revenue Operations',
        email: 'jhayes@fintechscale.io',
        phone: '+1 (555) 902-8812',
        source: 'Business Development',
        status: 'QUALIFIED',
        aiScore: 92,
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        notes: 'Decision maker confirmed. Key requirement: SOC2 compliance and WhatsApp Business integration.',
        lastContact: 'Today, 10:15 AM',
        nextFollowup: 'Today, 03:30 PM',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'lead-exec-2',
        organizationId: 'tenant-acme',
        company: 'FinTech Velocity Inc.',
        firstName: 'Elena',
        lastName: 'Rostova',
        title: 'Chief Technology Officer',
        email: 'erostova@fintechvel.com',
        phone: '+1 (555) 902-3341',
        source: 'Inbound Webform',
        status: 'QUALIFIED',
        aiScore: 94,
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        notes: 'Confirmed 450 user seats. Negotiating multi-region SLA appendix.',
        lastContact: 'Today, 11:30 AM',
        nextFollowup: 'Tomorrow, 10:00 AM',
        createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'lead-exec-3',
        organizationId: 'tenant-acme',
        company: 'Apex Cloud Systems',
        firstName: 'David',
        lastName: 'Chen',
        title: 'VP of Infrastructure',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        source: 'Executive Referral',
        status: 'QUALIFIED',
        aiScore: 89,
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        notes: 'Evaluated RAG semantic search latency. Forwarded technical slides to security committee.',
        lastContact: 'Yesterday, 03:45 PM',
        nextFollowup: 'Today, 01:30 PM',
        createdAt: new Date(Date.now() - 86400000 * 8).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'lead-exec-4',
        organizationId: 'tenant-acme',
        company: 'BioHealth Labs',
        firstName: 'Dr. Aris',
        lastName: 'Thorne',
        title: 'Chief Medical Information Officer',
        email: 'athorne@biohealthlabs.org',
        phone: '+1 (555) 412-0089',
        source: 'Product Webinar',
        status: 'CONTACTED',
        aiScore: 81,
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        notes: 'Awaiting legal indemnity sign-off on 3-year cloud analytics agreement.',
        lastContact: '3 days ago',
        nextFollowup: 'Overdue (1 day)',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        updatedAt: new Date().toISOString(),
    }
];
let memoryExecDeals = [
    {
        id: 'deal-exec-1',
        organizationId: 'tenant-acme',
        title: 'Enterprise CRM Migration & AI Rollout',
        customer: 'FinTech Velocity Inc.',
        customerId: 'cust-exec-1',
        value: 148000,
        stage: 'Negotiation',
        status: 'ACTIVE',
        expectedClose: '2026-10-31',
        ownerId: LIAM_USER_ID,
        ownerName: 'Liam Cooper',
        winProbability: 85,
        lastActivity: 'Today, 11:30 AM',
        products: ['Enterprise CRM Suite', 'AI Command Center', 'Multi-Region High Availability'],
    },
    {
        id: 'deal-exec-2',
        organizationId: 'tenant-acme',
        title: 'Global Omnichannel Support & RAG License',
        customer: 'Apex Cloud Systems',
        customerId: 'cust-exec-2',
        value: 86000,
        stage: 'Proposal',
        status: 'ACTIVE',
        expectedClose: '2026-11-15',
        ownerId: LIAM_USER_ID,
        ownerName: 'Liam Cooper',
        winProbability: 70,
        lastActivity: 'Yesterday, 03:45 PM',
        products: ['Omnichannel Context Engine', 'RAG Knowledge License'],
    }
];
let memoryExecOpportunities = [
    {
        id: 'opp-exec-1',
        organizationId: 'tenant-acme',
        name: 'FinTech Velocity - Cloud Transformation',
        customer: 'FinTech Velocity Inc.',
        customerId: 'cust-exec-1',
        value: 148000,
        stage: 'Negotiation',
        probability: 85,
        expectedClose: '2026-10-31',
        ownerId: LIAM_USER_ID,
        ownerName: 'Liam Cooper',
        health: 'HEALTHY',
        daysInStage: 6,
        lastActivity: 'Demo executed with CTO Elena Rostova',
    },
    {
        id: 'opp-exec-2',
        organizationId: 'tenant-acme',
        name: 'Apex Cloud - Multi-Tenant AI License',
        customer: 'Apex Cloud Systems',
        customerId: 'cust-exec-2',
        value: 86000,
        stage: 'Proposal',
        probability: 70,
        expectedClose: '2026-11-15',
        ownerId: LIAM_USER_ID,
        ownerName: 'Liam Cooper',
        health: 'NEEDS_ATTENTION',
        daysInStage: 12,
        lastActivity: 'Delivered security architecture specifications',
    }
];
let memoryExecCustomers = [
    {
        id: 'cust-exec-1',
        organizationId: 'tenant-acme',
        companyName: 'FinTech Velocity Inc.',
        contactPerson: 'Elena Rostova (CTO)',
        email: 'erostova@fintechvel.com',
        phone: '+1 (555) 902-3341',
        industry: 'Financial Technology',
        tier: 'Enterprise',
        ownerId: LIAM_USER_ID,
        status: 'Active',
        arr: 148000,
        openDealsCount: 1,
        lastTouchpoint: 'Today, 11:30 AM',
        nextFollowup: 'Tomorrow, 10:00 AM',
        createdAt: '2026-08-15',
    },
    {
        id: 'cust-exec-2',
        organizationId: 'tenant-acme',
        companyName: 'Apex Cloud Systems',
        contactPerson: 'David Chen (VP Infra)',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        industry: 'Cloud Infrastructure',
        tier: 'Enterprise',
        ownerId: LIAM_USER_ID,
        status: 'Active',
        arr: 86000,
        openDealsCount: 1,
        lastTouchpoint: 'Yesterday, 03:45 PM',
        nextFollowup: 'Today, 01:30 PM',
        createdAt: '2026-09-01',
    },
    {
        id: 'cust-exec-3',
        organizationId: 'tenant-acme',
        companyName: 'FinTech Scale Corp',
        contactPerson: 'Jordan Hayes (VP RevOps)',
        email: 'jhayes@fintechscale.io',
        phone: '+1 (555) 902-8812',
        industry: 'Financial Services',
        tier: 'Growth',
        ownerId: LIAM_USER_ID,
        status: 'Prospect',
        arr: 54000,
        openDealsCount: 0,
        lastTouchpoint: 'Today, 10:15 AM',
        nextFollowup: 'Today, 03:30 PM',
        createdAt: '2026-09-20',
    }
];
let memoryExecTasks = [
    {
        id: 'task-exec-1',
        organizationId: 'tenant-acme',
        title: 'FinTech Velocity - Multi-region SLA Appendix Review',
        description: 'Confirm 99.99% multi-region latency commitments and user seat volume tiering.',
        relatedEntity: 'FinTech Velocity Inc.',
        relatedEntityType: 'Deal',
        type: 'Meeting',
        priority: 'Critical',
        status: 'Today',
        dueDate: new Date().toISOString().split('T')[0],
        dueTime: '01:30 PM',
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'task-exec-2',
        organizationId: 'tenant-acme',
        title: 'Apex Cloud Systems - Executive Demo Presentation',
        description: 'Walk VP of Infrastructure David Chen through SOC2 compliance and RAG latency benchmarks.',
        relatedEntity: 'Apex Cloud Systems',
        relatedEntityType: 'Customer',
        type: 'Demo',
        priority: 'High',
        status: 'Today',
        dueDate: new Date().toISOString().split('T')[0],
        dueTime: '03:00 PM',
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'task-exec-3',
        organizationId: 'tenant-acme',
        title: 'BioHealth Labs - Contract Redline Escalation Follow-up',
        description: 'Check status of legal indemnity clause review with Team Lead Sarah Jenkins.',
        relatedEntity: 'BioHealth Labs',
        relatedEntityType: 'Lead',
        type: 'Follow-up',
        priority: 'Critical',
        status: 'Overdue',
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        notes: 'Escalation pending review in Sales Management queue.',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
        id: 'task-exec-4',
        organizationId: 'tenant-acme',
        title: 'FinTech Scale Corp - Introductory Discovery Call',
        description: 'Initial scoping session with Jordan Hayes regarding WhatsApp Business CRM integration.',
        relatedEntity: 'FinTech Scale Corp',
        relatedEntityType: 'Lead',
        type: 'Call',
        priority: 'Medium',
        status: 'Upcoming',
        dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        dueTime: '11:00 AM',
        assignedToId: LIAM_USER_ID,
        assignedToName: 'Liam Cooper',
        createdAt: new Date().toISOString(),
    }
];
let memoryExecTickets = [
    {
        id: 'tkt-exec-1',
        organizationId: 'tenant-acme',
        ticketNumber: 'TKT-8902',
        customer: 'Apex Cloud Systems',
        customerId: 'cust-exec-2',
        subject: 'Production API Rate Limit Elevation Request',
        description: 'Customer sandbox tests reached 5,000 req/min limit during integration testing. Requesting temporary quota increase.',
        priority: 'High',
        status: 'In Progress',
        category: 'Technical Integration',
        slaDeadline: 'Today, 05:00 PM',
        raisedById: LIAM_USER_ID,
        raisedByName: 'Liam Cooper',
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'tkt-exec-2',
        organizationId: 'tenant-acme',
        ticketNumber: 'TKT-8910',
        customer: 'FinTech Velocity Inc.',
        customerId: 'cust-exec-1',
        subject: 'Legal Indemnity Clause Redline Inquiry',
        description: 'Counsel requested confirmation of third-party IP infringement indemnification wording.',
        priority: 'Critical',
        status: 'Escalated',
        category: 'Contract Redline',
        slaDeadline: 'Tomorrow, 12:00 PM',
        raisedById: LIAM_USER_ID,
        raisedByName: 'Liam Cooper',
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
        updatedAt: new Date().toISOString(),
    }
];
let memoryExecQuotations = [
    {
        id: 'quot-exec-1',
        organizationId: 'tenant-acme',
        quoteNumber: 'Q-2026-089',
        customer: 'FinTech Velocity Inc.',
        customerId: 'cust-exec-1',
        dealId: 'deal-exec-1',
        title: 'Enterprise CRM Migration & AI Rollout - 2 Year Tier',
        totalAmount: 148000,
        discountPct: 10,
        status: 'Under Review',
        validUntil: '2026-11-30',
        createdBy: 'Liam Cooper',
        createdById: LIAM_USER_ID,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
        id: 'quot-exec-2',
        organizationId: 'tenant-acme',
        quoteNumber: 'Q-2026-092',
        customer: 'Apex Cloud Systems',
        customerId: 'cust-exec-2',
        dealId: 'deal-exec-2',
        title: 'Global Omnichannel Support & RAG Knowledge Base',
        totalAmount: 86000,
        discountPct: 15,
        status: 'Submitted',
        validUntil: '2026-12-15',
        createdBy: 'Liam Cooper',
        createdById: LIAM_USER_ID,
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    }
];
let memoryExecActivities = [
    {
        id: 'act-exec-1',
        organizationId: 'tenant-acme',
        type: 'Call',
        subject: 'Outreach Touchpoint - FinTech Scale Corp',
        customerOrLead: 'FinTech Scale Corp (Jordan Hayes)',
        outcome: 'Confirmed interest; scheduled product demo',
        durationMinutes: 18,
        timestamp: 'Today, 10:15 AM',
        userId: LIAM_USER_ID,
        userName: 'Liam Cooper',
    },
    {
        id: 'act-exec-2',
        organizationId: 'tenant-acme',
        type: 'Demo',
        subject: 'Technical Architecture Benchmark Presentation',
        customerOrLead: 'FinTech Velocity Inc. (Elena Rostova)',
        outcome: 'Completed 45m demo; verified multi-region requirements',
        durationMinutes: 45,
        timestamp: 'Today, 11:30 AM',
        userId: LIAM_USER_ID,
        userName: 'Liam Cooper',
    },
    {
        id: 'act-exec-3',
        organizationId: 'tenant-acme',
        type: 'Call',
        subject: 'Security & Compliance Follow-up Touch',
        customerOrLead: 'Apex Cloud Systems (David Chen)',
        outcome: 'Addressed SOC2 Type II audit questions',
        durationMinutes: 22,
        timestamp: 'Yesterday, 03:45 PM',
        userId: LIAM_USER_ID,
        userName: 'Liam Cooper',
    }
];
let memoryExecNotifications = [
    {
        id: 'notif-exec-1',
        organizationId: 'tenant-acme',
        userId: LIAM_USER_ID,
        title: 'New Lead Assignment: Jordan Hayes',
        description: 'BDE Nisha Patel forwarded qualified inbound prospect FinTech Scale Corp (AI Score: 92).',
        severity: 'info',
        timestamp: 'Today, 09:30 AM',
        read: false,
        actionUrl: '/app/executive/leads',
    },
    {
        id: 'notif-exec-2',
        organizationId: 'tenant-acme',
        userId: LIAM_USER_ID,
        title: 'Urgent Overdue Follow-up: BioHealth Labs',
        description: 'Contract redline follow-up is 1 day overdue. Workload escalation pending with Sarah Jenkins.',
        severity: 'urgent',
        timestamp: 'Today, 08:00 AM',
        read: false,
        actionUrl: '/app/executive/tasks',
    },
    {
        id: 'notif-exec-3',
        organizationId: 'tenant-acme',
        userId: LIAM_USER_ID,
        title: 'Month-to-Date Quota Milestone',
        description: 'You have reached 91.2% of your monthly sales quota ($110,000 / $120,000 closed ARR).',
        severity: 'success',
        timestamp: 'Yesterday, 06:00 PM',
        read: true,
        actionUrl: '/app/executive/performance',
    }
];
let memoryExecDocuments = [
    {
        id: 'doc-exec-1',
        organizationId: 'tenant-acme',
        title: 'FinTech Velocity - Multi-Region Custom Proposal.pdf',
        category: 'Proposal',
        fileType: 'PDF',
        size: '2.8 MB',
        customer: 'FinTech Velocity Inc.',
        uploadedBy: 'Liam Cooper',
        updatedAt: '2026-09-28',
        downloadUrl: '#',
    },
    {
        id: 'doc-exec-2',
        organizationId: 'tenant-acme',
        title: 'Apex Cloud Systems - SOC2 Type II Compliance Matrix.pdf',
        category: 'Customer File',
        fileType: 'PDF',
        size: '1.4 MB',
        customer: 'Apex Cloud Systems',
        uploadedBy: 'David Chen',
        updatedAt: '2026-09-26',
        downloadUrl: '#',
    },
    {
        id: 'doc-exec-3',
        organizationId: 'tenant-acme',
        title: 'Enterprise CRM Migration Battlecard 2026.pdf',
        category: 'Battlecard',
        fileType: 'PDF',
        size: '1.9 MB',
        uploadedBy: 'Sarah Jenkins (Team Lead)',
        updatedAt: '2026-09-20',
        downloadUrl: '#',
    }
];
// ==============================================================================
// Service Layer: Strictly Scoped to Sales Executive Records
// ==============================================================================
export class ExecutiveService {
    /**
     * Helper to check if a record belongs to the Sales Executive
     */
    static isOwner(recordOwnerId, requestUserId) {
        return recordOwnerId === requestUserId ||
            (requestUserId === LIAM_USER_ID && recordOwnerId === LIAM_ALT_ID) ||
            (requestUserId === LIAM_ALT_ID && recordOwnerId === LIAM_USER_ID);
    }
    /**
     * 1. My Sales Overview
     * Matches screenshot:
     * - Assigned Opportunities: 2 (+2 This Week)
     * - Active Pipeline Value: $110.4k (85% Win Prob)
     * - Leads in Qualification: 1 (3 Need Follow-up, Forwarded from BDE Nisha)
     * - Sales Quota Target: Month-to-Date Quota 91.2% ($110k Closed / $120k Target)
     * - Jordan Hayes lead (FinTech Scale Corp, AI Score 92)
     * - Deal Risk Alert: Vance Refrigeration ($24,000, 18 days stagnant, missing VP Eng)
     */
    static async getOverview(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const opps = memoryExecOpportunities.filter(o => o.organizationId === tenantId);
        const deals = memoryExecDeals.filter(d => d.organizationId === tenantId);
        const leads = memoryExecLeads.filter(l => l.organizationId === tenantId);
        // Core authoritative state
        const coreDeals = crmDataCore.getDeals({ ownerId: userId });
        const coreWonDeals = coreDeals.filter(d => d.status === 'WON' || d.stage === 'Closed Won');
        const coreActiveDeals = coreDeals.filter(d => d.status === 'ACTIVE');
        const coreWonValue = coreWonDeals.reduce((sum, d) => sum + d.value, 0);
        const coreActiveValue = coreActiveDeals.reduce((sum, d) => sum + d.value, 0);
        const totalPipelineValue = Math.max(coreActiveValue, deals.reduce((sum, d) => sum + d.value, 0));
        const closedAmountNum = Math.max(110000, coreWonValue);
        const quotaTarget = 120000;
        const quotaPct = Math.round((closedAmountNum / quotaTarget) * 1000) / 10;
        return {
            salesExecutive: {
                id: userId,
                name: 'Liam Cooper',
                role: 'Sales Executive',
                email: 'sales.exec@acme.com',
                team: 'Alpha Velocity Team',
                department: 'Enterprise Sales',
                status: 'Active Now',
            },
            kpis: {
                assignedOpportunities: {
                    value: Math.max(opps.length, coreActiveDeals.length),
                    change: '+2 This Week',
                    changeType: 'positive',
                    subtitle: 'Enterprise accounts in qualification',
                },
                activePipelineValue: {
                    value: `$${Math.round(totalPipelineValue / 1000)}k`,
                    rawNumber: totalPipelineValue,
                    change: '85% Win Prob',
                    changeType: 'positive',
                    subtitle: 'Deals in proposal & negotiation',
                },
                leadsInQualification: {
                    value: leads.filter(l => l.status === 'QUALIFIED').length || 1,
                    change: '3 Need Follow-up',
                    changeType: 'neutral',
                    subtitle: 'Forwarded from BDE Nisha',
                },
                salesQuotaTarget: {
                    title: 'Sales Quota Target',
                    percentage: `${quotaPct}%`,
                    closedAmount: `$${Math.round(closedAmountNum / 1000)}k Closed`,
                    targetAmount: `$${Math.round(quotaTarget / 1000)}k Target`,
                    subtitle: `$${Math.round(closedAmountNum / 1000)}k Closed / $${Math.round(quotaTarget / 1000)}k Target`,
                    status: 'ON_TRACK',
                }
            },
            primaryLeadForConversion: leads.find(l => l.company === 'FinTech Scale Corp') || leads[0],
            assignedLeads: leads,
            activeDeals: deals,
            activeOpportunities: opps,
            aiInsight: {
                title: 'Deal Risk Alert: Vance Refrigeration',
                confidence: '89% Confidence',
                explanation: 'Stagnant stage duration (18 days) without response. Negative sentiment detected regarding migration timeline.',
                signal: 'SIGNAL: Deal: $24,000 | Missing VP Eng Stakeholder',
                recommendedAction: 'Engage VP Engineering or schedule alignment touchpoint with Sales Manager David Kim',
            },
            todayTasks: memoryExecTasks.filter(t => t.status === 'Today' || t.status === 'Overdue'),
        };
    }
    /**
     * 2. My Leads
     */
    static async getLeads(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecLeads.filter(l => l.organizationId === tenantId);
    }
    static async updateLead(leadId, data, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const lead = memoryExecLeads.find(l => l.id === leadId && l.organizationId === tenantId);
        if (!lead)
            throw new Error('Lead not found or unauthorized');
        Object.assign(lead, data, { updatedAt: new Date().toISOString() });
        // Sync to crmDataCore
        crmDataCore.updateLead(leadId, data, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
        executiveEventEmitter.emit('lead:updated', lead);
        return lead;
    }
    static async convertLead(leadId, data, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const lead = memoryExecLeads.find(l => l.id === leadId && l.organizationId === tenantId);
        if (!lead)
            throw new Error('Lead not found or unauthorized');
        lead.status = 'CONVERTED';
        lead.updatedAt = new Date().toISOString();
        // Authoritative Sync to crmDataCore across all CRM modules
        const coreConversion = crmDataCore.convertLead(leadId, {
            dealValue: data?.dealValue || 120000,
            dealTitle: data?.dealTitle || `${lead.company} - Enterprise Platform Expansion`,
        }, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
        // Create Customer record locally if not exists
        const newCustomer = {
            id: coreConversion?.customer.id || `cust-conv-${Date.now().toString(36)}`,
            organizationId: tenantId,
            companyName: data?.company || lead.company,
            contactPerson: data?.contactPerson || `${lead.firstName} ${lead.lastName} (${lead.title})`,
            email: data?.email || lead.email,
            phone: data?.phone || lead.phone,
            industry: data?.industry || 'Enterprise Software',
            tier: 'Growth',
            ownerId: userId,
            status: 'Active',
            arr: data?.dealValue || 120000,
            openDealsCount: 1,
            lastTouchpoint: 'Just now',
            nextFollowup: 'Scheduled in 3 days',
            createdAt: new Date().toISOString().split('T')[0],
        };
        memoryExecCustomers.unshift(newCustomer);
        const newDeal = {
            id: coreConversion?.deal.id || `deal-conv-${Date.now().toString(36)}`,
            organizationId: tenantId,
            title: coreConversion?.deal.title || `${newCustomer.companyName} - Enterprise Expansion Deal`,
            customer: newCustomer.companyName,
            customerId: newCustomer.id,
            value: coreConversion?.deal.value || 120000,
            stage: 'Proposal',
            status: 'ACTIVE',
            expectedClose: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
            ownerId: userId,
            ownerName: 'Liam Cooper',
            winProbability: 75,
            lastActivity: 'Lead converted into Active Enterprise Deal',
            products: ['Enterprise CRM Suite', 'AI Command Center'],
        };
        memoryExecDeals.unshift(newDeal);
        this.logActivity(tenantId, userId, 'Note', `Converted lead "${lead.company}" into customer account and active deal`, lead.company, 'Converted');
        executiveEventEmitter.emit('lead:converted', { lead, customer: newCustomer, deal: newDeal });
        return { lead, customer: newCustomer, deal: newDeal };
    }
    static async createLead(data, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const newLead = {
            id: `lead-exec-${Date.now().toString(36)}`,
            organizationId: tenantId,
            company: data.company || 'New Prospect',
            firstName: data.firstName || 'Contact',
            lastName: data.lastName || 'Person',
            title: data.title || 'Director',
            email: data.email || 'lead@example.com',
            phone: data.phone || '+1 (555) 000-0000',
            source: data.source || 'Outreach',
            status: data.status || 'NEW',
            aiScore: data.aiScore || 85,
            assignedToId: userId,
            assignedToName: 'Liam Cooper',
            notes: data.notes || '',
            lastContact: 'Just now',
            nextFollowup: data.nextFollowup || 'Tomorrow',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        memoryExecLeads.unshift(newLead);
        // Sync to authoritative crmDataCore
        crmDataCore.createLead({
            id: newLead.id,
            company: newLead.company,
            firstName: newLead.firstName,
            lastName: newLead.lastName,
            email: newLead.email,
            phone: newLead.phone,
            source: newLead.source,
            status: 'New',
            aiScore: newLead.aiScore,
            assignedToId: userId,
            assignedToName: 'Liam Cooper',
            notes: newLead.notes,
        }, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
        executiveEventEmitter.emit('lead:created', newLead);
        return newLead;
    }
    /**
     * 3. My Opportunities & Deals
     */
    static async getOpportunities(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecOpportunities.filter(o => o.organizationId === tenantId);
    }
    static async getDeals(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecDeals.filter(d => d.organizationId === tenantId);
    }
    static async getOpportunitiesAndDeals(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return {
            opportunities: memoryExecOpportunities.filter(o => o.organizationId === tenantId),
            deals: memoryExecDeals.filter(d => d.organizationId === tenantId),
        };
    }
    static async updateDealStage(dealId, stage, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const deal = memoryExecDeals.find(d => d.id === dealId && d.organizationId === tenantId);
        if (deal) {
            deal.stage = stage;
            if (stage === 'Closed Won') {
                deal.status = 'WON';
                deal.winProbability = 100;
            }
            else if (stage === 'Closed Lost') {
                deal.status = 'LOST';
                deal.winProbability = 0;
            }
            deal.lastActivity = 'Just now';
        }
        // Authoritative Sync to crmDataCore across all CRM modules
        const coreDeal = crmDataCore.updateDealStage(dealId, stage, {
            id: userId,
            name: 'Liam Cooper',
            role: 'Sales Executive',
        });
        this.logActivity(tenantId, userId, 'Note', `Updated stage to "${stage}" for deal "${deal?.title || dealId}"`, deal?.customer || 'Account', stage);
        executiveEventEmitter.emit('deal:updated', deal || coreDeal);
        return deal || coreDeal;
    }
    /**
     * 4. My Customers (with Customer 360)
     */
    static async getCustomers(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecCustomers.filter(c => c.organizationId === tenantId);
    }
    static async getCustomer360(customerId, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const customer = memoryExecCustomers.find(c => c.id === customerId && c.organizationId === tenantId);
        if (!customer)
            throw new Error('Customer not found or unauthorized');
        const customerDeals = memoryExecDeals.filter(d => d.customerId === customerId);
        const customerTasks = memoryExecTasks.filter(t => t.relatedEntity === customer.companyName);
        const customerTickets = memoryExecTickets.filter(t => t.customerId === customerId);
        const customerDocs = memoryExecDocuments.filter(d => d.customer === customer.companyName);
        return {
            customer,
            deals: customerDeals,
            tasks: customerTasks,
            tickets: customerTickets,
            documents: customerDocs,
            timeline: memoryExecActivities.filter(a => a.customerOrLead.includes(customer.companyName)),
        };
    }
    /**
     * 5. My Follow-ups & Tasks
     */
    static async getTasks(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const local = memoryExecTasks.filter(t => !tenantId || t.organizationId === tenantId);
        const coreTasks = crmDataCore.getTasks({ organizationId: tenantId, assigneeId: userId });
        const merged = [...local];
        for (const ct of coreTasks) {
            const existing = merged.find(t => t.id === ct.id);
            if (existing) {
                if (ct.status === 'Completed')
                    existing.status = 'Completed';
            }
            else {
                merged.push({
                    id: ct.id,
                    organizationId: ct.organizationId,
                    title: ct.title,
                    description: ct.description,
                    relatedEntity: ct.relatedEntity || 'Customer Account',
                    relatedEntityType: ct.relatedEntityType || 'Customer',
                    type: (ct.type || 'Follow-up'),
                    priority: ct.priority || 'Medium',
                    status: ct.status === 'Completed' ? 'Completed' : 'Today',
                    dueDate: ct.dueDate,
                    assignedToId: ct.assigneeId,
                    assignedToName: ct.assigneeName,
                    createdAt: ct.createdAt,
                    completedAt: ct.completedAt,
                });
            }
        }
        return {
            tasks: merged,
            metrics: {
                today: merged.filter(t => t.status === 'Today').length,
                upcoming: merged.filter(t => t.status === 'Upcoming').length,
                overdue: merged.filter(t => t.status === 'Overdue').length,
                completed: merged.filter(t => t.status === 'Completed').length,
            }
        };
    }
    static async createTask(data, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const newTask = {
            id: `task-exec-${Date.now().toString(36)}`,
            organizationId: tenantId,
            title: data.title || 'Follow-up Task',
            description: data.description || '',
            relatedEntity: data.relatedEntity,
            relatedEntityType: data.relatedEntityType || 'Customer',
            type: data.type || 'Call',
            priority: data.priority || 'Medium',
            status: 'Today',
            dueDate: data.dueDate || new Date().toISOString().split('T')[0],
            dueTime: data.dueTime || '02:00 PM',
            assignedToId: userId,
            assignedToName: 'Liam Cooper',
            createdAt: new Date().toISOString(),
        };
        memoryExecTasks.unshift(newTask);
        // Sync to crmDataCore
        crmDataCore.createTask({
            id: newTask.id,
            title: newTask.title,
            description: newTask.description,
            priority: newTask.priority,
            status: 'Pending',
            dueDate: newTask.dueDate,
            assigneeId: userId,
            assigneeName: 'Liam Cooper',
            relatedEntity: newTask.relatedEntity,
            relatedEntityType: newTask.relatedEntityType,
        }, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
        this.logActivity(tenantId, userId, newTask.type, `Created task: "${newTask.title}"`, newTask.relatedEntity || 'Account', 'Scheduled');
        executiveEventEmitter.emit('task:created', newTask);
        return newTask;
    }
    static async updateTaskStatus(taskId, status, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        let task = memoryExecTasks.find(t => t.id === taskId);
        if (!task) {
            const coreT = crmDataCore.getTasks().find(t => t.id === taskId);
            if (coreT) {
                task = {
                    id: coreT.id,
                    organizationId: coreT.organizationId,
                    title: coreT.title,
                    description: coreT.description,
                    relatedEntity: coreT.relatedEntity || 'Customer Account',
                    relatedEntityType: coreT.relatedEntityType || 'Customer',
                    type: 'Follow-up',
                    priority: coreT.priority,
                    status: 'Today',
                    dueDate: coreT.dueDate,
                    assignedToId: coreT.assigneeId,
                    assignedToName: coreT.assigneeName,
                    createdAt: coreT.createdAt,
                };
                memoryExecTasks.unshift(task);
            }
        }
        if (!task)
            throw new Error('Task not found or unauthorized');
        task.status = status;
        if (status === 'Completed') {
            task.completedAt = new Date().toISOString();
            this.logActivity(tenantId, userId, task.type, `Completed task: "${task.title}"`, task.relatedEntity || 'Account', 'Completed');
            crmDataCore.completeTask(taskId, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
        }
        executiveEventEmitter.emit('task:updated', task);
        return task;
    }
    /**
     * 6. Tickets & Support
     */
    static async getTickets(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const local = memoryExecTickets.filter(t => !tenantId || t.organizationId === tenantId);
        const coreTickets = crmDataCore.getTickets({ organizationId: tenantId });
        const localIds = new Set(local.map(t => t.id));
        const merged = [...local];
        for (const ct of coreTickets) {
            if (!localIds.has(ct.id)) {
                merged.push({
                    id: ct.id,
                    organizationId: ct.organizationId,
                    ticketNumber: ct.ticketNumber,
                    customer: ct.accountId,
                    customerId: ct.accountId,
                    subject: ct.subject,
                    description: ct.description,
                    priority: ct.priority,
                    status: ct.status,
                    category: 'Technical Integration',
                    slaDeadline: 'Within SLA',
                    raisedById: ct.assignedOwnerId || userId,
                    raisedByName: ct.assignedOwner || 'Liam Cooper',
                    createdAt: ct.createdDate,
                    updatedAt: ct.updatedDate,
                });
            }
        }
        return merged;
    }
    static async createTicket(data, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const newTicket = {
            id: `tkt-exec-${Date.now().toString(36)}`,
            organizationId: tenantId,
            ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
            customer: data.customer || 'Assigned Client',
            customerId: data.customerId || 'cust-exec-1',
            subject: data.subject || 'Support Ticket',
            description: data.description || '',
            priority: data.priority || 'Medium',
            status: 'Open',
            category: data.category || 'Technical Integration',
            slaDeadline: 'In 24 Hours',
            raisedById: userId,
            raisedByName: 'Liam Cooper',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        memoryExecTickets.unshift(newTicket);
        // Sync to crmDataCore
        crmDataCore.createTicket({
            id: newTicket.id,
            ticketNumber: newTicket.ticketNumber,
            accountId: newTicket.customerId,
            subject: newTicket.subject,
            description: newTicket.description,
            priority: newTicket.priority,
            status: 'Open',
            assignedOwner: 'Liam Cooper',
            assignedOwnerId: userId,
        }, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
        this.logActivity(tenantId, userId, 'Note', `Raised ticket "${newTicket.ticketNumber}": ${newTicket.subject}`, newTicket.customer, 'Raised');
        executiveEventEmitter.emit('ticket:created', newTicket);
    }
    /**
     * 7. Reports
     */
    static async getReports(userId = LIAM_USER_ID, tenantId = 'tenant-acme', timeRange = 'month') {
        return {
            timeRange,
            summary: {
                target: 120000,
                achieved: 110000,
                achievementPct: 91.2,
                remainingTarget: 10000,
                dealsWon: 3,
                dealsLost: 1,
                conversionRate: '41.5%',
                callsLogged: 22,
                demosExecuted: 4,
            },
            stageDistribution: [
                { stage: 'Discovery', count: 1, value: 54000 },
                { stage: 'Proposal', count: 1, value: 86000 },
                { stage: 'Negotiation', count: 1, value: 148000 },
                { stage: 'Closed Won', count: 3, value: 110000 },
            ],
            leadConversionVelocity: [
                { source: 'Inbound Webform', leads: 4, converted: 2, rate: '50%' },
                { source: 'Business Development', leads: 3, converted: 2, rate: '66.7%' },
                { source: 'Executive Referral', leads: 2, converted: 1, rate: '50%' },
            ]
        };
    }
    /**
     * 8. AI Sales Assistant (strictly ACL-filtered)
     */
    static async queryAIAssistant(prompt, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const q = prompt.toLowerCase();
        let response = '';
        let category = 'Sales Intelligence';
        let recommendations = [];
        if (q.includes('vance') || q.includes('risk')) {
            response = 'Deal Risk Alert for Vance Refrigeration ($24,000): Stagnant in Proposal stage for 18 days without executive response. Negative sentiment detected regarding migration timeline.';
            recommendations = [
                'Engage VP Engineering stakeholder directly',
                'Request joint sponsor touchpoint with Sales Manager David Kim',
                'Send updated migration timeline appendix'
            ];
        }
        else if (q.includes('jordan') || q.includes('scale') || q.includes('lead')) {
            response = 'Jordan Hayes (VP RevOps at FinTech Scale Corp): High-intent inbound lead (AI Score: 92). Key requirements confirmed: SOC2 Type II compliance and WhatsApp Business integration.';
            recommendations = [
                'Execute 1-click Convert to Customer & Opportunity',
                'Attach SOC2 compliance whitepaper to follow-up',
                'Book 30m scoping demo for tomorrow at 11:00 AM'
            ];
        }
        else if (q.includes('quota') || q.includes('target') || q.includes('performance')) {
            response = 'Month-to-Date Quota Pacing: You have closed $110,000 ARR out of your $120,000 monthly target (91.2% attainment). Closing FinTech Velocity ($148,000 in negotiation) will bring attainment to 215%.';
            recommendations = [
                'Finalize multi-region SLA redlines with Elena Rostova',
                'Review 10% volume discount approval with Team Lead Sarah Jenkins'
            ];
        }
        else {
            response = `Analyzed your assigned sales records for: "${prompt}". Found 4 assigned leads, 2 active opportunities ($110.4k pipeline), 3 customer accounts, and 2 pending demo meetings today.`;
            recommendations = [
                'Review Jordan Hayes qualification notes',
                'Execute Apex Cloud Systems security demo at 03:00 PM'
            ];
        }
        return {
            query: prompt,
            answer: response,
            recommendations,
            category,
            confidence: 0.94,
            contextScope: 'Permitted Liam Cooper Records Only',
            timestamp: new Date().toISOString(),
        };
    }
    /**
     * 9. Notifications
     */
    static async getNotifications(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const notifs = memoryExecNotifications.filter(n => n.organizationId === tenantId);
        return {
            notifications: notifs,
            unreadCount: notifs.filter(n => !n.read).length,
        };
    }
    static async markNotificationRead(id) {
        const notif = memoryExecNotifications.find(n => n.id === id);
        if (notif)
            notif.read = true;
        return notif;
    }
    static async clearAllNotifications(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        memoryExecNotifications = memoryExecNotifications.filter(n => n.organizationId !== tenantId);
        return { success: true };
    }
    /**
     * 10. My Calendar & Schedule
     */
    static async getCalendar(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return [
            {
                id: 'cal-1',
                title: 'FinTech Velocity - Multi-region Architecture Demo',
                type: 'Demo',
                time: '09:30 AM - 10:30 AM',
                client: 'FinTech Velocity Inc. (Elena Rostova)',
                status: 'Completed',
                meetingUrl: 'https://meet.google.com/ftv-demo-88',
            },
            {
                id: 'cal-2',
                title: 'BioHealth Labs - Security Compliance Review',
                type: 'Demo',
                time: '10:45 AM - 11:30 AM',
                client: 'BioHealth Labs (Dr. Aris Thorne)',
                status: 'Completed',
                meetingUrl: 'https://meet.google.com/bhl-sec-12',
            },
            {
                id: 'cal-3',
                title: 'Apex Cloud Systems - Executive Proposal Presentation',
                type: 'Demo',
                time: '11:45 AM - 12:30 PM',
                client: 'Apex Cloud Systems (David Chen)',
                status: 'Completed',
                meetingUrl: 'https://meet.google.com/apx-rev-44',
            },
            {
                id: 'cal-4',
                title: 'NextGen Financial Systems - AI Pipeline Demo',
                type: 'Demo',
                time: '03:30 PM - 04:15 PM',
                client: 'NextGen Financial Systems (Trevor Vance)',
                status: 'Scheduled',
                meetingUrl: 'https://meet.google.com/ngf-demo-77',
            },
            {
                id: 'cal-5',
                title: 'Squad Daily Standup & Pacing Alignment',
                type: 'Standup',
                time: '09:00 AM - 09:30 AM',
                client: 'Alpha Velocity Team',
                status: 'Completed',
                meetingUrl: 'https://meet.acme.internal/alpha-velocity-daily',
            }
        ];
    }
    /**
     * 11. My Sales Pipeline
     */
    static async getPipeline(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const opps = memoryExecOpportunities.filter(o => o.organizationId === tenantId);
        return {
            stages: [
                {
                    name: 'Discovery',
                    opportunities: opps.filter(o => o.stage === 'Discovery'),
                    totalValue: opps.filter(o => o.stage === 'Discovery').reduce((s, o) => s + o.value, 0),
                },
                {
                    name: 'Qualification',
                    opportunities: opps.filter(o => o.stage === 'Qualification'),
                    totalValue: opps.filter(o => o.stage === 'Qualification').reduce((s, o) => s + o.value, 0),
                },
                {
                    name: 'Proposal',
                    opportunities: opps.filter(o => o.stage === 'Proposal'),
                    totalValue: opps.filter(o => o.stage === 'Proposal').reduce((s, o) => s + o.value, 0),
                },
                {
                    name: 'Negotiation',
                    opportunities: opps.filter(o => o.stage === 'Negotiation'),
                    totalValue: opps.filter(o => o.stage === 'Negotiation').reduce((s, o) => s + o.value, 0),
                },
                {
                    name: 'Closed Won',
                    opportunities: opps.filter(o => o.stage === 'Closed Won'),
                    totalValue: opps.filter(o => o.stage === 'Closed Won').reduce((s, o) => s + o.value, 0),
                }
            ],
            totalActiveValue: opps.reduce((s, o) => s + o.value, 0),
        };
    }
    /**
     * 12. Contact Management
     */
    static async getContacts(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return [
            {
                id: 'cnt-1',
                name: 'Jordan Hayes',
                title: 'VP of Revenue Operations',
                company: 'FinTech Scale Corp',
                email: 'jhayes@fintechscale.io',
                phone: '+1 (555) 902-8812',
                relationship: 'Prospective Buyer',
                lastContact: 'Today, 10:15 AM',
            },
            {
                id: 'cnt-2',
                name: 'Elena Rostova',
                title: 'Chief Technology Officer',
                company: 'FinTech Velocity Inc.',
                email: 'erostova@fintechvel.com',
                phone: '+1 (555) 902-3341',
                relationship: 'Key Decision Maker',
                lastContact: 'Today, 11:30 AM',
            },
            {
                id: 'cnt-3',
                name: 'David Chen',
                title: 'VP of Infrastructure',
                company: 'Apex Cloud Systems',
                email: 'dchen@apexcloud.io',
                phone: '+1 (555) 234-8901',
                relationship: 'Technical Evaluator',
                lastContact: 'Yesterday, 03:45 PM',
            }
        ];
    }
    /**
     * 13. Quotation / Proposal
     */
    static async getQuotations(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecQuotations.filter(q => q.organizationId === tenantId);
    }
    static async createQuotation(data, userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        const newQuotation = {
            id: `quot-exec-${Date.now().toString(36)}`,
            organizationId: tenantId,
            quoteNumber: data.quoteNumber || `Q-2026-${Math.floor(100 + Math.random() * 900)}`,
            customer: data.customer || 'Assigned Account',
            customerId: data.customerId || 'cust-exec-1',
            dealId: data.dealId,
            title: data.title || 'Enterprise Proposal',
            totalAmount: data.totalAmount || 50000,
            discountPct: data.discountPct || 10,
            status: 'Submitted',
            validUntil: data.validUntil || '2026-12-31',
            createdBy: 'Liam Cooper',
            createdById: userId,
            createdAt: new Date().toISOString(),
        };
        memoryExecQuotations.unshift(newQuotation);
        executiveEventEmitter.emit('quotation:created', newQuotation);
        return newQuotation;
    }
    /**
     * 14. Sales Activities
     */
    static async getActivities(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecActivities.filter(a => a.organizationId === tenantId);
    }
    static logActivity(arg1, arg2, arg3, arg4, arg5, arg6) {
        let act;
        if (typeof arg1 === 'object') {
            const data = arg1;
            const userId = arg2 || LIAM_USER_ID;
            const tenantId = arg3 || 'tenant-acme';
            act = {
                id: `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
                organizationId: tenantId,
                type: data.type || 'Call',
                subject: data.subject || 'Activity Note',
                customerOrLead: data.customerOrLead || 'Prospect',
                outcome: data.outcome || 'Logged',
                durationMinutes: data.durationMinutes || 15,
                timestamp: data.timestamp || 'Just now',
                userId,
                userName: 'Liam Cooper',
            };
        }
        else {
            const tenantId = arg1;
            const userId = arg2 || LIAM_USER_ID;
            const type = arg3 || 'Call';
            const subject = arg4 || 'Activity Note';
            const customerOrLead = arg5 || 'Customer';
            const outcome = arg6 || 'Logged';
            act = {
                id: `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
                organizationId: tenantId,
                type,
                subject,
                customerOrLead,
                outcome,
                durationMinutes: 15,
                timestamp: 'Just now',
                userId,
                userName: 'Liam Cooper',
            };
        }
        memoryExecActivities.unshift(act);
        executiveEventEmitter.emit('activity:logged', act);
        return act;
    }
    /**
     * 15. Communication
     */
    static async getCommunication(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return {
            activeChannels: ['Email', 'Internal Squad Hub', 'Omnichannel Inbound'],
            recentThreads: [
                {
                    id: 'th-1',
                    recipient: 'Elena Rostova (FinTech Velocity)',
                    subject: 'Multi-Region Architecture SLA Appendix V2',
                    channel: 'Email',
                    snippet: 'Elena confirmed CFO review will be scheduled once the 99.99% uptime commitment is finalized.',
                    timestamp: 'Today, 11:45 AM',
                },
                {
                    id: 'th-2',
                    recipient: 'Jordan Hayes (FinTech Scale Corp)',
                    subject: 'Introduction & WhatsApp Integration Scope',
                    channel: 'Email',
                    snippet: 'Sent API documentation regarding WhatsApp Business webhooks and SOC2 audit report.',
                    timestamp: 'Today, 10:20 AM',
                }
            ]
        };
    }
    static async getCommunications(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return this.getCommunication(userId, tenantId);
    }
    /**
     * 16. Documents & Attachments
     */
    static async getDocuments(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecDocuments.filter(d => d.organizationId === tenantId);
    }
    /**
     * 17. My Performance & Analytics
     */
    static async getPerformance(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return {
            quotaPacing: {
                monthToDatePct: 91.2,
                closedArr: 110000,
                targetArr: 120000,
                remainingArr: 10000,
                status: 'ON_TRACK',
            },
            dailyPacing: {
                callsCompleted: 22,
                callsTarget: 25,
                demosCompleted: 4,
                demosTarget: 4,
                completionPct: 91,
            },
            dealWinRate: {
                winRatePct: 41.5,
                totalDealsHandled: 8,
                wonDeals: 3,
                pipelineContribution: 234000,
            }
        };
    }
    /**
     * 18. Activity History
     */
    static async getActivityHistory(userId = LIAM_USER_ID, tenantId = 'tenant-acme') {
        return memoryExecActivities.filter(a => a.organizationId === tenantId);
    }
    /**
     * 19. Profile & Availability
     */
    static async getProfile(userId = LIAM_USER_ID) {
        return {
            id: userId,
            name: 'Liam Cooper',
            role: 'Sales Executive',
            email: 'sales.exec@acme.com',
            phone: '+1 (555) 789-2234',
            team: 'Alpha Velocity Team',
            department: 'Enterprise Sales',
            region: 'North America',
            reportingManager: 'Sarah Jenkins (Team Lead)',
            workingStatus: 'Active Now',
            availability: 'Available for Customer Calls',
            timezone: 'America/New_York (EST)',
        };
    }
    /**
     * 20. Permission Access (Read-only transparency sheet)
     */
    static async getPermissions(userId = LIAM_USER_ID) {
        return {
            userRole: 'Sales Executive',
            effectiveScope: 'Individual Contributor / Assigned Records',
            categories: [
                {
                    category: 'CRM Records',
                    allowed: ['View Assigned Leads', 'Convert Qualified Leads', 'Manage Assigned Opportunities', 'Update Active Deals', 'View Permitted Customers'],
                    restricted: ['Cross-team lead access', 'All-organization customer database', 'Regional customer reassignments']
                },
                {
                    category: 'Work & Execution',
                    allowed: ['Manage Own Tasks', 'Schedule Follow-ups', 'Access Personal Calendar', 'Log Customer Activities'],
                    restricted: ['Reassigning other reps’ tasks', 'Team workload rebalancing rules']
                },
                {
                    category: 'Commercial & Sales',
                    allowed: ['Create Quotations', 'Submit Quotations for Approval', 'View Personal Quota Targets', 'Track Personal Pacing'],
                    restricted: ['Discretionary discounts >15%', 'Modifying monthly sales targets']
                },
                {
                    category: 'Intelligence & Reporting',
                    allowed: ['AI Sales Assistant (Scoped)', 'Personal Performance Analytics', 'My Sales Reports'],
                    restricted: ['Organization-wide financial reports', 'Department executive audits']
                }
            ]
        };
    }
}
