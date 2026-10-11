import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
// Real-Time Event Emitter for Sales SSE updates
export const salesEventEmitter = new EventEmitter();
salesEventEmitter.setMaxListeners(100);
// ==============================================================================
// In-Memory Seed State (Strictly multi-tenant & scoped to Enterprise Sales)
// ==============================================================================
let memoryLeads = [
    {
        id: 'lead-001',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Apex Cloud Systems',
        company: 'Apex Cloud Systems Inc.',
        contactPerson: 'David Chen',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        source: 'Website Demo Request',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        status: 'Qualified',
        score: 92,
        scoreFactors: { budget: 28, need: 24, timeline: 18, engagement: 14, authority: 8 },
        createdDate: '2026-09-18T10:14:00Z',
        lastActivity: '2026-09-28T14:30:00Z',
        nextFollowup: '2026-09-30T11:00:00Z',
    },
    {
        id: 'lead-002',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'FinTech Velocity Inc.',
        company: 'FinTech Velocity Global',
        contactPerson: 'Elena Rostova',
        email: 'erostova@fintechvel.com',
        phone: '+1 (555) 902-3341',
        source: 'Inbound Webform',
        owner: 'Sarah Jenkins',
        ownerId: 'u-sarah',
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        status: 'Contacted',
        score: 84,
        scoreFactors: { budget: 25, need: 22, timeline: 16, engagement: 12, authority: 9 },
        createdDate: '2026-09-21T09:20:00Z',
        lastActivity: '2026-09-27T16:45:00Z',
        nextFollowup: '2026-10-01T15:00:00Z',
    },
    {
        id: 'lead-003',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Midwest Logistics Hub',
        company: 'Midwest Logistics Corporation',
        contactPerson: 'Brian Miller',
        email: 'bmiller@midwestlog.com',
        phone: '+1 (555) 312-7800',
        source: 'Outbound Campaign',
        owner: 'Nisha Patel',
        ownerId: 'u-8',
        team: 'Enterprise Squad',
        branch: 'Chicago Midwest Commercial Hub',
        status: 'New',
        score: 76,
        scoreFactors: { budget: 22, need: 18, timeline: 15, engagement: 11, authority: 10 },
        createdDate: '2026-09-25T11:00:00Z',
        lastActivity: '2026-09-25T11:00:00Z',
        nextFollowup: '2026-09-29T10:00:00Z',
    },
    {
        id: 'lead-004',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Pacific Horizons Inc',
        company: 'Pacific Horizons Tech',
        contactPerson: 'Chloe Zhang',
        email: 'czhang@pacifichorizons.com',
        phone: '+1 (555) 415-9922',
        source: 'Partner Referral',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        team: 'Alpha Velocity Squad',
        branch: 'San Francisco Tech & Strategic Accounts',
        status: 'Qualified',
        score: 88,
        scoreFactors: { budget: 26, need: 24, timeline: 16, engagement: 14, authority: 8 },
        createdDate: '2026-09-26T14:15:00Z',
        lastActivity: '2026-09-28T09:30:00Z',
        nextFollowup: '2026-10-02T14:00:00Z',
    }
];
let memoryOpportunities = [
    {
        id: 'opp-001',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Vance Refrigeration Global Contract',
        customer: 'Vance Refrigeration',
        customerId: 'cust-vance',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        value: 24000,
        stage: 'Proposal',
        probability: 60,
        expectedClosingDate: '2026-10-15',
        status: 'STALLED',
        lastActivity: '2026-09-11T16:00:00Z',
        nextAction: 'Executive Sponsor Call with Manager David Kim',
    },
    {
        id: 'opp-002',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Apex Cloud Multi-Year Enterprise CRM',
        customer: 'Apex Cloud Systems Inc.',
        customerId: 'cust-apex',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        value: 86400,
        stage: 'Negotiation',
        probability: 85,
        expectedClosingDate: '2026-10-25',
        status: 'ACTIVE',
        lastActivity: '2026-09-28T14:30:00Z',
        nextAction: 'Final Legal Review on SLA Terms',
    },
    {
        id: 'opp-003',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'FinTech Velocity AI Agent Pilot',
        customer: 'FinTech Velocity Global',
        customerId: 'cust-fintech',
        owner: 'Sarah Jenkins',
        ownerId: 'u-sarah',
        team: 'Enterprise Squad',
        branch: 'New York Metro Headquarters Branch',
        value: 84000,
        stage: 'Negotiation',
        probability: 80,
        expectedClosingDate: '2026-10-20',
        status: 'ACTIVE',
        lastActivity: '2026-09-27T16:45:00Z',
        nextAction: 'Confirm Security SOC-2 Architecture Package',
    },
];
let memoryDeals = [
    {
        id: 'deal-001',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        dealNumber: 'DEAL-2026-001',
        title: 'Apex Cloud Multi-Year Enterprise CRM',
        customer: 'Apex Cloud Systems Inc.',
        customerId: 'cust-apex',
        opportunityId: 'opp-002',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        value: 86400,
        stage: 'Negotiation',
        status: 'ACTIVE',
        expectedClose: '2026-10-25',
        riskScore: 22,
        riskLevel: 'LOW',
        products: ['Enterprise CRM License (100 seats)', 'AI Co-pilot Add-on'],
        discountPct: 10,
        quotationId: 'QT-2026-081',
        activitiesCount: 14,
    },
    {
        id: 'deal-002',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        dealNumber: 'DEAL-2026-002',
        title: 'Vance Refrigeration Omnichannel Deployment',
        customer: 'Vance Refrigeration',
        customerId: 'cust-vance',
        opportunityId: 'opp-001',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        value: 24000,
        stage: 'Proposal',
        status: 'ACTIVE',
        expectedClose: '2026-10-15',
        riskScore: 68,
        riskLevel: 'HIGH',
        products: ['Field Service Suite', 'Telemetry Dispatch Agent'],
        discountPct: 0,
        quotationId: 'QT-2026-082',
        activitiesCount: 6,
    },
    {
        id: 'deal-003',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        dealNumber: 'DEAL-2026-003',
        title: 'FinTech Velocity Core Trading Workflow',
        customer: 'FinTech Velocity Global',
        customerId: 'cust-fintech',
        opportunityId: 'opp-003',
        owner: 'Sarah Jenkins',
        ownerId: 'u-sarah',
        team: 'Enterprise Squad',
        branch: 'New York Metro Headquarters Branch',
        value: 84000,
        stage: 'Negotiation',
        status: 'ACTIVE',
        expectedClose: '2026-10-20',
        riskScore: 18,
        riskLevel: 'LOW',
        products: ['AI Trading Workflow Suite', 'Enterprise Support Tier 1'],
        discountPct: 8,
        quotationId: 'QT-2026-083',
        activitiesCount: 19,
    },
    {
        id: 'deal-004',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        dealNumber: 'DEAL-2026-004',
        title: 'Cloud Dynamics Cloud Security Expansion',
        customer: 'Cloud Dynamics Inc',
        customerId: 'cust-cloud',
        owner: 'Alex Vance',
        ownerId: 'u-7',
        team: 'Alpha Velocity Squad',
        branch: 'Boston Financial District Operations',
        value: 98640,
        stage: 'Closed Won',
        status: 'WON',
        expectedClose: '2026-09-15',
        actualClose: '2026-09-16',
        riskScore: 0,
        riskLevel: 'LOW',
        products: ['Enterprise CRM Security Cloud', 'Annual Platinum SLA'],
        discountPct: 5,
        quotationId: 'QT-2026-075',
        activitiesCount: 28,
    }
];
let memoryCustomers = [
    {
        id: 'cust-apex',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'David Chen',
        company: 'Apex Cloud Systems Inc.',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        domain: 'apexcloud.io',
        tier: 'ENTERPRISE',
        arr: 148000,
        health: 'HEALTHY',
        assignedRep: 'Liam Cooper',
        assignedTeam: 'Alpha Velocity Squad',
        activeDealsCount: 1,
        openTicketsCount: 0,
        totalRevenue: 296000,
        industry: 'Cloud Infrastructure',
        createdAt: '2025-04-12T08:00:00Z',
    },
    {
        id: 'cust-vance',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Bob Vance',
        company: 'Vance Refrigeration',
        email: 'bob@vancerefrig.com',
        phone: '+1 (555) 431-9876',
        domain: 'vancerefrig.com',
        tier: 'MID_MARKET',
        arr: 24000,
        health: 'AT_RISK',
        assignedRep: 'Liam Cooper',
        assignedTeam: 'Alpha Velocity Squad',
        activeDealsCount: 1,
        openTicketsCount: 2,
        totalRevenue: 48000,
        industry: 'Commercial HVAC & Refrigeration',
        createdAt: '2025-08-19T11:30:00Z',
    },
    {
        id: 'cust-fintech',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Elena Rostova',
        company: 'FinTech Velocity Global',
        email: 'erostova@fintechvel.com',
        phone: '+1 (555) 902-3341',
        domain: 'fintechvel.com',
        tier: 'ENTERPRISE',
        arr: 180000,
        health: 'HEALTHY',
        assignedRep: 'Sarah Jenkins',
        assignedTeam: 'Enterprise Squad',
        activeDealsCount: 1,
        openTicketsCount: 1,
        totalRevenue: 264000,
        industry: 'Financial Technology',
        createdAt: '2025-02-10T14:15:00Z',
    },
    {
        id: 'cust-cloud',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Marcus Thorne',
        company: 'Cloud Dynamics Inc',
        email: 'mthorne@clouddynamics.com',
        phone: '+1 (555) 678-1234',
        domain: 'clouddynamics.com',
        tier: 'GROWTH',
        arr: 98640,
        health: 'ATTENTION',
        assignedRep: 'Alex Vance',
        assignedTeam: 'Alpha Velocity Squad',
        activeDealsCount: 0,
        openTicketsCount: 1,
        totalRevenue: 197280,
        industry: 'DevOps & Tooling',
        createdAt: '2025-06-01T09:00:00Z',
    }
];
let memoryTeams = [
    {
        id: 'team-alpha',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Alpha Velocity Squad',
        managerName: 'David Kim',
        managerEmail: 'sales.mgr@acme.com',
        branch: 'New York Metro Headquarters Branch',
        region: 'North America',
        territory: 'Northeast Strategic Accounts',
        repsCount: 2,
        reps: [
            {
                id: 'u-liam',
                name: 'Liam Cooper',
                role: 'Sales Executive',
                email: 'liam.c@acme.com',
                activeDeals: 3,
                pipelineManaged: 110400,
                targetAmount: 120000,
                achievedAmount: 109200,
                quotaPct: 91,
                availability: 'AVAILABLE',
                workloadScore: 82,
            },
            {
                id: 'u-7',
                name: 'Alex Vance',
                role: 'Senior Sales Executive',
                email: 'alex.v@acme.com',
                activeDeals: 1,
                pipelineManaged: 98640,
                targetAmount: 100000,
                achievedAmount: 98640,
                quotaPct: 98,
                availability: 'BUSY',
                workloadScore: 74,
            }
        ],
        targetRevenue: 220000,
        actualRevenue: 207840,
        quotaPct: 94.5,
        status: 'OPTIMAL',
    },
    {
        id: 'team-enterprise',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        name: 'Enterprise Squad',
        managerName: 'Sarah Jenkins',
        managerEmail: 'sarah.j@acme.com',
        branch: 'New York Metro Headquarters Branch',
        region: 'North America',
        territory: 'Mid-Atlantic Enterprise',
        repsCount: 2,
        reps: [
            {
                id: 'u-sarah',
                name: 'Sarah Jenkins',
                role: 'Team Lead',
                email: 'sarah.j@acme.com',
                activeDeals: 2,
                pipelineManaged: 84000,
                targetAmount: 95000,
                achievedAmount: 83600,
                quotaPct: 88,
                availability: 'IN_MEETING',
                workloadScore: 68,
            },
            {
                id: 'u-8',
                name: 'Nisha Patel',
                role: 'BDE (Prospecting)',
                email: 'nisha.p@acme.com',
                activeDeals: 0,
                pipelineManaged: 0,
                targetAmount: 65000,
                achievedAmount: 61750,
                quotaPct: 95,
                availability: 'AVAILABLE',
                workloadScore: 45,
            }
        ],
        targetRevenue: 160000,
        actualRevenue: 145350,
        quotaPct: 90.8,
        status: 'OPTIMAL',
    }
];
let memoryTargets = [
    {
        id: 'tgt-dept-m09',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        tier: 'DEPARTMENT',
        entityId: 'dept-sales',
        entityName: 'Enterprise Sales Department',
        period: 'MONTHLY',
        targetAmount: 280000,
        achievedAmount: 251000,
        remainingAmount: 29000,
        achievementPct: 89.6,
        status: 'ON_TRACK',
        currency: 'USD',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'tgt-team-alpha',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        tier: 'TEAM',
        entityId: 'team-alpha',
        entityName: 'Alpha Velocity Squad',
        period: 'MONTHLY',
        targetAmount: 220000,
        achievedAmount: 207840,
        remainingAmount: 12160,
        achievementPct: 94.5,
        status: 'ON_TRACK',
        currency: 'USD',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'tgt-rep-liam',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        tier: 'INDIVIDUAL',
        entityId: 'u-liam',
        entityName: 'Liam Cooper',
        period: 'MONTHLY',
        targetAmount: 120000,
        achievedAmount: 109200,
        remainingAmount: 10800,
        achievementPct: 91.0,
        status: 'ON_TRACK',
        currency: 'USD',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'tgt-rep-sarah',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        tier: 'INDIVIDUAL',
        entityId: 'u-sarah',
        entityName: 'Sarah Jenkins',
        period: 'MONTHLY',
        targetAmount: 95000,
        achievedAmount: 83600,
        remainingAmount: 11400,
        achievementPct: 88.0,
        status: 'AT_RISK',
        currency: 'USD',
        updatedAt: new Date().toISOString(),
    }
];
let memoryApprovals = [
    {
        id: 'appr-sales-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        type: 'DISCOUNT',
        title: '15% Multi-Year Discount for Apex Cloud Systems',
        customer: 'Apex Cloud Systems Inc.',
        requesterName: 'Liam Cooper',
        requesterEmail: 'liam.c@acme.com',
        requesterRole: 'Sales Executive',
        amount: 86400,
        discountPct: 15,
        reason: 'Customer procurement requested 15% concession for 36-month prepaid contract commitment.',
        priority: 'HIGH',
        status: 'PENDING',
        submittedAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    },
    {
        id: 'appr-sales-02',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        type: 'TERMS_EXTENSION',
        title: 'Net-45 Payment Terms for Vance Refrigeration',
        customer: 'Vance Refrigeration',
        requesterName: 'Liam Cooper',
        requesterEmail: 'liam.c@acme.com',
        requesterRole: 'Sales Executive',
        amount: 24000,
        discountPct: 0,
        reason: 'Extended terms requested to align with municipal HVAC quarterly billing cycle.',
        priority: 'MEDIUM',
        status: 'PENDING',
        submittedAt: new Date(Date.now() - 14 * 3600000).toISOString(),
    }
];
let memoryQuotations = [
    {
        id: 'quot-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        quotationNumber: 'QT-2026-081',
        customer: 'Apex Cloud Systems Inc.',
        customerId: 'cust-apex',
        opportunityId: 'opp-002',
        opportunityName: 'Apex Cloud Multi-Year Enterprise CRM',
        items: [
            { id: 'item-1', product: 'Enterprise CRM Core (100 seats)', quantity: 100, unitPrice: 720, discountPct: 10, total: 64800 },
            { id: 'item-2', product: 'Autonomous AI Sales Copilot Add-on', quantity: 1, unitPrice: 24000, discountPct: 10, total: 21600 }
        ],
        subtotal: 96000,
        discountTotal: 9600,
        taxTotal: 0,
        totalAmount: 86400,
        validityDate: '2026-10-31',
        status: 'APPROVED',
        owner: 'Liam Cooper',
        createdAt: '2026-09-24T11:00:00Z',
    },
    {
        id: 'quot-02',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        quotationNumber: 'QT-2026-082',
        customer: 'Vance Refrigeration',
        customerId: 'cust-vance',
        opportunityId: 'opp-001',
        opportunityName: 'Vance Refrigeration Global Contract',
        items: [
            { id: 'item-3', product: 'Field Service Dispatch System', quantity: 20, unitPrice: 1200, discountPct: 0, total: 24000 }
        ],
        subtotal: 24000,
        discountTotal: 0,
        taxTotal: 0,
        totalAmount: 24000,
        validityDate: '2026-10-15',
        status: 'SENT',
        owner: 'Liam Cooper',
        createdAt: '2026-09-12T09:30:00Z',
    }
];
let memoryFollowups = [
    {
        id: 'flw-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        customer: 'Vance Refrigeration',
        contactPerson: 'Bob Vance',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        activityType: 'CALL',
        title: 'Manager Sponsor Alignment Call with Bob Vance',
        dueDate: '2026-09-28T14:00:00Z',
        priority: 'HIGH',
        status: 'OVERDUE',
        relatedRecordType: 'DEAL',
        relatedRecordId: 'deal-002',
        notes: 'Opportunity stagnant > 14 days in proposal stage; executive presence needed.',
    },
    {
        id: 'flw-02',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        customer: 'Apex Cloud Systems Inc.',
        contactPerson: 'David Chen',
        owner: 'Liam Cooper',
        ownerId: 'u-liam',
        activityType: 'MEETING',
        title: 'Contract Procurement Review & Terms Confirmation',
        dueDate: '2026-09-30T10:00:00Z',
        priority: 'HIGH',
        status: 'TODAY',
        relatedRecordType: 'DEAL',
        relatedRecordId: 'deal-001',
        notes: 'Confirm discount approval and finalize contract signatures.',
    },
    {
        id: 'flw-03',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        customer: 'FinTech Velocity Global',
        contactPerson: 'Elena Rostova',
        owner: 'Sarah Jenkins',
        ownerId: 'u-sarah',
        activityType: 'DEMO',
        title: 'Autonomous AI Co-pilot Technical Deep Dive',
        dueDate: '2026-10-02T15:30:00Z',
        priority: 'MEDIUM',
        status: 'UPCOMING',
        relatedRecordType: 'OPPORTUNITY',
        relatedRecordId: 'opp-003',
    }
];
let memoryEscalations = [
    {
        id: 'esc-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        issue: 'Vance Refrigeration deal proposal stalled without executive engagement for 18 days.',
        customer: 'Vance Refrigeration',
        relatedDeal: 'Vance Refrigeration Omnichannel Deployment ($24,000)',
        owner: 'Liam Cooper',
        team: 'Alpha Velocity Squad',
        priority: 'CRITICAL',
        slaRemainingHours: 4,
        status: 'OPEN',
        createdAt: '2026-09-27T08:00:00Z',
        comments: [
            { id: 'c-1', author: 'AI Sales Intelligence', text: 'Deal stagnation duration exceeds 18d threshold. Negative tone detected in email thread.', timestamp: '2026-09-27T08:00:00Z' },
            { id: 'c-2', author: 'Liam Cooper', text: 'Spoke to procurement lead. They request David Kim to join the vendor alignment review.', timestamp: '2026-09-28T11:00:00Z' }
        ]
    }
];
let memoryNotifications = [
    {
        id: 'notif-s-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        category: 'DEAL',
        severity: 'WARNING',
        title: 'At-Risk Deal Alert: Vance Refrigeration',
        message: 'Proposal stage stagnant for 18 days. Risk score escalated to 68/100.',
        read: false,
        actionUrl: '/app/sales/deals',
        timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
    {
        id: 'notif-s-02',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        category: 'APPROVAL',
        severity: 'INFO',
        title: 'Pending Discount Exception (15%)',
        message: 'Liam Cooper requested a 15% discount for Apex Cloud Systems ($86,400 contract).',
        read: false,
        actionUrl: '/app/sales/approvals',
        timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
    },
    {
        id: 'notif-s-03',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        category: 'FOLLOWUP',
        severity: 'CRITICAL',
        title: 'Overdue Follow-up Action',
        message: 'Executive call for Vance Refrigeration is overdue by 24 hours.',
        read: false,
        actionUrl: '/app/sales/followups',
        timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    }
];
let memoryActivities = [
    {
        id: 'act-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        actor: 'Liam Cooper',
        action: 'Submitted Discount Exception',
        recordType: 'APPROVAL',
        recordId: 'appr-sales-01',
        recordTitle: '15% Concession - Apex Cloud Systems',
        timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        status: 'INFO',
    },
    {
        id: 'act-02',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        actor: 'Sarah Jenkins',
        action: 'Moved Opportunity Stage',
        recordType: 'OPPORTUNITY',
        recordId: 'opp-003',
        recordTitle: 'FinTech Velocity AI Agent Pilot -> Negotiation',
        timestamp: new Date(Date.now() - 8 * 3600000).toISOString(),
        team: 'Enterprise Squad',
        branch: 'New York Metro Headquarters Branch',
        status: 'SUCCESS',
    },
    {
        id: 'act-03',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        actor: 'David Kim',
        action: 'Reassigned Prospect Lead',
        recordType: 'LEAD',
        recordId: 'lead-001',
        recordTitle: 'Apex Cloud Systems assigned to Liam Cooper',
        timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
        team: 'Alpha Velocity Squad',
        branch: 'New York Metro Headquarters Branch',
        status: 'SUCCESS',
    }
];
let memoryAudits = [
    {
        id: 'aud-01',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
        actor: 'Liam Cooper (Sales Executive)',
        action: 'CREATE_APPROVAL_REQUEST',
        resource: 'Approval',
        resourceId: 'appr-sales-01',
        beforeState: 'None',
        afterState: 'Status: PENDING, Discount: 15%, Value: $86,400',
        result: 'SUCCESS',
        ipAddress: '192.168.1.104',
    },
    {
        id: 'aud-02',
        organizationId: 'tenant-acme',
        department: 'Enterprise Sales',
        timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
        actor: 'David Kim (Sales Manager)',
        action: 'ASSIGN_LEAD',
        resource: 'Lead',
        resourceId: 'lead-001',
        beforeState: 'Owner: Unassigned',
        afterState: 'Owner: Liam Cooper, Team: Alpha Velocity Squad',
        result: 'SUCCESS',
        ipAddress: '192.168.1.50',
    }
];
export class SalesService {
    // 1. Sales Overview & Dashboard
    static async getOverview(tenantId, department) {
        const deals = memoryDeals.filter(d => d.organizationId === tenantId && d.department === department);
        const leads = memoryLeads.filter(l => l.organizationId === tenantId && l.department === department);
        const opps = memoryOpportunities.filter(o => o.organizationId === tenantId && o.department === department);
        const followups = memoryFollowups.filter(f => f.organizationId === tenantId && f.department === department);
        const approvals = memoryApprovals.filter(a => a.organizationId === tenantId && a.department === department);
        const targets = memoryTargets.filter(t => t.organizationId === tenantId && t.department === department);
        // Pull from Authoritative Data Core
        const coreDeals = crmDataCore.getDeals();
        const coreActiveDeals = coreDeals.filter(d => d.status === 'ACTIVE');
        const coreWonDeals = coreDeals.filter(d => d.status === 'WON' || d.stage === 'Closed Won');
        const coreLostDeals = coreDeals.filter(d => d.status === 'LOST');
        const coreLeads = crmDataCore.getLeads();
        const totalPipeline = coreActiveDeals.reduce((sum, d) => sum + d.value, 0) || deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + d.value, 0);
        const wonRevenue = coreWonDeals.reduce((sum, d) => sum + d.value, 0) || deals.filter(d => d.status === 'WON').reduce((sum, d) => sum + d.value, 0);
        const activeDeals = coreActiveDeals.length > 0 ? coreActiveDeals : deals.filter(d => d.status === 'ACTIVE');
        const wonDeals = coreWonDeals.length > 0 ? coreWonDeals : deals.filter(d => d.status === 'WON');
        const lostDeals = coreLostDeals.length > 0 ? coreLostDeals : deals.filter(d => d.status === 'LOST');
        const deptTarget = targets.find(t => t.tier === 'DEPARTMENT') || {
            targetAmount: 280000,
            achievedAmount: wonRevenue || 251000,
            remainingAmount: Math.max(0, 280000 - (wonRevenue || 251000)),
            achievementPct: Math.round(((wonRevenue || 251000) / 280000) * 1000) / 10,
        };
        const atRiskDeals = activeDeals.filter((d) => d.riskScore > 50 || d.riskLevel === 'HIGH' || d.riskLevel === 'CRITICAL');
        const overdueFollowups = followups.filter(f => f.status === 'OVERDUE');
        const pendingApprovals = approvals.filter(a => a.status === 'PENDING');
        const conversionRate = (coreLeads.length || leads.length) > 0 ? Math.round((wonDeals.length / (coreLeads.length || leads.length)) * 100) : 0;
        const liamActiveDeals = coreActiveDeals.filter(d => d.ownerId === 'u-liam' || d.ownerName.includes('Liam'));
        const liamPipeline = liamActiveDeals.reduce((sum, d) => sum + d.value, 0) || 110400;
        // Direct Sales Team Reps for UI Table
        const teamReps = [
            { name: 'Liam Cooper', role: 'Sales Executive', activeDeals: liamActiveDeals.length || 3, pipelineManaged: liamPipeline, targetPct: 91 },
            { name: 'Sarah Jenkins', role: 'Team Lead', activeDeals: 2, pipelineManaged: 84000, targetPct: 88 },
            { name: 'Nisha Patel', role: 'BDE (Prospecting)', activeDeals: 0, pipelineManaged: 0, targetPct: 95 },
        ];
        // Pipeline Stages breakdown
        const stageDistribution = [
            { stage: 'Proposal Submitted', count: coreActiveDeals.filter(d => d.stage === 'Proposal').length || 1, value: 24000, percentage: 22 },
            { stage: 'Negotiation', count: coreActiveDeals.filter(d => d.stage === 'Negotiation').length || 2, value: 170400, percentage: 61 },
            { stage: 'Closed Won', count: wonDeals.length, value: wonRevenue, percentage: 17 },
        ];
        // Revenue Trends (Weekly)
        const revenueTrends = [
            { period: 'Week 1', revenue: 42000, target: 70000 },
            { period: 'Week 2', revenue: 68000, target: 70000 },
            { period: 'Week 3', revenue: 78000, target: 70000 },
            { period: 'Week 4', revenue: 63000, target: 70000 },
        ];
        return {
            success: true,
            data: {
                summary: {
                    totalPipeline,
                    totalRevenue: wonRevenue,
                    wonRevenue,
                    salesTarget: deptTarget.targetAmount,
                    targetAchievementPct: deptTarget.achievementPct,
                    committedAmount: deptTarget.achievedAmount,
                    activeDealsCount: activeDeals.length,
                    openOpportunitiesCount: opps.length,
                    wonDealsCount: wonDeals.length,
                    lostDealsCount: lostDeals.length,
                    conversionRate,
                    newLeadsCount: leads.filter(l => l.status === 'New').length,
                    overdueFollowupsCount: overdueFollowups.length,
                    pendingApprovalsCount: pendingApprovals.length,
                    atRiskDealsCount: atRiskDeals.length,
                },
                teamReps,
                stageDistribution,
                revenueTrends,
                health: {
                    pipelineHealth: totalPipeline >= 100000 ? 'HEALTHY' : 'NEEDS_ATTENTION',
                    targetHealth: deptTarget.achievementPct >= 85 ? 'OPTIMAL' : 'GAP',
                    dealHealth: atRiskDeals.length === 0 ? 'CLEAN' : 'AT_RISK_ITEMS_DETECTED',
                    followupHealth: overdueFollowups.length === 0 ? 'CLEAN' : 'OVERDUE_ACTIONS_PRESENT',
                },
                aiHighlight: {
                    confidenceScore: 92,
                    title: 'Manager Intervention Recommended',
                    recommendation: 'Vance Refrigeration deal ($24,000) risk score elevated to 68/100 due to stagnant proposal stage. Rep Liam Cooper requires manager sponsor presence.',
                    supportingData: 'Stagnant Duration: 18d | Negative Sentiment Detected',
                    actionLabel: 'Schedule Executive Call',
                }
            }
        };
    }
    // 2. Leads Management
    static async getLeads(tenantId, department) {
        const data = memoryLeads.filter(l => l.organizationId === tenantId && l.department === department && !l.archived);
        return { success: true, count: data.length, data };
    }
    static async createLead(tenantId, department, leadData, actor) {
        const newLead = {
            id: `lead-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            name: leadData.name || 'New Prospect',
            company: leadData.company || 'Prospective Inc.',
            contactPerson: leadData.contactPerson || 'Lead Contact',
            email: leadData.email || 'lead@example.com',
            phone: leadData.phone || '+1 555-000-0000',
            source: leadData.source || 'Website Demo Request',
            owner: leadData.owner || 'Liam Cooper',
            ownerId: leadData.ownerId || 'u-liam',
            team: leadData.team || 'Alpha Velocity Squad',
            branch: leadData.branch || 'New York Metro Headquarters Branch',
            status: 'New',
            score: 75,
            scoreFactors: { budget: 20, need: 20, timeline: 15, engagement: 10, authority: 10 },
            createdDate: new Date().toISOString(),
            lastActivity: new Date().toISOString(),
            ...leadData,
        };
        memoryLeads.unshift(newLead);
        // Audit log
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: 'CREATE_LEAD',
            resource: 'Lead',
            resourceId: newLead.id,
            beforeState: 'None',
            afterState: `Created lead ${newLead.name} (${newLead.company})`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'LEAD_CREATED', department, payload: newLead });
        return { success: true, data: newLead };
    }
    static async assignLead(tenantId, department, leadId, assigneeName, assigneeId, actor) {
        const lead = memoryLeads.find(l => l.id === leadId && l.organizationId === tenantId && l.department === department);
        if (!lead)
            throw new Error('Lead not found or unauthorized.');
        const beforeState = `Owner: ${lead.owner}`;
        lead.owner = assigneeName;
        lead.ownerId = assigneeId;
        lead.lastActivity = new Date().toISOString();
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: 'ASSIGN_LEAD',
            resource: 'Lead',
            resourceId: lead.id,
            beforeState,
            afterState: `Owner: ${lead.owner}`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'LEAD_ASSIGNED', department, payload: lead });
        return { success: true, data: lead };
    }
    static async qualifyLead(tenantId, department, leadId, status, actor) {
        const lead = memoryLeads.find(l => l.id === leadId && l.organizationId === tenantId && l.department === department);
        if (!lead)
            throw new Error('Lead not found or unauthorized.');
        const beforeState = `Status: ${lead.status}`;
        lead.status = status;
        lead.lastActivity = new Date().toISOString();
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: 'QUALIFY_LEAD',
            resource: 'Lead',
            resourceId: lead.id,
            beforeState,
            afterState: `Status: ${lead.status}`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'LEAD_QUALIFIED', department, payload: lead });
        return { success: true, data: lead };
    }
    // 3. Opportunities
    static async getOpportunities(tenantId, department) {
        const data = memoryOpportunities.filter(o => o.organizationId === tenantId && o.department === department);
        return { success: true, count: data.length, data };
    }
    static async createOpportunity(tenantId, department, oppData, actor) {
        const newOpp = {
            id: `opp-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            name: oppData.name || 'New Enterprise Opportunity',
            customer: oppData.customer || 'Target Enterprise Client',
            customerId: oppData.customerId || `cust-${Date.now().toString(36)}`,
            owner: oppData.owner || 'Liam Cooper',
            ownerId: oppData.ownerId || 'u-liam',
            team: oppData.team || 'Alpha Velocity Squad',
            branch: oppData.branch || 'New York Metro Headquarters Branch',
            value: oppData.value || 50000,
            stage: oppData.stage || 'Discovery',
            probability: oppData.probability || 40,
            expectedClosingDate: oppData.expectedClosingDate || '2026-11-15',
            status: 'ACTIVE',
            lastActivity: new Date().toISOString(),
            nextAction: oppData.nextAction || 'Schedule Initial Discovery Call',
        };
        memoryOpportunities.unshift(newOpp);
        salesEventEmitter.emit('sales-update', { type: 'OPPORTUNITY_CREATED', department, payload: newOpp });
        return { success: true, data: newOpp };
    }
    static async updateOpportunityStage(tenantId, department, oppId, stage, actor) {
        const opp = memoryOpportunities.find(o => o.id === oppId && o.organizationId === tenantId && o.department === department);
        if (!opp)
            throw new Error('Opportunity not found or unauthorized.');
        const beforeState = `Stage: ${opp.stage}`;
        opp.stage = stage;
        opp.lastActivity = new Date().toISOString();
        if (stage === 'Closed Won') {
            opp.status = 'WON';
            opp.probability = 100;
        }
        else if (stage === 'Closed Lost') {
            opp.status = 'LOST';
            opp.probability = 0;
        }
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: 'UPDATE_OPPORTUNITY_STAGE',
            resource: 'Opportunity',
            resourceId: opp.id,
            beforeState,
            afterState: `Stage: ${opp.stage}`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'OPPORTUNITY_STAGE_UPDATED', department, payload: opp });
        return { success: true, data: opp };
    }
    // 4. Deals Management
    static async getDeals(tenantId, department) {
        const data = memoryDeals.filter(d => (!tenantId || d.organizationId === tenantId) && (!department || d.department === department));
        const coreDeals = crmDataCore.getDeals({ organizationId: tenantId });
        const localIds = new Set(data.map(d => d.id));
        const merged = [...data];
        for (const cd of coreDeals) {
            if (!localIds.has(cd.id)) {
                merged.push({
                    id: cd.id,
                    organizationId: cd.organizationId,
                    department: 'Enterprise Sales',
                    dealNumber: `DEAL-${cd.id.slice(-6).toUpperCase()}`,
                    title: cd.title,
                    customer: cd.customer,
                    customerId: cd.customerId,
                    owner: cd.ownerName,
                    ownerId: cd.ownerId,
                    team: 'Alpha Velocity Squad',
                    branch: 'New York Metro Headquarters Branch',
                    value: cd.value,
                    stage: cd.stage,
                    status: cd.status,
                    expectedClose: cd.expectedClose,
                    actualClose: cd.actualClose,
                    riskLevel: cd.riskLevel || 'LOW',
                    riskScore: cd.riskScore || 20,
                    products: ['Enterprise Platform'],
                    discountPct: 0,
                    activitiesCount: 3,
                });
            }
        }
        return { success: true, count: merged.length, data: merged };
    }
    static async createDeal(tenantId, department, dealData, actor) {
        const newDeal = {
            id: `deal-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            dealNumber: `DEAL-2026-${Math.floor(100 + Math.random() * 900)}`,
            title: dealData.title || 'New Commercial Deal',
            customer: dealData.customer || 'Enterprise Client',
            customerId: dealData.customerId || `cust-${Date.now().toString(36)}`,
            owner: dealData.owner || actor.name || 'Liam Cooper',
            ownerId: dealData.ownerId || actor.id || 'u-liam',
            team: dealData.team || 'Alpha Velocity Squad',
            branch: dealData.branch || 'New York Metro Headquarters Branch',
            value: dealData.value || 100000,
            stage: dealData.stage || 'Proposal',
            status: 'ACTIVE',
            expectedClose: dealData.expectedClose || '2026-12-31',
            riskScore: 20,
            riskLevel: 'LOW',
            products: dealData.products || ['Enterprise CRM Suite'],
            discountPct: dealData.discountPct || 0,
            activitiesCount: 1,
            ...dealData,
        };
        memoryDeals.unshift(newDeal);
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: 'CREATE_DEAL',
            resource: 'Deal',
            resourceId: newDeal.id,
            beforeState: 'None',
            afterState: `Created deal ${newDeal.title} ($${newDeal.value})`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'DEAL_CREATED', department, payload: newDeal });
        return { success: true, data: newDeal };
    }
    static async updateDealStage(tenantId, department, dealId, stage, actor) {
        const deal = memoryDeals.find(d => d.id === dealId && d.organizationId === tenantId && d.department === department);
        if (deal) {
            const beforeState = `Stage: ${deal.stage}`;
            deal.stage = stage;
            if (stage === 'Closed Won') {
                deal.status = 'WON';
                deal.actualClose = new Date().toISOString().split('T')[0];
            }
            else if (stage === 'Closed Lost') {
                deal.status = 'LOST';
            }
            memoryAudits.unshift({
                id: `aud-${Date.now().toString(36)}`,
                organizationId: tenantId,
                department,
                timestamp: new Date().toISOString(),
                actor: `${actor.name} (${actor.role})`,
                action: 'UPDATE_DEAL_STAGE',
                resource: 'Deal',
                resourceId: deal.id,
                beforeState,
                afterState: `Stage: ${deal.stage}, Status: ${deal.status}`,
                result: 'SUCCESS',
                ipAddress: '127.0.0.1',
            });
        }
        // Sync to authoritative crmDataCore
        crmDataCore.updateDealStage(dealId, stage, {
            id: actor.id || 'user-sales-mgr',
            name: actor.name || 'David Kim',
            role: actor.role || 'Sales Manager',
        });
        salesEventEmitter.emit('sales-update', { type: 'DEAL_STAGE_UPDATED', department, payload: deal || { id: dealId, stage } });
        return { success: true, data: deal || { id: dealId, stage } };
    }
    // 5. Customers & Customer 360
    static async getCustomers(tenantId, department) {
        const coreCustomers = crmDataCore.getCustomers();
        const mappedCore = coreCustomers.map(c => ({
            id: c.id,
            organizationId: c.organizationId,
            department: 'Enterprise Sales',
            name: c.ownerName,
            company: c.name,
            email: c.email,
            phone: c.phone,
            domain: c.website.replace('https://', ''),
            tier: (c.tier === 'Tier 1' ? 'ENTERPRISE' : 'MID_MARKET'),
            arr: c.annualRevenue,
            health: (c.healthStatus === 'HEALTHY' ? 'HEALTHY' : c.healthStatus === 'NEEDS_ATTENTION' ? 'ATTENTION' : 'AT_RISK'),
            assignedRep: c.ownerName,
            assignedTeam: 'Alpha Velocity Squad',
            activeDealsCount: c.openOrdersCount,
            openTicketsCount: c.openTicketsCount,
            totalRevenue: c.totalContractValue,
            industry: c.industry,
            createdAt: c.createdAt,
        }));
        const combined = [...mappedCore];
        for (const mem of memoryCustomers) {
            if (!combined.some(c => c.id === mem.id || c?.company?.toLowerCase() === mem?.company?.toLowerCase())) {
                combined.push(mem);
            }
        }
        return { success: true, count: combined.length, data: combined };
    }
    static async getCustomer360(tenantId, department, customerId) {
        let customer = memoryCustomers.find(c => c.id === customerId);
        const coreCust = crmDataCore.getCustomerById(customerId);
        if (!customer && coreCust) {
            customer = {
                id: coreCust.id,
                organizationId: tenantId,
                department,
                name: coreCust.ownerName,
                company: coreCust.name,
                email: coreCust.email,
                phone: coreCust.phone,
                domain: coreCust.website.replace('https://', ''),
                tier: (coreCust.tier === 'Tier 1' ? 'ENTERPRISE' : 'MID_MARKET'),
                arr: coreCust.annualRevenue,
                health: (coreCust.healthStatus === 'HEALTHY' ? 'HEALTHY' : 'ATTENTION'),
                assignedRep: coreCust.ownerName,
                assignedTeam: 'Alpha Velocity Squad',
                activeDealsCount: coreCust.openOrdersCount,
                openTicketsCount: coreCust.openTicketsCount,
                totalRevenue: coreCust.totalContractValue,
                industry: coreCust.industry,
                createdAt: coreCust.createdAt,
            };
        }
        if (!customer) {
            customer = memoryCustomers[0] || {
                id: customerId || 'cust-apex',
                organizationId: tenantId,
                department,
                name: 'David Chen',
                company: 'Apex Cloud Systems Inc.',
                email: 'dchen@apexcloud.io',
                phone: '+1 (555) 234-8901',
                domain: 'apexcloud.io',
                tier: 'ENTERPRISE',
                arr: 148000,
                health: 'HEALTHY',
                assignedRep: 'Liam Cooper',
                assignedTeam: 'Alpha Velocity Squad',
                activeDealsCount: 1,
                openTicketsCount: 0,
                totalRevenue: 296000,
                industry: 'Technology & Cloud Infrastructure',
                createdAt: '2026-01-15T08:00:00Z',
            };
        }
        const companyKeyword = customer?.company?.toLowerCase().split(' ')[0];
        const leads = crmDataCore.getLeads().filter(l => l?.company?.toLowerCase().includes(companyKeyword));
        const opps = memoryOpportunities.filter(o => o.customerId === customer.id || o?.customer?.toLowerCase().includes(companyKeyword));
        const deals = crmDataCore.getDeals().filter(d => d.customerId === customer.id || d?.customer?.toLowerCase().includes(companyKeyword));
        const quotations = memoryQuotations.filter(q => q.customerId === customer.id || q?.customer?.toLowerCase().includes(companyKeyword));
        const coreOrders = crmDataCore.getOrders({ accountId: customer.id });
        const coreTickets = crmDataCore.getTickets({ accountId: customer.id });
        const coreTimeline = crmDataCore.getTimelineEvents(customer.id);
        return {
            success: true,
            data: {
                customer,
                sales: {
                    leads: leads.length > 0 ? leads : memoryLeads.filter(l => l?.company?.toLowerCase().includes(companyKeyword)),
                    opportunities: opps,
                    deals: deals.length > 0 ? deals : memoryDeals.filter(d => d.customerId === customer.id),
                    quotations,
                    totalRevenue: customer.totalRevenue || (customer.arr * 2),
                },
                interactions: [
                    { id: 'int-1', type: 'MEETING', title: 'Executive Alignment Touchpoint', description: 'Met with client leadership to align roadmap.', timestamp: '2026-09-24T14:00:00Z', actor: customer.assignedRep },
                    { id: 'int-2', type: 'CALL', title: 'Technical Architecture Inquiry', description: 'Discussed API throughput and SLA guarantees.', timestamp: '2026-09-18T10:30:00Z', actor: customer.assignedRep },
                ],
                purchases: coreOrders.map(o => ({
                    id: o.id,
                    orderNumber: o.orderNumber,
                    date: o.orderDate,
                    amount: o.totalAmount,
                    itemsCount: o.quantityTotal,
                    status: (o.status === 'Fulfilled' ? 'COMPLETED' : 'PROCESSING'),
                })),
                tickets: coreTickets.map(t => ({
                    id: t.id,
                    title: t.subject,
                    priority: (t.priority === 'Urgent' ? 'CRITICAL' : t.priority.toUpperCase()),
                    status: (t.status === 'Open' ? 'OPEN' : t.status === 'Resolved' ? 'RESOLVED' : 'IN_PROGRESS'),
                    createdAt: t.createdDate.split('T')[0],
                    slaHoursRemaining: 18,
                })),
                documents: [
                    { id: 'doc-01', title: 'Master Services Agreement (MSA)', type: 'CONTRACT', size: '2.4 MB', uploadedAt: '2026-01-10' },
                    { id: 'doc-02', title: 'Mutual Non-Disclosure Agreement (NDA)', type: 'NDA', size: '480 KB', uploadedAt: '2026-01-05' },
                ],
                communications: [
                    { id: 'comm-01', channel: 'EMAIL', subject: 'Updated Platform Licensing Matrix', sender: customer.email, timestamp: '2026-09-25T11:20:00Z', preview: 'Hi team, review the proposed licensing terms...' },
                ],
                timeline: coreTimeline.map(tl => ({
                    id: tl.id,
                    date: tl.timestamp.split('T')[0],
                    action: tl.title,
                    actor: tl.actor,
                    category: tl.type,
                })),
            }
        };
    }
    // 6. Sales Team Management
    static async getTeams(tenantId, department) {
        const data = memoryTeams.filter(t => t.organizationId === tenantId && t.department === department);
        return { success: true, count: data.length, data };
    }
    static async updateRepAvailability(tenantId, department, repId, availability, actor) {
        let repFound = null;
        for (const team of memoryTeams) {
            if (team.organizationId === tenantId && team.department === department) {
                const r = team.reps.find(x => x.id === repId);
                if (r) {
                    r.availability = availability;
                    repFound = r;
                    break;
                }
            }
        }
        if (!repFound)
            throw new Error('Representative not found.');
        salesEventEmitter.emit('sales-update', { type: 'REP_AVAILABILITY_UPDATED', department, payload: repFound });
        return { success: true, data: repFound };
    }
    // 7. Target Management
    static async getTargets(tenantId, department) {
        const data = memoryTargets.filter(t => t.organizationId === tenantId && t.department === department);
        return { success: true, count: data.length, data };
    }
    static async createTarget(tenantId, department, targetData, actor) {
        const newTarget = {
            id: `tgt-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            tier: targetData.tier || 'INDIVIDUAL',
            entityId: targetData.entityId || 'u-liam',
            entityName: targetData.entityName || 'Sales Representative',
            period: targetData.period || 'MONTHLY',
            targetAmount: targetData.targetAmount || 100000,
            achievedAmount: targetData.achievedAmount || 0,
            remainingAmount: Math.max(0, (targetData.targetAmount || 100000) - (targetData.achievedAmount || 0)),
            achievementPct: targetData.targetAmount ? Math.round(((targetData.achievedAmount || 0) / targetData.targetAmount) * 100) : 0,
            status: 'ON_TRACK',
            currency: 'USD',
            updatedAt: new Date().toISOString(),
        };
        memoryTargets.unshift(newTarget);
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: 'CREATE_TARGET',
            resource: 'Target',
            resourceId: newTarget.id,
            beforeState: 'None',
            afterState: `Target: $${newTarget.targetAmount} for ${newTarget.entityName}`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'TARGET_CREATED', department, payload: newTarget });
        return { success: true, data: newTarget };
    }
    // 8. Pipeline Management & Bottleneck Detection
    static async getPipeline(tenantId, department) {
        const deals = memoryDeals.filter(d => d.organizationId === tenantId && d.department === department);
        const stages = ['Discovery', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'];
        const stageAnalysis = stages.map(stageName => {
            const stageDeals = deals.filter(d => d.stage === stageName);
            const totalValue = stageDeals.reduce((sum, d) => sum + d.value, 0);
            const isBottleneck = stageName === 'Proposal' && stageDeals.some(d => d.riskScore > 50);
            return {
                stage: stageName,
                count: stageDeals.length,
                totalValue,
                bottleneckRisk: isBottleneck ? 'HIGH' : 'NORMAL',
                agingDaysAverage: stageName === 'Proposal' ? 18 : 6,
                deals: stageDeals,
            };
        });
        return {
            success: true,
            data: {
                stages: stageAnalysis,
                totalPipelineValue: deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + d.value, 0),
                bottlenecks: [
                    {
                        stage: 'Proposal',
                        riskCount: 1,
                        description: 'Vance Refrigeration deal ($24,000) stagnant for 18 days without executive movement.',
                        recommendation: 'David Kim executive sponsor attendance required.',
                    }
                ]
            }
        };
    }
    // 9. Performance Management
    static async getPerformance(tenantId, department) {
        const teams = memoryTeams.filter(t => t.organizationId === tenantId && t.department === department);
        const repsPerformance = teams.flatMap(t => t.reps.map(r => ({
            ...r,
            teamName: t.name,
            branch: t.branch,
            conversionRate: r.activeDeals > 0 ? 33 : 0,
            averageDealValue: r.activeDeals > 0 ? Math.round(r.pipelineManaged / r.activeDeals) : 0,
        })));
        return {
            success: true,
            data: {
                teams,
                reps: repsPerformance,
                comparison: {
                    topRep: 'Liam Cooper',
                    topTeam: 'Alpha Velocity Squad',
                    totalCapacityUtilizationPct: 82,
                }
            }
        };
    }
    // 10. Approval Management
    static async getApprovals(tenantId, department) {
        const data = memoryApprovals.filter(a => a.organizationId === tenantId && a.department === department);
        return { success: true, count: data.length, data };
    }
    static async actionApproval(tenantId, department, approvalId, action, decisionNote, actor) {
        const approval = memoryApprovals.find(a => a.id === approvalId && a.organizationId === tenantId && a.department === department);
        if (!approval)
            throw new Error('Approval request not found or unauthorized.');
        const beforeState = `Status: ${approval.status}`;
        approval.status = action === 'APPROVE' ? 'APPROVED' : (action === 'REJECT' ? 'REJECTED' : (action === 'RETURN' ? 'RETURNED' : 'ESCALATED'));
        approval.actionedAt = new Date().toISOString();
        approval.actionedBy = actor.name;
        approval.decisionNote = decisionNote;
        memoryAudits.unshift({
            id: `aud-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            timestamp: new Date().toISOString(),
            actor: `${actor.name} (${actor.role})`,
            action: `APPROVAL_${action}`,
            resource: 'Approval',
            resourceId: approval.id,
            beforeState,
            afterState: `Status: ${approval.status}, Note: ${decisionNote}`,
            result: 'SUCCESS',
            ipAddress: '127.0.0.1',
        });
        salesEventEmitter.emit('sales-update', { type: 'APPROVAL_ACTIONED', department, payload: approval });
        return { success: true, data: approval };
    }
    // 11. Quotations Management
    static async getQuotations(tenantId, department) {
        const data = memoryQuotations.filter(q => q.organizationId === tenantId && q.department === department);
        return { success: true, count: data.length, data };
    }
    static async createQuotation(tenantId, department, qData, actor) {
        const newQuote = {
            id: `quot-${Date.now().toString(36)}`,
            organizationId: tenantId,
            department,
            quotationNumber: `QT-2026-${Math.floor(100 + Math.random() * 900)}`,
            customer: qData.customer || 'Target Enterprise Client',
            customerId: qData.customerId || `cust-${Date.now().toString(36)}`,
            opportunityId: qData.opportunityId,
            opportunityName: qData.opportunityName,
            items: qData.items || [
                { id: 'item-1', product: 'Enterprise CRM Core', quantity: 50, unitPrice: 720, discountPct: 5, total: 34200 }
            ],
            subtotal: qData.subtotal || 36000,
            discountTotal: qData.discountTotal || 1800,
            taxTotal: 0,
            totalAmount: qData.totalAmount || 34200,
            validityDate: qData.validityDate || '2026-11-30',
            status: 'DRAFT',
            owner: actor.name,
            createdAt: new Date().toISOString(),
        };
        memoryQuotations.unshift(newQuote);
        salesEventEmitter.emit('sales-update', { type: 'QUOTATION_CREATED', department, payload: newQuote });
        return { success: true, data: newQuote };
    }
    static async updateQuotationDiscount(tenantId, department, quoteId, discountPct) {
        const quote = memoryQuotations.find(q => q.id === quoteId && q.organizationId === tenantId);
        if (!quote)
            throw new Error('Quotation not found.');
        quote.items = (quote.items || []).map(item => {
            const itemSubtotal = item.unitPrice * item.quantity;
            const itemDiscount = Math.round(itemSubtotal * (discountPct / 100));
            return {
                ...item,
                discountPct,
                total: itemSubtotal - itemDiscount
            };
        });
        quote.subtotal = quote.items.reduce((acc, item) => acc + (item.unitPrice * item.quantity), 0);
        quote.discountTotal = Math.round(quote.subtotal * (discountPct / 100));
        quote.taxTotal = Math.round((quote.subtotal - quote.discountTotal) * 0.18);
        quote.totalAmount = quote.subtotal - quote.discountTotal + quote.taxTotal;
        quote.status = 'REVISED';
        salesEventEmitter.emit('sales-update', { type: 'QUOTATION_UPDATED', department, payload: quote });
        return { success: true, data: quote };
    }
    // 12. Follow-ups Management
    static async getFollowups(tenantId, department) {
        const data = memoryFollowups.filter(f => f.organizationId === tenantId && f.department === department);
        return { success: true, count: data.length, data };
    }
    static async completeFollowup(tenantId, department, followupId, actor) {
        const item = memoryFollowups.find(f => f.id === followupId && f.organizationId === tenantId && f.department === department);
        if (!item)
            throw new Error('Follow-up record not found or unauthorized.');
        item.status = 'COMPLETED';
        salesEventEmitter.emit('sales-update', { type: 'FOLLOWUP_COMPLETED', department, payload: item });
        return { success: true, data: item };
    }
    // 13. Reports & Analytics
    static async getReports(tenantId, department, period = '30d') {
        const deals = memoryDeals.filter(d => d.organizationId === tenantId && d.department === department);
        const leads = memoryLeads.filter(l => l.organizationId === tenantId && l.department === department);
        return {
            success: true,
            data: {
                period,
                summary: {
                    totalPipelineGenerated: 110400,
                    totalRevenueClosed: 98640,
                    winRatePct: 75,
                    avgSalesCycleDays: 22,
                    leadToOpportunityConversionPct: 60,
                },
                timeSeries: [
                    { date: '2026-09-01', revenue: 24000, pipeline: 85000 },
                    { date: '2026-09-08', revenue: 48000, pipeline: 92000 },
                    { date: '2026-09-15', revenue: 98640, pipeline: 104000 },
                    { date: '2026-09-22', revenue: 98640, pipeline: 110400 },
                ],
                repPerformance: [
                    { name: 'Liam Cooper', revenue: 0, pipeline: 110400, quotaPct: 91 },
                    { name: 'Alex Vance', revenue: 98640, pipeline: 0, quotaPct: 98 },
                    { name: 'Sarah Jenkins', revenue: 0, pipeline: 84000, quotaPct: 88 },
                ]
            }
        };
    }
    // 14. Forecasting & Variance
    static async getForecasting(tenantId, department) {
        const deals = memoryDeals.filter(d => d.organizationId === tenantId && d.department === department);
        const totalPipeline = deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + d.value, 0);
        const committedRevenue = deals.filter(d => d.stage === 'Negotiation').reduce((sum, d) => sum + (d.value * 0.85), 0);
        const actualRevenue = deals.filter(d => d.status === 'WON').reduce((sum, d) => sum + d.value, 0);
        return {
            success: true,
            data: {
                period: 'Q3 2026',
                targetRevenue: 280000,
                actualRevenue,
                forecastRevenue: Math.round(actualRevenue + committedRevenue),
                pipelineValue: totalPipeline,
                varianceAmount: 29000,
                confidencePct: 92.4,
                confidenceMethodology: 'Weighted stage probability + historical win rate + AI risk penalty',
                breakdowns: {
                    teams: [
                        { team: 'Alpha Velocity Squad', forecast: 207840, target: 220000, achievementPct: 94.5 },
                        { team: 'Enterprise Squad', forecast: 145350, target: 160000, achievementPct: 90.8 }
                    ],
                    reps: [
                        { rep: 'Liam Cooper', forecast: 109200, target: 120000, confidence: 91 },
                        { rep: 'Alex Vance', forecast: 98640, target: 100000, confidence: 98 },
                        { rep: 'Sarah Jenkins', forecast: 83600, target: 95000, confidence: 88 }
                    ]
                }
            }
        };
    }
    // 15. Escalations Management
    static async getEscalations(tenantId, department) {
        const data = memoryEscalations.filter(e => e.organizationId === tenantId && e.department === department);
        return { success: true, count: data.length, data };
    }
    static async resolveEscalation(tenantId, department, escId, actor) {
        const esc = memoryEscalations.find(e => e.id === escId && e.organizationId === tenantId && e.department === department);
        if (!esc)
            throw new Error('Escalation record not found or unauthorized.');
        esc.status = 'RESOLVED';
        esc.comments.push({
            id: `c-${Date.now().toString(36)}`,
            author: `${actor.name} (${actor.role})`,
            text: 'Marked resolved following executive intervention.',
            timestamp: new Date().toISOString(),
        });
        salesEventEmitter.emit('sales-update', { type: 'ESCALATION_RESOLVED', department, payload: esc });
        return { success: true, data: esc };
    }
    // 16. Notifications Center
    static async getNotifications(tenantId, department) {
        const data = memoryNotifications.filter(n => n.organizationId === tenantId && n.department === department);
        return { success: true, count: data.length, unreadCount: data.filter(n => !n.read).length, data };
    }
    static async markNotificationRead(tenantId, department, notifId) {
        const notif = memoryNotifications.find(n => n.id === notifId && n.organizationId === tenantId && n.department === department);
        if (!notif)
            throw new Error('Notification not found.');
        notif.read = true;
        return { success: true, data: notif };
    }
    static async markAllNotificationsRead(tenantId, department) {
        memoryNotifications.forEach(n => {
            if (n.organizationId === tenantId && n.department === department) {
                n.read = true;
            }
        });
        return { success: true, message: 'All notifications marked as read.' };
    }
    // 17. AI Sales Insights
    static async getAIInsights(tenantId, department) {
        return {
            success: true,
            data: {
                leadScores: [
                    {
                        leadId: 'lead-001',
                        name: 'Apex Cloud Systems',
                        score: 92,
                        factors: { budget: 28, need: 24, timeline: 18, engagement: 14, authority: 8 },
                        explanation: 'Strong budget qualification and C-level sponsorship confirmed.',
                        recommendedAction: 'Finalize multi-year quote with 10% prepayment discount.',
                    },
                    {
                        leadId: 'lead-002',
                        name: 'FinTech Velocity Inc.',
                        score: 84,
                        factors: { budget: 25, need: 22, timeline: 16, engagement: 12, authority: 9 },
                        explanation: 'High urgency for AI compliance copilot before regulatory audit in Q4.',
                        recommendedAction: 'Schedule technical security architecture review.',
                    }
                ],
                dealRisks: [
                    {
                        dealId: 'deal-002',
                        title: 'Vance Refrigeration Omnichannel Deployment',
                        customer: 'Vance Refrigeration',
                        value: 24000,
                        riskScore: 68,
                        riskLevel: 'HIGH',
                        reasons: ['Stagnant in Proposal stage for 18 days', 'Decision-maker response latency > 7 days'],
                        signals: 'Stagnant Duration: 18d | Negative Sentiment Detected',
                        recommendedAction: 'Manager Intervention Recommended: David Kim sponsor call with Bob Vance.',
                    }
                ],
                churnSignals: [
                    {
                        customerId: 'cust-cloud',
                        name: 'Cloud Dynamics Inc',
                        arr: 98640,
                        signal: 'Support Ticket Inactivity with Low Admin Login Velocity',
                        reason: 'Monthly active user count dropped by 22% over past 45 days.',
                        engagementTrend: 'DECLINING',
                        recommendedAction: 'Initiate Customer Success QBR and review roadmap feature adoption.',
                    }
                ],
                nextBestActions: [
                    {
                        id: 'nba-01',
                        type: 'EXECUTIVE_CALL',
                        title: 'Intervene on Vance Refrigeration Opportunity',
                        reason: 'High deal-risk detected; 18 days without executive response.',
                        priority: 'CRITICAL',
                        relatedRecord: 'DEAL-2026-002',
                        generatedAt: new Date().toISOString(),
                    },
                    {
                        id: 'nba-02',
                        type: 'DISCOUNT_APPROVAL',
                        title: 'Review 15% Exception for Apex Cloud Systems',
                        reason: 'Required to close $86,400 contract before month-end quota deadline.',
                        priority: 'HIGH',
                        relatedRecord: 'QT-2026-081',
                        generatedAt: new Date().toISOString(),
                    }
                ]
            }
        };
    }
    // 18. Permissions Matrix
    static async getPermissions(tenantId, department) {
        return {
            success: true,
            data: {
                role: 'Sales Manager',
                department: 'Enterprise Sales',
                matrix: [
                    { resource: 'Sales Dashboard', view: true, create: true, edit: true, delete: false, export: true },
                    { resource: 'Leads', view: true, create: true, edit: true, delete: false, export: true, assign: true },
                    { resource: 'Opportunities', view: true, create: true, edit: true, delete: false, export: true, assign: true },
                    { resource: 'Deals', view: true, create: true, edit: true, delete: false, export: true, close: true },
                    { resource: 'Customers & 360', view: true, create: true, edit: true, delete: false, export: true },
                    { resource: 'Teams & Quotas', view: true, create: true, edit: true, delete: false, export: true },
                    { resource: 'Targets', view: true, create: true, edit: true, delete: false, export: true },
                    { resource: 'Pipeline Control', view: true, create: true, edit: true, delete: false, export: true },
                    { resource: 'Approvals & Governance', view: true, create: false, edit: true, delete: false, approve: true },
                    { resource: 'Quotations', view: true, create: true, edit: true, delete: false, approve: true },
                    { resource: 'Escalations', view: true, create: true, edit: true, delete: false, resolve: true },
                    { resource: 'AI Sales Insights', view: true, create: false, edit: false, delete: false, execute: true },
                    { resource: 'Audit Trail', view: true, create: false, edit: false, delete: false, export: true },
                ]
            }
        };
    }
    // 19. Activity Stream
    static async getActivities(tenantId, department) {
        const data = memoryActivities.filter(a => a.organizationId === tenantId && a.department === department);
        return { success: true, count: data.length, data };
    }
    // 20. Audit Trail
    static async getAudit(tenantId, department) {
        const data = memoryAudits.filter(a => a.organizationId === tenantId && a.department === department);
        return { success: true, count: data.length, data };
    }
}
