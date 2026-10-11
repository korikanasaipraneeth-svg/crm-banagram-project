import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
// Real-Time Event Emitter for Team Lead SSE updates
export const teamEventEmitter = new EventEmitter();
teamEventEmitter.setMaxListeners(100);
// ==============================================================================
// In-Memory Seed State for Alpha Velocity Team
// ==============================================================================
let memorySquadMembers = [
    {
        id: 'u-liam',
        name: 'Liam Cooper',
        role: 'Sales Executive',
        email: 'liam.c@acme.com',
        status: 'Active Now',
        callsToday: 22,
        callsTarget: 25,
        meetings: 4,
        tasksPending: 2,
        performancePct: 91,
        activeDealsCount: 5,
        activeLeadsCount: 9,
    },
    {
        id: 'u-8',
        name: 'Nisha Patel',
        role: 'BDE (Outreach)',
        email: 'nisha.p@acme.com',
        status: 'On Call',
        callsToday: 25,
        callsTarget: 25,
        meetings: 3,
        tasksPending: 1,
        performancePct: 96,
        activeDealsCount: 3,
        activeLeadsCount: 11,
    },
];
let memorySquadTasks = [
    {
        id: 'task-101',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'FinTech Velocity Inc. - Custom RFP Pricing Review',
        description: 'Prepare multi-year subscription tier proposal with 12% enterprise tier pricing structure.',
        assignedTo: 'Liam Cooper',
        assignedToId: 'u-liam',
        priority: 'Critical',
        status: 'In Progress',
        dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        category: 'Quotation Review',
        dealRelated: 'Enterprise CRM Migration & AI Rollout',
        checklist: [
            { id: 'chk-1', text: 'Confirm user seat tier counts (450 seats)', completed: true },
            { id: 'chk-2', text: 'Verify multi-region latency SLA commitment', completed: true },
            { id: 'chk-3', text: 'Obtain Team Lead discount sign-off', completed: false }
        ],
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'task-102',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Apex Cloud Systems - Executive Demo Deck Preparation',
        description: 'Align product demo slides with customer security architect questions regarding SOC2 Type II.',
        assignedTo: 'Liam Cooper',
        assignedToId: 'u-liam',
        priority: 'High',
        status: 'Pending',
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
        category: 'Demo Preparation',
        dealRelated: 'Global Omnichannel Support & RAG License',
        checklist: [
            { id: 'chk-4', text: 'Review compliance appendix', completed: true },
            { id: 'chk-5', text: 'Rehearse live latency benchmark demo', completed: false }
        ],
        createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'task-103',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Outbound Cold Prospecting - Healthcare Tech Sector',
        description: 'Execute targeted outreach cadence to 15 chief medical information officers across North America.',
        assignedTo: 'Nisha Patel',
        assignedToId: 'u-8',
        priority: 'Medium',
        status: 'In Progress',
        dueDate: new Date().toISOString().split('T')[0],
        category: 'Outreach Sprint',
        checklist: [
            { id: 'chk-6', text: 'Personalize email cadence intros', completed: true },
            { id: 'chk-7', text: 'Log 25 phone discovery touches', completed: true },
            { id: 'chk-8', text: 'Book 2 qualification calls', completed: false }
        ],
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'task-104',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'BioHealth Labs - Overdue Contract Redline Follow-up',
        description: 'Reach out to legal team regarding indemnity clauses in annual enterprise cloud agreement.',
        assignedTo: 'Liam Cooper',
        assignedToId: 'u-liam',
        priority: 'Critical',
        status: 'Overdue',
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        category: 'Contract Followup',
        dealRelated: 'BioHealth Analytics Suite',
        checklist: [
            { id: 'chk-9', text: 'Follow up with legal counsel Elena', completed: true },
            { id: 'chk-10', text: 'Coordinate joint call with Sales Manager David Kim', completed: false }
        ],
        createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'task-105',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Weekly Cadence Hygiene & CRM Stage Audits',
        description: 'Verify all call logs, meeting notes, and expected close dates are up to date before weekly standup.',
        assignedTo: 'Sarah Jenkins',
        assignedToId: 'u-sarah',
        priority: 'Medium',
        status: 'Completed',
        dueDate: new Date().toISOString().split('T')[0],
        category: 'Follow-up',
        checklist: [
            { id: 'chk-11', text: 'Audit Liam pipeline timestamps', completed: true },
            { id: 'chk-12', text: 'Audit Nisha outbound qualification notes', completed: true }
        ],
        createdAt: new Date(Date.now() - 3600000 * 30).toISOString(),
        updatedAt: new Date().toISOString(),
    }
];
let memorySquadLeads = [
    {
        id: 'lead-av-1',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        company: 'FinTech Velocity Inc.',
        contactPerson: 'Elena Rostova',
        email: 'erostova@fintechvel.com',
        phone: '+1 (555) 902-3341',
        source: 'Inbound Webform',
        status: 'Negotiation',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        score: 94,
        estimatedValue: 148000,
        lastContact: 'Today, 11:30 AM',
        nextAction: 'Finalize multi-region SLA appendix',
        createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    },
    {
        id: 'lead-av-2',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        company: 'Apex Cloud Systems',
        contactPerson: 'David Chen',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        source: 'Executive Referral',
        status: 'Proposal',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        score: 92,
        estimatedValue: 86000,
        lastContact: 'Yesterday, 3:45 PM',
        nextAction: 'Deliver technical security architecture slide',
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    },
    {
        id: 'lead-av-3',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        company: 'Quantum Logistics Global',
        contactPerson: 'Marcus Thorne',
        email: 'm.thorne@quantumlog.com',
        phone: '+1 (555) 781-9922',
        source: 'Outbound Cold Email',
        status: 'Qualified',
        assignedRep: 'Nisha Patel',
        assignedRepId: 'u-8',
        score: 87,
        estimatedValue: 65000,
        lastContact: 'Today, 2:15 PM',
        nextAction: 'Schedule product demo with VP Supply Chain',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
        id: 'lead-av-4',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        company: 'BioHealth Labs',
        contactPerson: 'Dr. Aris Thorne',
        email: 'athorne@biohealthlabs.org',
        phone: '+1 (555) 412-0089',
        source: 'Webinar Attendee',
        status: 'Contacted',
        assignedRep: 'Nisha Patel',
        assignedRepId: 'u-8',
        score: 79,
        estimatedValue: 52000,
        lastContact: 'Today, 9:20 AM',
        nextAction: 'Send compliance whitepaper and follow up by phone',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
        id: 'lead-av-5',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        company: 'Vanguard Retail Tech',
        contactPerson: 'Claire Bennett',
        email: 'cbennett@vanguardrt.com',
        phone: '+1 (555) 673-8812',
        source: 'Inbound Chatbot',
        status: 'New',
        assignedRep: 'Nisha Patel',
        assignedRepId: 'u-8',
        score: 82,
        estimatedValue: 48000,
        lastContact: 'Today, 1:00 PM',
        nextAction: 'Initial discovery qualification call',
        createdAt: new Date().toISOString(),
    }
];
let memorySquadDeals = [
    {
        id: 'deal-av-1',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Enterprise CRM Migration & AI Rollout',
        customer: 'FinTech Velocity Inc.',
        value: 148000,
        stage: 'Negotiation',
        probability: 85,
        expectedClose: '2026-10-31',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        health: 'HEALTHY',
        riskScore: 8,
        daysInStage: 6,
    },
    {
        id: 'deal-av-2',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Global Omnichannel Support & RAG License',
        customer: 'Apex Cloud Systems',
        value: 86000,
        stage: 'Proposal',
        probability: 70,
        expectedClose: '2026-11-15',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        health: 'NEEDS_ATTENTION',
        riskScore: 18,
        daysInStage: 12,
    },
    {
        id: 'deal-av-3',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Fleet Tracking & Telemetry Intelligence',
        customer: 'Quantum Logistics Global',
        value: 65000,
        stage: 'Discovery',
        probability: 50,
        expectedClose: '2026-11-30',
        assignedRep: 'Nisha Patel',
        assignedRepId: 'u-8',
        health: 'HEALTHY',
        riskScore: 10,
        daysInStage: 4,
    }
];
let memorySquadFollowups = [
    {
        id: 'flw-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        customerName: 'FinTech Velocity Inc.',
        contactPerson: 'Elena Rostova',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        dueDate: new Date().toISOString().split('T')[0],
        status: 'Due Today',
        priority: 'High',
        channel: 'Phone',
        objective: 'Finalize enterprise master services agreement review',
        notes: 'Elena confirmed CFO approval is conditional on 24/7 SLA inclusion.',
        lastTouchDate: 'Yesterday',
    },
    {
        id: 'flw-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        customerName: 'Apex Cloud Systems',
        contactPerson: 'David Chen',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        dueDate: new Date().toISOString().split('T')[0],
        status: 'Due Today',
        priority: 'High',
        channel: 'Video Call',
        objective: 'Present technical architecture & security controls',
        notes: 'Invite Sales Manager David Kim if pricing questions arise.',
        lastTouchDate: '2 days ago',
    },
    {
        id: 'flw-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        customerName: 'Quantum Logistics Global',
        contactPerson: 'Marcus Thorne',
        assignedRep: 'Nisha Patel',
        assignedRepId: 'u-8',
        dueDate: new Date().toISOString().split('T')[0],
        status: 'Due Today',
        priority: 'Medium',
        channel: 'Email',
        objective: 'Send customized pricing sheet and product roadmap deck',
        notes: 'Show interest in AI predictive maintenance module.',
        lastTouchDate: 'Today',
    },
    {
        id: 'flw-04',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        customerName: 'Vanguard Retail Tech',
        contactPerson: 'Claire Bennett',
        assignedRep: 'Nisha Patel',
        assignedRepId: 'u-8',
        dueDate: new Date().toISOString().split('T')[0],
        status: 'Due Today',
        priority: 'Medium',
        channel: 'Phone',
        objective: 'Follow up on inbound inquiry and verify technical requirements',
        notes: 'Looking to replace legacy CRM before Q4 peak season.',
        lastTouchDate: 'Today',
    },
    {
        id: 'flw-05',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        customerName: 'BioHealth Labs',
        contactPerson: 'Dr. Aris Thorne',
        assignedRep: 'Liam Cooper',
        assignedRepId: 'u-liam',
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        status: 'Overdue',
        priority: 'High',
        channel: 'Phone',
        objective: 'Urgent redline review - contract stalled for 48 hours',
        notes: 'Bottleneck identified in legal indemnity clause. Needs workload rebalancing or escalation.',
        lastTouchDate: '3 days ago',
    }
];
let memorySquadEscalations = [
    {
        id: 'esc-001',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        type: 'Deal Resistance',
        title: 'Apex Cloud Systems - Enterprise Discount & Executive SLA Escalation',
        description: 'Prospect requesting 15% pricing concession and custom SLA guarantee exceeding Team Lead discretionary thresholds ($86,000 deal value). Requesting Sales Manager David Kim intervention.',
        dealOrAccountId: 'deal-av-2',
        dealTitle: 'Global Omnichannel Support & RAG License',
        dealValue: 86000,
        submittedBy: 'Sarah Jenkins (Team Lead)',
        escalatedTo: 'David Kim (sales.mgr@acme.com)',
        priority: 'High',
        status: 'Pending Review',
        resolutionNotes: 'Awaiting review in Sales Manager Executive Queue',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        updatedAt: new Date().toISOString(),
    }
];
let memorySquadApprovals = [
    {
        id: 'appr-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        type: 'Special Discount',
        requesterName: 'Liam Cooper',
        requesterId: 'u-liam',
        title: '10% Discount Request - FinTech Velocity Inc.',
        details: 'Customer is committing to 24-month upfront payment if we grant 10% volume license reduction ($14,800 savings). Within Team Lead sign-off limits.',
        amountOrDays: '$14,800 (10%)',
        status: 'Pending',
        submittedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
        id: 'appr-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        type: 'PTO Request',
        requesterName: 'Nisha Patel',
        requesterId: 'u-8',
        title: 'Single Day Leave - Next Friday',
        details: 'Outreach cadence pre-scheduled; Liam Cooper agreed to cover inbound demo requests for the day.',
        amountOrDays: '1 Day (Oct 9)',
        status: 'Approved',
        submittedAt: new Date(Date.now() - 3600000 * 20).toISOString(),
        reviewedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
        reviewedBy: 'Sarah Jenkins',
        reviewerNotes: 'Approved. Workload coverage verified with Liam.',
    },
    {
        id: 'appr-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        type: 'Deal Stage Override',
        requesterName: 'Liam Cooper',
        requesterId: 'u-liam',
        title: 'Fast-track to Negotiation: Quantum Logistics',
        details: 'Prospect procurement team requested immediate NDA and pricing matrix bypass of Discovery stage.',
        amountOrDays: 'Stage Discovery -> Negotiation',
        status: 'Pending',
        submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    }
];
let memorySquadEvents = [
    {
        id: 'evt-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'FinTech Velocity - Multi-region Architecture Demo',
        type: 'Client Demo',
        startTime: '09:30 AM',
        endTime: '10:30 AM',
        attendees: ['Liam Cooper', 'Elena Rostova (FinTech Velocity)'],
        repAssigned: 'Liam Cooper',
        clientName: 'FinTech Velocity Inc.',
        meetingLink: 'https://meet.google.com/ftv-demo-88',
        status: 'Completed',
    },
    {
        id: 'evt-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'BioHealth Labs - Security Compliance Deep Dive',
        type: 'Client Demo',
        startTime: '10:45 AM',
        endTime: '11:30 AM',
        attendees: ['Liam Cooper', 'Dr. Aris Thorne'],
        repAssigned: 'Liam Cooper',
        clientName: 'BioHealth Labs',
        meetingLink: 'https://meet.google.com/bhl-sec-12',
        status: 'Completed',
    },
    {
        id: 'evt-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Apex Cloud Systems - Executive Proposal Presentation',
        type: 'Client Demo',
        startTime: '11:45 AM',
        endTime: '12:30 PM',
        attendees: ['Liam Cooper', 'Sarah Jenkins', 'David Chen'],
        repAssigned: 'Liam Cooper',
        clientName: 'Apex Cloud Systems',
        meetingLink: 'https://meet.google.com/apx-rev-44',
        status: 'Completed',
    },
    {
        id: 'evt-04',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Quantum Logistics - Discovery Touchpoint Call',
        type: 'Client Demo',
        startTime: '01:30 PM',
        endTime: '02:15 PM',
        attendees: ['Nisha Patel', 'Marcus Thorne'],
        repAssigned: 'Nisha Patel',
        clientName: 'Quantum Logistics Global',
        meetingLink: 'https://meet.google.com/qlg-disc-01',
        status: 'Scheduled',
    },
    {
        id: 'evt-05',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Vanguard Retail Tech - Introductory Demonstration',
        type: 'Client Demo',
        startTime: '02:30 PM',
        endTime: '03:15 PM',
        attendees: ['Nisha Patel', 'Claire Bennett'],
        repAssigned: 'Nisha Patel',
        clientName: 'Vanguard Retail Tech',
        meetingLink: 'https://meet.google.com/vrt-demo-99',
        status: 'Scheduled',
    },
    {
        id: 'evt-06',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'NextGen Financial Systems - AI Pipeline Demonstration',
        type: 'Client Demo',
        startTime: '03:30 PM',
        endTime: '04:15 PM',
        attendees: ['Liam Cooper', 'Trevor Vance'],
        repAssigned: 'Liam Cooper',
        clientName: 'NextGen Financial Systems',
        meetingLink: 'https://meet.google.com/ngf-demo-77',
        status: 'Scheduled',
    },
    {
        id: 'evt-07',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'CloudOps Infrastructure - Migration Scope Review',
        type: 'Client Demo',
        startTime: '04:30 PM',
        endTime: '05:15 PM',
        attendees: ['Nisha Patel', 'Rachel Wei'],
        repAssigned: 'Nisha Patel',
        clientName: 'CloudOps Infrastructure',
        meetingLink: 'https://meet.google.com/co-infra-05',
        status: 'Scheduled',
    },
    {
        id: 'evt-08',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Daily Squad Standup & Pacing Alignment',
        type: 'Squad Standup',
        startTime: '09:00 AM',
        endTime: '09:30 AM',
        attendees: ['Sarah Jenkins', 'Liam Cooper', 'Nisha Patel'],
        repAssigned: 'Sarah Jenkins',
        meetingLink: 'https://meet.acme.internal/alpha-velocity-daily',
        status: 'Completed',
    }
];
let memorySquadMessages = [
    {
        id: 'msg-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        senderName: 'Sarah Jenkins',
        senderRole: 'Team Lead',
        senderId: 'u-sarah',
        content: 'Morning squad! We are at 47 of 50 calls today (94% target pacing). Liam, let us nail down the FinTech Velocity SLA redlines this afternoon. Nisha, stellar outbound velocity today!',
        timestamp: 'Today, 08:45 AM',
        isAnnouncement: true,
        pinned: true,
    },
    {
        id: 'msg-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        senderName: 'Liam Cooper',
        senderRole: 'Sales Executive',
        senderId: 'u-liam',
        content: 'FinTech Velocity morning demo went smoothly. Elena agreed with our multi-region architecture proposal. Pending Sarah’s sign-off on 10% upfront volume discount.',
        timestamp: 'Today, 11:45 AM',
    },
    {
        id: 'msg-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        senderName: 'Nisha Patel',
        senderRole: 'BDE (Outreach)',
        senderId: 'u-8',
        content: 'Just closed out my 25th outbound touchpoint! Booked 2 high-intent enterprise discovery sessions with Quantum Logistics and Vanguard Retail.',
        timestamp: 'Today, 02:20 PM',
    }
];
let memorySquadAuditLogs = [
    {
        id: 'aud-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        actorName: 'Sarah Jenkins',
        actorRole: 'Team Lead',
        action: 'ESCALATION_ROUTED',
        targetEntity: 'Apex Cloud Systems Deal ($86,000)',
        targetId: 'deal-av-2',
        details: 'Routed high-tier discount and executive SLA escalation to Sales Manager David Kim',
        ipAddress: '192.168.1.104',
        timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
    {
        id: 'aud-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        actorName: 'Sarah Jenkins',
        actorRole: 'Team Lead',
        action: 'APPROVAL_GRANTED',
        targetEntity: 'PTO Request - Nisha Patel',
        targetId: 'appr-02',
        details: 'Approved 1-day leave request with Liam Cooper assigned as operational backup',
        ipAddress: '192.168.1.104',
        timestamp: new Date(Date.now() - 3600000 * 18).toISOString(),
    },
    {
        id: 'aud-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        actorName: 'Liam Cooper',
        actorRole: 'Sales Executive',
        action: 'CALL_LOGGED',
        targetEntity: 'FinTech Velocity Inc.',
        targetId: 'lead-av-1',
        details: 'Completed 45m technical demo call; updated deal probability to 85%',
        ipAddress: '192.168.1.112',
        timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
    {
        id: 'aud-04',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        actorName: 'Nisha Patel',
        actorRole: 'BDE (Outreach)',
        action: 'LEAD_QUALIFIED',
        targetEntity: 'Quantum Logistics Global',
        targetId: 'lead-av-3',
        details: 'Elevated lead from Contacted to Qualified; booked VP demo',
        ipAddress: '192.168.1.115',
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    }
];
let memorySquadDocuments = [
    {
        id: 'doc-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Enterprise CRM Migration Battlecard 2026',
        category: 'Battlecard',
        fileType: 'PDF',
        size: '2.4 MB',
        uploadedBy: 'Sarah Jenkins',
        updatedAt: '2026-09-20',
        downloadUrl: '#',
    },
    {
        id: 'doc-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'High-Velocity Objection Handling Playbook',
        category: 'Playbook',
        fileType: 'DOCX',
        size: '1.8 MB',
        uploadedBy: 'David Kim (Sales Manager)',
        updatedAt: '2026-09-15',
        downloadUrl: '#',
    },
    {
        id: 'doc-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Alpha Velocity Tiered Pricing Calculator',
        category: 'Pricing',
        fileType: 'XLSX',
        size: '850 KB',
        uploadedBy: 'Sarah Jenkins',
        updatedAt: '2026-09-22',
        downloadUrl: '#',
    },
    {
        id: 'doc-04',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Standard Enterprise Master Services Agreement (MSA)',
        category: 'Template',
        fileType: 'PDF',
        size: '1.1 MB',
        uploadedBy: 'Legal Dept',
        updatedAt: '2026-09-01',
        downloadUrl: '#',
    }
];
let memorySquadNotifications = [
    {
        id: 'notif-01',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Urgent Overdue Follow-up',
        message: 'BioHealth Labs contract follow-up is 1 day overdue. Liam Cooper is assigned; action required.',
        type: 'warning',
        read: false,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        actionUrl: '/app/team/customers',
    },
    {
        id: 'notif-02',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Quota Velocity Milestone',
        message: 'Alpha Velocity Squad has reached 47/50 calls (94% of daily target). Only 3 calls remaining!',
        type: 'success',
        read: false,
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        actionUrl: '/app/team/performance',
    },
    {
        id: 'notif-03',
        organizationId: 'tenant-acme',
        teamName: 'Alpha Velocity Team',
        title: 'Escalation Under Review',
        message: 'Sales Manager David Kim opened review for Apex Cloud Systems escalation ($86,000).',
        type: 'info',
        read: true,
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        actionUrl: '/app/team/tickets',
    }
];
let autoAssignmentEnabled = true;
// ==============================================================================
// Service Implementation
// ==============================================================================
export class TeamService {
    /**
     * 1. Team Overview & Squad Stats
     */
    static async getOverview(tenantId = 'tenant-acme', teamName = 'Alpha Velocity Team') {
        // Dynamic calculation from real state
        const members = memorySquadMembers;
        const totalCallsToday = members.reduce((sum, m) => sum + m.callsToday, 0);
        const totalCallsTarget = members.reduce((sum, m) => sum + m.callsTarget, 0);
        const callsPct = Math.round((totalCallsToday / Math.max(totalCallsTarget, 1)) * 100);
        const todayEvents = memorySquadEvents.filter(e => e.type === 'Client Demo');
        const completedMeetings = todayEvents.filter(e => e.status === 'Completed').length;
        const totalMeetings = todayEvents.length;
        const followups = memorySquadFollowups;
        const pendingFollowupsCount = followups.filter(f => f.status === 'Due Today' || f.status === 'Overdue').length;
        const overdueCount = followups.filter(f => f.status === 'Overdue').length;
        const pendingEscalations = memorySquadEscalations.filter(e => e.status === 'Pending Review' || e.status === 'In Progress').length;
        const pendingApprovalsCount = memorySquadApprovals.filter(a => a.status === 'Pending').length;
        return {
            teamName,
            department: 'Enterprise Sales',
            organizationId: tenantId,
            teamLead: {
                id: 'u-sarah',
                name: 'Sarah Jenkins',
                email: 'team.lead@acme.com',
                role: 'Team Lead',
            },
            manager: {
                id: 'user-sales-mgr',
                name: 'David Kim',
                email: 'sales.mgr@acme.com',
                role: 'Sales Manager',
            },
            kpis: {
                dailyCalls: {
                    current: totalCallsToday,
                    target: totalCallsTarget,
                    percentage: callsPct,
                    subtitle: 'Outbound & follow-up outreach',
                },
                meetingsToday: {
                    total: totalMeetings,
                    completed: completedMeetings,
                    pending: totalMeetings - completedMeetings,
                    subtitle: 'Enterprise product demos',
                },
                pendingFollowups: {
                    total: pendingFollowupsCount,
                    overdue: overdueCount,
                    subtitle: overdueCount > 0 ? 'Requires workload rebalancing' : 'All follow-ups on track',
                },
                squadPerformanceIndex: {
                    score: '93.5%',
                    badge: 'Daily Team Quota',
                    subtitle: 'Alpha Velocity Target Pacing',
                    status: 'ON_TRACK',
                }
            },
            members,
            escalationPanel: {
                managerName: 'David Kim',
                managerRole: 'Sales Manager',
                managerEmail: 'sales.mgr@acme.com',
                pendingCount: pendingEscalations,
                description: 'When workload bottlenecks, deal resistance, or high-tier enterprise discount requirements exceed team limits, route direct escalation to Sales Manager David Kim.'
            },
            pendingApprovalsCount,
            recentActivities: memorySquadAuditLogs.slice(0, 5),
        };
    }
    /**
     * 2. Work & Tasks
     */
    static async getTasks(tenantId = 'tenant-acme', filter) {
        let tasks = [...memorySquadTasks.filter(t => !tenantId || t.organizationId === tenantId)];
        const coreTasks = crmDataCore.getTasks({ organizationId: tenantId, assigneeId: filter?.assigneeId });
        for (const ct of coreTasks) {
            const existing = tasks.find(t => t.id === ct.id);
            if (existing) {
                if (ct.status === 'Completed') {
                    existing.status = 'Completed';
                    const mem = memorySquadTasks.find(m => m.id === ct.id);
                    if (mem)
                        mem.status = 'Completed';
                }
            }
            else {
                const newTaskItem = {
                    id: ct.id,
                    organizationId: ct.organizationId,
                    teamName: ct.teamName || 'Alpha Velocity Team',
                    title: ct.title,
                    description: ct.description,
                    assignedTo: ct.assigneeName || 'Liam Cooper',
                    assignedToId: ct.assigneeId || 'u-liam',
                    priority: ct.priority || 'Medium',
                    status: ct.status === 'Completed' ? 'Completed' : 'Pending',
                    dueDate: ct.dueDate,
                    category: 'Follow-up',
                    dealRelated: ct.relatedEntity,
                    checklist: [],
                    createdAt: ct.createdAt,
                    updatedAt: ct.updatedAt || ct.createdAt || new Date().toISOString(),
                };
                tasks.push(newTaskItem);
                memorySquadTasks.push(newTaskItem);
            }
        }
        if (filter?.assigneeId) {
            tasks = tasks.filter(t => t.assignedToId === filter.assigneeId);
        }
        if (filter?.priority) {
            tasks = tasks.filter(t => t.priority?.toLowerCase() === filter.priority?.toLowerCase());
        }
        if (filter?.status) {
            tasks = tasks.filter(t => t.status?.toLowerCase() === filter.status?.toLowerCase());
        }
        return tasks;
    }
    static async createTask(tenantId, data, actorName = 'Sarah Jenkins') {
        const newTask = {
            id: `task-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: data.teamName || 'Alpha Velocity Team',
            title: data.title || 'Untitled Squad Task',
            description: data.description || '',
            assignedTo: data.assignedTo || 'Liam Cooper',
            assignedToId: data.assignedToId || 'u-liam',
            priority: data.priority || 'Medium',
            status: 'Pending',
            dueDate: data.dueDate || new Date().toISOString().split('T')[0],
            category: data.category || 'Follow-up',
            dealRelated: data.dealRelated,
            checklist: data.checklist || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        memorySquadTasks.unshift(newTask);
        // Sync to authoritative crmDataCore
        crmDataCore.createTask({
            id: newTask.id,
            title: newTask.title,
            description: newTask.description,
            priority: newTask.priority,
            status: 'Pending',
            dueDate: newTask.dueDate,
            assigneeId: newTask.assignedToId,
            assigneeName: newTask.assignedTo,
            teamName: newTask.teamName,
            department: 'Enterprise Sales',
        }, { id: 'u-sarah', name: actorName, role: 'Team Lead' });
        // Update rep pending tasks count
        const member = memorySquadMembers.find(m => m.id === newTask.assignedToId);
        if (member)
            member.tasksPending++;
        // Log audit
        this.logAudit(tenantId, actorName, 'TASK_CREATED', newTask.title, newTask.id, `Created task assigned to ${newTask.assignedTo}`);
        teamEventEmitter.emit('task:created', newTask);
        return newTask;
    }
    static async updateTaskStatus(taskId, status, actorName = 'Sarah Jenkins') {
        let task = memorySquadTasks.find(t => t.id === taskId);
        if (!task) {
            const coreT = crmDataCore.getTasks().find(t => t.id === taskId);
            if (coreT) {
                task = {
                    id: coreT.id,
                    organizationId: coreT.organizationId,
                    teamName: coreT.teamName || 'Alpha Velocity Team',
                    title: coreT.title,
                    description: coreT.description,
                    assignedTo: coreT.assigneeName || 'Liam Cooper',
                    assignedToId: coreT.assigneeId || 'u-liam',
                    priority: coreT.priority || 'Medium',
                    status: 'Pending',
                    dueDate: coreT.dueDate,
                    category: 'Follow-up',
                    checklist: [],
                    createdAt: coreT.createdAt,
                    updatedAt: coreT.updatedAt || coreT.createdAt || new Date().toISOString(),
                };
                memorySquadTasks.unshift(task);
            }
        }
        if (!task)
            throw new Error('Task not found');
        const oldStatus = task.status;
        task.status = status;
        task.updatedAt = new Date().toISOString();
        if (oldStatus !== 'Completed' && status === 'Completed') {
            const member = memorySquadMembers.find(m => m.id === task.assignedToId);
            if (member && member.tasksPending > 0)
                member.tasksPending--;
            crmDataCore.completeTask(taskId, { id: 'u-sarah', name: actorName, role: 'Team Lead' });
        }
        else if (oldStatus === 'Completed' && status !== 'Completed') {
            const member = memorySquadMembers.find(m => m.id === task.assignedToId);
            if (member)
                member.tasksPending++;
        }
        this.logAudit(task.organizationId, actorName, 'TASK_STATUS_UPDATED', task.title, task.id, `Updated status to ${status}`);
        teamEventEmitter.emit('task:updated', task);
        return task;
    }
    static async toggleChecklistItem(taskId, checkId, actorName = 'Sarah Jenkins') {
        const task = memorySquadTasks.find(t => t.id === taskId);
        if (!task)
            throw new Error('Task not found');
        const item = task.checklist.find(c => c.id === checkId);
        if (!item)
            throw new Error('Checklist item not found');
        item.completed = !item.completed;
        task.updatedAt = new Date().toISOString();
        teamEventEmitter.emit('task:updated', task);
        return task;
    }
    /**
     * 3. Leads & Opportunities
     */
    static async getLeadsAndOpportunities(tenantId = 'tenant-acme') {
        const coreDeals = crmDataCore.getDeals();
        const coreLeads = crmDataCore.getLeads();
        const squadDeals = coreDeals.length > 0 ? coreDeals.map(d => ({
            id: d.id,
            organizationId: d.organizationId,
            teamName: 'Alpha Velocity Team',
            title: d.title,
            customer: d.customer,
            value: d.value,
            stage: d.stage,
            probability: d.winProbability,
            expectedClose: d.expectedClose.split('T')[0],
            assignedRep: d.ownerName,
            assignedRepId: d.ownerId,
            health: d.health,
            riskScore: d.riskScore,
            daysInStage: d.daysInStage,
        })) : memorySquadDeals.filter(d => d.organizationId === tenantId);
        const squadLeads = coreLeads.length > 0 ? coreLeads.map(l => ({
            id: l.id,
            organizationId: l.organizationId,
            teamName: 'Alpha Velocity Team',
            company: l.company,
            contactPerson: l.name,
            email: l.email,
            phone: l.phone,
            source: l.source,
            status: l.status,
            assignedRep: l.assignedToName,
            assignedRepId: l.assignedToId,
            score: l.aiScore,
            estimatedValue: l.estimatedValue,
            lastContact: l.lastContact,
            nextAction: 'Follow up on technical proposal',
            createdAt: l.createdAt.split('T')[0],
        })) : memorySquadLeads.filter(l => l.organizationId === tenantId);
        return {
            leads: squadLeads,
            deals: squadDeals,
            metrics: {
                totalLeads: squadLeads.length,
                qualifiedLeads: squadLeads.filter(l => l.status === 'Qualified' || l.status === 'Negotiation' || l.status === 'Proposal').length,
                totalPipelineValue: squadDeals.reduce((sum, d) => sum + d.value, 0),
                weightedPipelineValue: squadDeals.reduce((sum, d) => sum + Math.round((d.value * d.probability) / 100), 0),
            }
        };
    }
    static async reassignLead(leadId, targetRepId, actorName = 'Sarah Jenkins') {
        let lead = memorySquadLeads.find(l => l.id === leadId);
        const coreLead = crmDataCore.getLeads().find(l => l.id === leadId);
        if (!lead && !coreLead) {
            throw new Error('Lead not found');
        }
        const targetRep = memorySquadMembers.find(m => m.id === targetRepId) || {
            id: targetRepId,
            name: targetRepId === 'u-8' ? 'Nisha Patel' : (targetRepId === 'u-7' ? 'Liam Cooper' : 'Assigned Rep'),
            role: 'Sales Executive',
            activeLeadsCount: 0
        };
        let previousRep = '';
        if (lead) {
            previousRep = lead.assignedRep;
            lead.assignedRep = targetRep.name;
            lead.assignedRepId = targetRep.id;
            const prevMember = memorySquadMembers.find(m => m.name === previousRep);
            if (prevMember && prevMember.activeLeadsCount > 0)
                prevMember.activeLeadsCount--;
            if (memorySquadMembers.some(m => m.id === targetRep.id))
                targetRep.activeLeadsCount++;
        }
        if (coreLead) {
            previousRep = previousRep || coreLead.assignedToName;
            crmDataCore.updateLead(leadId, {
                assignedToId: targetRep.id,
                assignedToName: targetRep.name,
            }, { id: 'u-sarah', name: actorName, role: 'Team Lead' });
            if (!lead) {
                lead = {
                    id: coreLead.id,
                    organizationId: coreLead.organizationId,
                    teamName: 'Alpha Velocity Team',
                    company: coreLead.company,
                    contactPerson: coreLead.name,
                    email: coreLead.email,
                    phone: coreLead.phone,
                    source: coreLead.source,
                    status: coreLead.status || 'New',
                    assignedRep: targetRep.name,
                    assignedRepId: targetRep.id,
                    score: coreLead.aiScore,
                    estimatedValue: coreLead.estimatedValue,
                    lastContact: coreLead.lastContact,
                    nextAction: 'Follow up on technical proposal',
                    createdAt: coreLead.createdAt.split('T')[0],
                };
                memorySquadLeads.push(lead);
            }
        }
        const orgId = lead?.organizationId || coreLead?.organizationId || 'tenant-acme';
        const comp = lead?.company || coreLead?.company || 'Lead';
        this.logAudit(orgId, actorName, 'LEAD_REASSIGNED', comp, leadId, `Reassigned lead from ${previousRep} to ${targetRep.name}`);
        teamEventEmitter.emit('lead:reassigned', lead);
        return lead;
    }
    /**
     * 4. Customers & Follow-ups
     */
    static async getCustomersAndFollowups(tenantId = 'tenant-acme') {
        const followups = memorySquadFollowups.filter(f => f.organizationId === tenantId);
        return {
            followups,
            metrics: {
                total: followups.length,
                dueToday: followups.filter(f => f.status === 'Due Today').length,
                overdue: followups.filter(f => f.status === 'Overdue').length,
                upcoming: followups.filter(f => f.status === 'Upcoming').length,
            }
        };
    }
    static async completeFollowup(followupId, notes, actorName = 'Sarah Jenkins') {
        const flw = memorySquadFollowups.find(f => f.id === followupId);
        if (!flw)
            throw new Error('Followup not found');
        flw.status = 'Completed';
        if (notes)
            flw.notes = notes;
        flw.lastTouchDate = 'Just now';
        this.logAudit(flw.organizationId, actorName, 'FOLLOWUP_COMPLETED', flw.customerName, flw.id, `Followup marked as completed with ${flw.contactPerson}`);
        teamEventEmitter.emit('followup:completed', flw);
        return flw;
    }
    static async scheduleFollowup(tenantId, data, actorName = 'Sarah Jenkins') {
        const newFlw = {
            id: `flw-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            customerName: data.customerName || 'New Prospect',
            contactPerson: data.contactPerson || 'Lead Contact',
            assignedRep: data.assignedRep || 'Liam Cooper',
            assignedRepId: data.assignedRepId || 'u-liam',
            dueDate: data.dueDate || new Date().toISOString().split('T')[0],
            status: 'Due Today',
            priority: data.priority || 'Medium',
            channel: data.channel || 'Phone',
            objective: data.objective || 'Follow-up touchpoint',
            notes: data.notes || '',
            lastTouchDate: 'Today',
        };
        memorySquadFollowups.unshift(newFlw);
        this.logAudit(tenantId, actorName, 'FOLLOWUP_SCHEDULED', newFlw.customerName, newFlw.id, `Scheduled ${newFlw.channel} follow-up`);
        teamEventEmitter.emit('followup:created', newFlw);
        return newFlw;
    }
    /**
     * 5. Tickets & Escalations
     */
    static async getTicketsAndEscalations(tenantId = 'tenant-acme') {
        return {
            tickets: crmDataCore.getTickets({ organizationId: tenantId }),
            escalations: memorySquadEscalations.filter(e => e.organizationId === tenantId),
            manager: {
                name: 'David Kim',
                role: 'Sales Manager',
                email: 'sales.mgr@acme.com',
            }
        };
    }
    static async escalateToManager(tenantId, data, actorName = 'Sarah Jenkins (Team Lead)') {
        const newEsc = {
            id: `esc-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            type: data.type,
            title: data.title,
            description: data.description,
            dealOrAccountId: data.dealOrAccountId,
            dealTitle: data.dealTitle,
            dealValue: data.dealValue,
            submittedBy: actorName,
            escalatedTo: 'David Kim (sales.mgr@acme.com)',
            priority: data.priority || 'High',
            status: 'Pending Review',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        memorySquadEscalations.unshift(newEsc);
        // Create system notification for squad
        const notif = {
            id: `notif-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            title: 'Deal Escalation Submitted',
            message: `Escalated "${newEsc.title}" to Sales Manager David Kim.`,
            type: 'info',
            read: false,
            createdAt: new Date().toISOString(),
            actionUrl: '/app/team/tickets',
        };
        memorySquadNotifications.unshift(notif);
        this.logAudit(tenantId, actorName, 'ESCALATION_SUBMITTED', newEsc.title, newEsc.id, `Escalated to Sales Manager David Kim: ${newEsc.description}`);
        teamEventEmitter.emit('escalation:created', newEsc);
        return newEsc;
    }
    /**
     * 6. Performance & Targets
     */
    static async getPerformanceAndTargets(tenantId = 'tenant-acme') {
        const members = memorySquadMembers;
        const totalCalls = members.reduce((sum, m) => sum + m.callsToday, 0);
        const totalCallsTarget = members.reduce((sum, m) => sum + m.callsTarget, 0);
        return {
            squadPacing: {
                dailyCalls: { current: totalCalls, target: totalCallsTarget, percentage: Math.round((totalCalls / totalCallsTarget) * 100) },
                weeklyDemos: { current: 28, target: 30, percentage: 93 },
                monthlyRevenue: { current: 240000, target: 260000, percentage: 92.3 },
                squadIndex: 93.5,
            },
            repBreakdown: members.map(m => ({
                ...m,
                weeklyQuota: 125,
                weeklyCallsCompleted: m.callsToday * 5 - 3,
                demosTarget: 15,
                demosCompleted: m.meetings * 3,
                pipelineContribution: m.name === 'Liam Cooper' ? 234000 : 117000,
                winRatePct: m.name === 'Liam Cooper' ? 41.5 : 36.0,
            })),
            quotas: [
                { period: 'Daily Outreach', target: '50 Outbound Touches', actual: `${totalCalls} Touches`, status: '94% On Track' },
                { period: 'Weekly Qualified Demos', target: '30 Executive Demos', actual: '28 Completed', status: '93% On Track' },
                { period: 'Monthly Closed Volume', target: '$260,000 ARR', actual: '$240,000 ARR', status: '92.3% Pacing' },
            ]
        };
    }
    /**
     * 7. Reports & Analytics
     */
    static async getReports(tenantId = 'tenant-acme', timeRange = 'today') {
        return {
            timeRange,
            funnel: [
                { stage: 'Prospects Contacted', count: 50, conversionPct: 100 },
                { stage: 'Initial Qualified Response', count: 24, conversionPct: 48 },
                { stage: 'Executive Product Demo', count: 14, conversionPct: 58.3 },
                { stage: 'Proposal & Commercial Terms', count: 6, conversionPct: 42.8 },
                { stage: 'Closed Won Contracts', count: 3, conversionPct: 50 },
            ],
            hourlyCallActivity: [
                { hour: '09:00 AM', liam: 4, nisha: 5 },
                { hour: '10:00 AM', liam: 6, nisha: 6 },
                { hour: '11:00 AM', liam: 5, nisha: 4 },
                { hour: '01:00 PM', liam: 3, nisha: 5 },
                { hour: '02:00 PM', liam: 4, nisha: 5 },
            ],
            leadSourceEffectiveness: [
                { source: 'Inbound Webform', leads: 18, conversionRate: '44%' },
                { source: 'Executive Referral', leads: 12, conversionRate: '67%' },
                { source: 'Outbound Cold Email', leads: 15, conversionRate: '27%' },
                { source: 'Product Webinar', leads: 5, conversionRate: '35%' },
            ]
        };
    }
    /**
     * 8. AI Insights
     */
    static async getAIInsights(tenantId = 'tenant-acme') {
        return {
            insights: [
                {
                    id: 'ai-01',
                    type: 'WORKLOAD_RECOMMENDATION',
                    priority: 'High',
                    title: 'Workload Balance Opportunity: Redistribute Inbound Leads',
                    summary: 'Liam Cooper is at 82% capacity with 4 enterprise demos today. Nisha Patel completed 100% of outbound targets early. Suggest auto-routing 2 inbound retail prospects to Nisha.',
                    actionLabel: 'Rebalance Workload Automatically',
                    actionKey: 'rebalance_workload',
                    confidenceScore: 0.94,
                },
                {
                    id: 'ai-02',
                    type: 'DEAL_RISK_WARNING',
                    priority: 'Critical',
                    title: 'BioHealth Labs ($52,000) Escalation Urgency',
                    summary: 'Legal contract redlines have been idle for 48 hours. Historical win probability decreases 18% per additional day stalled in Legal.',
                    actionLabel: 'Trigger Direct Escalation to Sales Manager',
                    actionKey: 'escalate_biohealth',
                    confidenceScore: 0.91,
                },
                {
                    id: 'ai-03',
                    type: 'COACHING_PROMPT',
                    priority: 'Medium',
                    title: 'Liam Cooper Coaching: Highlight Multi-Region Latency SLA',
                    summary: 'Customer analytics for FinTech Velocity indicate high scrutiny around regional latency. Recommend Liam emphasize our 99.99% uptime guarantee during tomorrow’s follow-up.',
                    actionLabel: 'Send Coaching Note to Liam',
                    actionKey: 'send_coaching_note',
                    confidenceScore: 0.88,
                }
            ]
        };
    }
    /**
     * 9. Notifications
     */
    static async getNotifications(tenantId = 'tenant-acme') {
        const list = memorySquadNotifications.filter(n => n.organizationId === tenantId);
        return {
            notifications: list,
            unreadCount: list.filter(n => !n.read).length,
        };
    }
    static async markNotificationRead(id) {
        const notif = memorySquadNotifications.find(n => n.id === id);
        if (notif)
            notif.read = true;
        return notif;
    }
    static async clearAllNotifications(tenantId) {
        memorySquadNotifications = memorySquadNotifications.filter(n => n.organizationId !== tenantId);
        return { success: true };
    }
    /**
     * 10. Team Calendar
     */
    static async getCalendar(tenantId = 'tenant-acme') {
        return memorySquadEvents.filter(e => e.organizationId === tenantId);
    }
    static async scheduleEvent(tenantId, data, actorName = 'Sarah Jenkins') {
        const newEvent = {
            id: `evt-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            title: data.title || 'Squad Meeting',
            type: data.type || 'Client Demo',
            startTime: data.startTime || '02:00 PM',
            endTime: data.endTime || '03:00 PM',
            attendees: data.attendees || [actorName],
            repAssigned: data.repAssigned || 'Liam Cooper',
            clientName: data.clientName,
            meetingLink: data.meetingLink || 'https://meet.google.com/new',
            status: 'Scheduled',
        };
        memorySquadEvents.push(newEvent);
        this.logAudit(tenantId, actorName, 'EVENT_SCHEDULED', newEvent.title, newEvent.id, `Scheduled ${newEvent.type} with ${newEvent.attendees.join(', ')}`);
        teamEventEmitter.emit('calendar:created', newEvent);
        return newEvent;
    }
    /**
     * 11. Work Assignment & Distribution
     */
    static async getWorkDistribution(tenantId = 'tenant-acme') {
        return {
            autoAssignmentEnabled,
            squadCapacity: {
                totalCapacityPct: 78,
                activeTasks: memorySquadTasks.filter(t => t.status !== 'Completed').length,
                activeLeads: memorySquadLeads.length,
            },
            reps: memorySquadMembers.map(m => ({
                id: m.id,
                name: m.name,
                role: m.role,
                activeLeads: m.activeLeadsCount,
                activeDeals: m.activeDealsCount,
                pendingTasks: m.tasksPending,
                capacityScorePct: m.name === 'Liam Cooper' ? 82 : 75,
                status: m.status,
            }))
        };
    }
    static async rebalanceWorkload(tenantId = 'tenant-acme', actorName = 'Sarah Jenkins') {
        // Rebalance a lead to Nisha
        const leadToMove = memorySquadLeads.find(l => l.assignedRep === 'Liam Cooper' && l.status === 'New');
        if (leadToMove) {
            await this.reassignLead(leadToMove.id, 'u-8', actorName);
        }
        this.logAudit(tenantId, actorName, 'WORKLOAD_REBALANCED', 'Alpha Velocity Squad', 'all', 'Rebalanced lead load evenly between Liam Cooper and Nisha Patel');
        teamEventEmitter.emit('workload:rebalanced', { timestamp: new Date().toISOString() });
        return { success: true, message: 'Workload successfully rebalanced across squad members.' };
    }
    static async toggleAutoAssignment(tenantId = 'tenant-acme', enabled, actorName = 'Sarah Jenkins') {
        autoAssignmentEnabled = enabled;
        this.logAudit(tenantId, actorName, 'CONFIG_UPDATED', 'Auto Assignment', 'sys', `Auto assignment rule set to ${enabled ? 'Enabled' : 'Disabled'}`);
        return { success: true, autoAssignmentEnabled };
    }
    /**
     * 12. Approvals & Requests
     */
    static async getApprovals(tenantId = 'tenant-acme') {
        return memorySquadApprovals.filter(a => a.organizationId === tenantId);
    }
    static async actionApproval(approvalId, decision, notes, actorName = 'Sarah Jenkins') {
        const appr = memorySquadApprovals.find(a => a.id === approvalId);
        if (!appr)
            throw new Error('Approval request not found');
        appr.status = decision;
        appr.reviewedAt = new Date().toISOString();
        appr.reviewedBy = actorName;
        if (notes)
            appr.reviewerNotes = notes;
        // If escalated to Sales Manager, create an escalation record automatically
        if (decision === 'Escalated to Sales Manager') {
            await this.escalateToManager(appr.organizationId, {
                type: 'High-Tier Discount',
                title: `Approval Escalation: ${appr.title}`,
                description: `Escalated by Team Lead: ${appr.details}. Requester: ${appr.requesterName}`,
                priority: 'High'
            }, actorName);
        }
        this.logAudit(appr.organizationId, actorName, 'APPROVAL_DECIDED', appr.title, appr.id, `Actioned ${decision}: ${notes || 'No extra notes'}`);
        teamEventEmitter.emit('approval:actioned', appr);
        return appr;
    }
    /**
     * 13. Team Communication
     */
    static async getCommunication(tenantId = 'tenant-acme') {
        return {
            channelName: 'Alpha Velocity Squad Hub',
            pinnedAnnouncement: memorySquadMessages.find(m => m.pinned),
            messages: memorySquadMessages.filter(m => m.organizationId === tenantId),
        };
    }
    static async postMessage(tenantId, data) {
        if (data.pinned) {
            memorySquadMessages.forEach(m => { m.pinned = false; });
        }
        const newMsg = {
            id: `msg-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            senderName: data.senderName,
            senderRole: data.senderRole,
            senderId: data.senderId,
            content: data.content,
            timestamp: 'Just now',
            isAnnouncement: data.isAnnouncement,
            pinned: data.pinned,
        };
        memorySquadMessages.push(newMsg);
        teamEventEmitter.emit('communication:message', newMsg);
        return newMsg;
    }
    /**
     * 14. Team Activity & Audit
     */
    static async getActivityAudit(tenantId = 'tenant-acme') {
        return memorySquadAuditLogs.filter(a => a.organizationId === tenantId);
    }
    static logAudit(tenantId, actorName, action, targetEntity, targetId, details) {
        const entry = {
            id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            actorName,
            actorRole: 'Team Lead',
            action,
            targetEntity,
            targetId,
            details,
            ipAddress: '192.168.1.104',
            timestamp: new Date().toISOString(),
        };
        memorySquadAuditLogs.unshift(entry);
        teamEventEmitter.emit('audit:logged', entry);
        return entry;
    }
    /**
     * 15. Team Resources & Documents
     */
    static async getDocuments(tenantId = 'tenant-acme') {
        return memorySquadDocuments.filter(d => d.organizationId === tenantId);
    }
    static async uploadDocument(tenantId, data, actorName = 'Sarah Jenkins') {
        const doc = {
            id: `doc-${Date.now().toString(36)}`,
            organizationId: tenantId,
            teamName: 'Alpha Velocity Team',
            title: data.title || 'Untitled Document',
            category: data.category || 'Playbook',
            fileType: data.fileType || 'PDF',
            size: data.size || '1.2 MB',
            uploadedBy: actorName,
            updatedAt: new Date().toISOString().split('T')[0],
            downloadUrl: '#',
        };
        memorySquadDocuments.unshift(doc);
        this.logAudit(tenantId, actorName, 'DOCUMENT_UPLOADED', doc.title, doc.id, `Uploaded ${doc.category} resource`);
        return doc;
    }
}
