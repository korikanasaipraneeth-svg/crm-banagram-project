import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
export const customerEventEmitter = new EventEmitter();
customerEventEmitter.setMaxListeners(100);
// ==============================================================================
// In-Memory Real State & Authoritative Data Stores
// ==============================================================================
const memoryAccounts = [
    {
        id: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'FinTech Velocity Inc.',
        legalName: 'FinTech Velocity International Corp.',
        accountType: 'Enterprise',
        tier: 'Tier 1',
        industry: 'Financial Technology',
        region: 'North America',
        status: 'Active',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        ownerEmail: 'sales.exec@acme.com',
        logoUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=150',
        website: 'https://fintechvelocity.example.com',
        phone: '+1 (555) 902-3341',
        email: 'accounts@fintechvelocity.example.com',
        address: {
            street: '450 Lexington Avenue, Suite 2800',
            city: 'New York',
            state: 'NY',
            postalCode: '10017',
            country: 'United States',
        },
        taxId: 'US-EIN-88492019',
        registrationNumber: 'DE-CORP-4920188',
        companySize: '500-1,000 Employees',
        timezone: 'America/New_York (EST)',
        currency: 'USD ($)',
        annualRevenue: 148000,
        totalContractValue: 296000,
        openOrdersCount: 1,
        activeSubscriptionsCount: 2,
        openTicketsCount: 1,
        healthScore: 92,
        healthStatus: 'HEALTHY',
        customerSince: '2024-03-15',
        lastActivity: 'Executive Strategy Review completed with CTO',
        lastContact: 'Today, 11:30 AM',
        createdAt: '2024-03-15T09:00:00.000Z',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'cust-acme-2',
        organizationId: 'tenant-acme',
        name: 'Apex Cloud Systems',
        legalName: 'Apex Cloud Systems Global LLC',
        accountType: 'Strategic',
        tier: 'Tier 1',
        industry: 'Cloud Infrastructure & DevOps',
        region: 'North America',
        status: 'Active',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        ownerEmail: 'sales.exec@acme.com',
        logoUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=150',
        website: 'https://apexcloud.example.io',
        phone: '+1 (555) 234-8901',
        email: 'procurement@apexcloud.example.io',
        address: {
            street: '100 Montgomery St, 16th Floor',
            city: 'San Francisco',
            state: 'CA',
            postalCode: '94104',
            country: 'United States',
        },
        taxId: 'US-EIN-94820192',
        registrationNumber: 'CA-LLC-7849102',
        companySize: '250-500 Employees',
        timezone: 'America/Los_Angeles (PST)',
        currency: 'USD ($)',
        annualRevenue: 86000,
        totalContractValue: 172000,
        openOrdersCount: 0,
        activeSubscriptionsCount: 1,
        openTicketsCount: 2,
        healthScore: 78,
        healthStatus: 'NEEDS_ATTENTION',
        customerSince: '2024-07-22',
        lastActivity: 'Security compliance audit document submitted',
        lastContact: 'Yesterday, 03:45 PM',
        createdAt: '2024-07-22T14:30:00.000Z',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'cust-acme-3',
        organizationId: 'tenant-acme',
        name: 'BioHealth Labs',
        legalName: 'BioHealth Research Laboratories Inc.',
        accountType: 'Enterprise',
        tier: 'Tier 2',
        industry: 'Healthcare & Life Sciences',
        region: 'North America',
        status: 'Onboarding',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        ownerEmail: 'sales.exec@acme.com',
        logoUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=150',
        website: 'https://biohealthlabs.example.org',
        phone: '+1 (555) 412-0089',
        email: 'admin@biohealthlabs.example.org',
        address: {
            street: '75 Binney Street, Building 3',
            city: 'Cambridge',
            state: 'MA',
            postalCode: '02142',
            country: 'United States',
        },
        taxId: 'US-EIN-04829103',
        registrationNumber: 'MA-CORP-3910294',
        companySize: '1,000-5,000 Employees',
        timezone: 'America/New_York (EST)',
        currency: 'USD ($)',
        annualRevenue: 120000,
        totalContractValue: 360000,
        openOrdersCount: 1,
        activeSubscriptionsCount: 1,
        openTicketsCount: 0,
        healthScore: 88,
        healthStatus: 'HEALTHY',
        customerSince: '2025-01-10',
        lastActivity: 'HIPAA and SOC2 compliance verified',
        lastContact: 'Sep 26, 2026',
        createdAt: '2025-01-10T11:00:00.000Z',
        updatedAt: new Date().toISOString(),
    },
    {
        id: 'cust-acme-4',
        organizationId: 'tenant-acme',
        name: 'OmniRetail Global',
        legalName: 'OmniRetail Commerce Group Ltd.',
        accountType: 'Enterprise',
        tier: 'Tier 1',
        industry: 'E-Commerce & Retail',
        region: 'Europe & UK',
        status: 'Active',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        ownerEmail: 'sales.exec@acme.com',
        logoUrl: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?w=150',
        website: 'https://omniretail.example.co.uk',
        phone: '+44 20 7946 0912',
        email: 'operations@omniretail.example.co.uk',
        address: {
            street: '25 Bank Street, Canary Wharf',
            city: 'London',
            state: 'Greater London',
            postalCode: 'E14 5JP',
            country: 'United Kingdom',
        },
        taxId: 'GB-VAT-99201948',
        registrationNumber: 'UK-08492019',
        companySize: '5,000+ Employees',
        timezone: 'Europe/London (GMT)',
        currency: 'GBP (£)',
        annualRevenue: 210000,
        totalContractValue: 630000,
        openOrdersCount: 2,
        activeSubscriptionsCount: 3,
        openTicketsCount: 3,
        healthScore: 64,
        healthStatus: 'NEEDS_ATTENTION',
        customerSince: '2023-11-01',
        lastActivity: 'Escalated ticketing resolution regarding API quota limits',
        lastContact: 'Sep 27, 2026',
        createdAt: '2023-11-01T10:00:00.000Z',
        updatedAt: new Date().toISOString(),
    }
];
const memoryContacts = [
    {
        id: 'cnt-101',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'Elena Rostova',
        designation: 'Chief Technology Officer',
        department: 'Engineering & Technology',
        email: 'erostova@fintechvel.com',
        phone: '+1 (555) 902-3341',
        contactType: 'Decision Maker',
        isDecisionMaker: true,
        isPrimary: true,
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        status: 'Active',
        createdAt: '2024-03-15T10:00:00.000Z',
    },
    {
        id: 'cnt-102',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'Marcus Vance',
        designation: 'VP of Finance & Procurement',
        department: 'Finance',
        email: 'mvance@fintechvel.com',
        phone: '+1 (555) 902-3349',
        contactType: 'Finance',
        isDecisionMaker: false,
        isPrimary: false,
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        status: 'Active',
        createdAt: '2024-03-18T11:00:00.000Z',
    },
    {
        id: 'cnt-103',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'Sophia Patel',
        designation: 'Lead DevOps Architect',
        department: 'Infrastructure',
        email: 'spatel@fintechvel.com',
        phone: '+1 (555) 902-3377',
        contactType: 'Technical',
        isDecisionMaker: false,
        isPrimary: false,
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
        status: 'Active',
        createdAt: '2024-04-02T14:30:00.000Z',
    },
    {
        id: 'cnt-201',
        accountId: 'cust-acme-2',
        organizationId: 'tenant-acme',
        name: 'David Chen',
        designation: 'VP of Infrastructure',
        department: 'Engineering',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        contactType: 'Decision Maker',
        isDecisionMaker: true,
        isPrimary: true,
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        status: 'Active',
        createdAt: '2024-07-22T15:00:00.000Z',
    }
];
const memoryCatalog = [
    {
        id: 'cat-prod-1',
        name: 'ARSP Omnichannel CRM & Voice AI',
        sku: 'ARSP-CRM-OMNI',
        category: 'Omnichannel Platform',
        description: 'Unified customer engagement across voice, email, WhatsApp, and live chat with instant SLA routing.',
        features: ['Real-time telephony SIP trunking', 'WhatsApp Business API', 'Smart lead assignment', 'Omnichannel ticket desk'],
        availablePlans: ['Enterprise Plus', 'Scale', 'Standard'],
        listPrice: 48000,
        billingFrequency: 'Annual',
        status: 'Available',
    },
    {
        id: 'cat-prod-2',
        name: 'ARSP Autonomous Sales Intelligence & RAG',
        sku: 'ARSP-AI-RAG',
        category: 'AI Intelligence',
        description: 'High-precision hybrid vector RAG and conversational sales co-pilot with strict tenant data isolation.',
        features: ['Contextual next-best-action', 'Automated meeting transcription', 'Dynamic deal scoring', 'Zero-data-leakage vector store'],
        availablePlans: ['Enterprise Plus', 'Dedicated Cluster'],
        listPrice: 52000,
        billingFrequency: 'Annual',
        status: 'Available',
    },
    {
        id: 'cat-prod-3',
        name: 'ARSP Data Hygiene & Deduplication Engine',
        sku: 'ARSP-DATA-HYGIENE',
        category: 'Infrastructure',
        description: 'Continuous background entity deduplication, automated email deliverability verification, and compliance checks.',
        features: ['Automated duplicate resolution', 'Domain verification', 'HITL approval queues', 'SOC2/HIPAA audit trails'],
        availablePlans: ['Enterprise Plus', 'Scale'],
        listPrice: 24000,
        billingFrequency: 'Annual',
        status: 'Available',
    },
    {
        id: 'cat-prod-4',
        name: 'ARSP Enterprise Governance & Compliance Suite',
        sku: 'ARSP-SEC-GOV',
        category: 'Security',
        description: 'Cryptographic immutable audit logging, granular ABAC permissions, and real-time anomaly detection.',
        features: ['Granular role & field-level security', 'Tamper-proof hash audit chain', 'Data residency enforcement'],
        availablePlans: ['Enterprise Plus', 'Dedicated Cluster'],
        listPrice: 28000,
        billingFrequency: 'Annual',
        status: 'Available',
    }
];
const memoryCustomerProducts = [
    {
        id: 'cprod-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        productId: 'cat-prod-1',
        productName: 'ARSP Omnichannel CRM & Voice AI',
        sku: 'ARSP-CRM-OMNI',
        category: 'Omnichannel Platform',
        plan: 'Enterprise Plus',
        status: 'Active',
        quantity: 450,
        unitPrice: 120,
        totalPrice: 54000,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        subscriptionId: 'sub-acme-101',
        contractId: 'ctr-acme-1',
        usageMetric: 'Active Agent Seats',
        currentUsage: 412,
        allocatedQuota: 450,
        usagePercent: 91.5,
    },
    {
        id: 'cprod-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        productId: 'cat-prod-2',
        productName: 'ARSP Autonomous Sales Intelligence & RAG',
        sku: 'ARSP-AI-RAG',
        category: 'AI Intelligence',
        plan: 'Dedicated Cluster',
        status: 'Active',
        quantity: 1,
        unitPrice: 94000,
        totalPrice: 94000,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        subscriptionId: 'sub-acme-102',
        contractId: 'ctr-acme-1',
        usageMetric: 'Monthly LLM Tokens (Millions)',
        currentUsage: 84.5,
        allocatedQuota: 100,
        usagePercent: 84.5,
    }
];
const memoryPricingRules = [
    {
        id: 'price-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        productId: 'cat-prod-1',
        productName: 'ARSP Omnichannel CRM & Voice AI',
        listPrice: 60000,
        customerPrice: 54000,
        negotiatedDiscountPercent: 10,
        taxRatePercent: 8.5,
        currency: 'USD',
        effectiveFrom: '2026-01-01',
        effectiveTo: '2026-12-31',
        notes: 'Multi-year tier 1 volume pricing agreement approved by Sales Director',
    },
    {
        id: 'price-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        productId: 'cat-prod-2',
        productName: 'ARSP Autonomous Sales Intelligence & RAG',
        listPrice: 105000,
        customerPrice: 94000,
        negotiatedDiscountPercent: 10.5,
        taxRatePercent: 8.5,
        currency: 'USD',
        effectiveFrom: '2026-01-01',
        effectiveTo: '2026-12-31',
        notes: 'Enterprise dedicated inference cluster bundle discount',
    }
];
const memorySubscriptions = [
    {
        id: 'sub-acme-101',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        subscriptionNumber: 'SUB-2026-0049',
        plan: 'Enterprise Plus',
        productName: 'ARSP Omnichannel CRM (450 Seats)',
        billingCycle: 'Annually',
        quantity: 450,
        recurringAmount: 54000,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        renewalDate: '2026-12-31',
        autoRenew: true,
        status: 'Active',
    },
    {
        id: 'sub-acme-102',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        subscriptionNumber: 'SUB-2026-0050',
        plan: 'Dedicated Cluster',
        productName: 'ARSP Autonomous AI & RAG Engine',
        billingCycle: 'Annually',
        quantity: 1,
        recurringAmount: 94000,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        renewalDate: '2026-12-31',
        autoRenew: true,
        status: 'Active',
    }
];
const memoryOrders = [
    {
        id: 'ord-acme-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        orderNumber: 'ORD-2026-8819',
        orderDate: '2026-01-02',
        productsSummary: 'Omnichannel CRM (450 Seats) + AI RAG Dedicated Cluster',
        lineItems: [
            { productName: 'Omnichannel CRM (450 Seats)', quantity: 450, unitPrice: 120, subtotal: 54000 },
            { productName: 'AI RAG Dedicated Cluster', quantity: 1, unitPrice: 94000, subtotal: 94000 },
        ],
        quantityTotal: 451,
        subtotal: 148000,
        discountAmount: 15500,
        taxAmount: 11262.5,
        totalAmount: 143762.5,
        status: 'Fulfilled',
        paymentStatus: 'Paid',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        invoiceId: 'inv-acme-1',
        contractId: 'ctr-acme-1',
    },
    {
        id: 'ord-acme-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        orderNumber: 'ORD-2026-9042',
        orderDate: '2026-08-15',
        productsSummary: 'Data Hygiene & Deduplication Engine Add-on',
        lineItems: [
            { productName: 'Data Hygiene & Deduplication Engine', quantity: 1, unitPrice: 24000, subtotal: 24000 }
        ],
        quantityTotal: 1,
        subtotal: 24000,
        discountAmount: 2400,
        taxAmount: 1836,
        totalAmount: 23436,
        status: 'Processing',
        paymentStatus: 'Pending',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        invoiceId: 'inv-acme-2',
    }
];
const memoryInvoices = [
    {
        id: 'inv-acme-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        invoiceNumber: 'INV-2026-0104',
        orderId: 'ord-acme-1',
        issueDate: '2026-01-03',
        dueDate: '2026-02-03',
        subtotal: 132500,
        tax: 11262.5,
        totalAmount: 143762.5,
        paidAmount: 143762.5,
        balanceDue: 0,
        paymentStatus: 'Paid',
        status: 'Paid',
        currency: 'USD',
        items: [
            { description: 'Annual License: ARSP Omnichannel CRM (450 Seats)', quantity: 450, rate: 120, amount: 54000 },
            { description: 'Annual License: AI RAG Dedicated Cluster', quantity: 1, rate: 78500, amount: 78500 },
        ],
    },
    {
        id: 'inv-acme-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        invoiceNumber: 'INV-2026-0889',
        orderId: 'ord-acme-2',
        issueDate: '2026-08-16',
        dueDate: '2026-09-30',
        subtotal: 21600,
        tax: 1836,
        totalAmount: 23436,
        paidAmount: 0,
        balanceDue: 23436,
        paymentStatus: 'Pending',
        status: 'Sent',
        currency: 'USD',
        items: [
            { description: 'Add-on License: Data Hygiene & Deduplication Engine', quantity: 1, rate: 21600, amount: 21600 }
        ],
    }
];
const memoryPayments = [
    {
        id: 'pay-acme-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        paymentNumber: 'PAY-2026-0041',
        invoiceId: 'inv-acme-1',
        invoiceNumber: 'INV-2026-0104',
        paymentDate: '2026-01-18',
        amount: 143762.5,
        paymentMethod: 'Wire Transfer',
        transactionId: 'WIRE-US-993821049',
        referenceId: 'REF-FTV-2026-01',
        status: 'Success',
    }
];
const memoryContracts = [
    {
        id: 'ctr-acme-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        contractNumber: 'CTR-2026-FTV-01',
        contractType: 'Master Services Agreement',
        title: 'Enterprise Software & Cloud AI Services Agreement',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        contractValue: 148000,
        terms: 'Net-30 payment terms, 99.99% uptime guarantee, Dedicated Technical Account Manager included.',
        renewalStatus: 'Upcoming',
        status: 'Active',
        documentUrl: '/documents/contracts/CTR-2026-FTV-01.pdf',
    }
];
const memoryQuotes = [
    {
        id: 'quo-acme-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        quoteNumber: 'Q-2026-0902',
        title: 'Multi-Region High Availability & Security Governance Add-on',
        date: '2026-09-20',
        expirationDate: '2026-10-31',
        items: [
            { productName: 'ARSP Enterprise Governance & Compliance Suite', quantity: 1, unitPrice: 28000, discount: 2800, total: 25200 },
            { productName: 'Multi-Region Disaster Recovery Standby Cluster', quantity: 1, unitPrice: 18000, discount: 1800, total: 16200 },
        ],
        subtotal: 46000,
        discount: 4600,
        tax: 3519,
        total: 44919,
        approvalStatus: 'Approved',
        acceptanceStatus: 'Sent',
        preparedBy: 'Liam Cooper',
    }
];
const memorySalesHistory = [
    {
        id: 'sale-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        type: 'Deal Won',
        title: 'FY2026 Enterprise Core Migration & Voice AI',
        value: 148000,
        stage: 'Closed Won',
        probability: 100,
        date: '2026-01-02',
        ownerName: 'Liam Cooper',
        outcome: 'Contract signed for 1 year with auto-renewal clause.',
    },
    {
        id: 'sale-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        type: 'Opportunity',
        title: 'Governance Suite & High Availability Expansion',
        value: 44919,
        stage: 'Proposal Sent',
        probability: 80,
        date: '2026-09-20',
        ownerName: 'Liam Cooper',
        notes: 'CTO reviewed security spec. Awaiting CFO sign-off.',
    }
];
const memoryCommunications = [
    {
        id: 'comm-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        channel: 'Video Meeting',
        subject: 'Quarterly Executive Business Review & AI Adoption Roadmap',
        summary: 'Reviewed 91.5% seat utilization and RAG search response latency. CTO Elena Rostova expressed high satisfaction and requested HA quote.',
        participants: ['Liam Cooper (Sales Executive)', 'Elena Rostova (CTO)', 'Marcus Vance (VP Finance)'],
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        date: 'Today, 11:30 AM',
        status: 'Completed',
        direction: 'Inbound',
    },
    {
        id: 'comm-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        channel: 'Email',
        subject: 'Follow-up: Architecture Whitepaper & Quote Q-2026-0902',
        summary: 'Sent formal quotation for Governance suite and DR standby node alongside SOC2 Type II compliance pack.',
        participants: ['Liam Cooper', 'Elena Rostova'],
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        date: 'Sep 26, 2026 04:15 PM',
        status: 'Completed',
        direction: 'Outbound',
    }
];
const memoryActivities = [
    {
        id: 'act-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        activityType: 'Executive Review',
        title: 'Deliver Governance Add-on Proposal Presentation to Finance Committee',
        description: 'Present ROI calculations and compliance guarantees directly to Marcus Vance.',
        assignedToId: 'u-liam',
        assignedToName: 'Liam Cooper',
        dueDate: '2026-10-05',
        priority: 'High',
        status: 'Pending',
        relatedRecordId: 'quo-acme-1',
        relatedRecordType: 'Quote',
    },
    {
        id: 'act-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        activityType: 'Follow-up',
        title: 'Confirm payment receipt for pending invoice INV-2026-0889',
        description: 'Check wire transaction status with accounts receivable.',
        assignedToId: 'u-liam',
        assignedToName: 'Liam Cooper',
        dueDate: '2026-09-30',
        priority: 'Medium',
        status: 'In Progress',
    }
];
const memoryTickets = [
    {
        id: 'tkt-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        ticketNumber: 'TKT-8841',
        subject: 'SIP Trunking intermittent packet drop during peak 10 AM trading hours',
        description: 'Customer reported 1.2% jitter on incoming voice desk calls between 10:00 and 10:25 AM EST.',
        priority: 'High',
        severity: 'Severity 2 (Degraded)',
        slaStatus: 'Within SLA',
        status: 'In Progress',
        assignedTeam: 'Tier 3 Engineering',
        assignedOwner: 'Devon Patel (SRE)',
        createdDate: '2026-09-28T14:15:00.000Z',
        updatedDate: '2026-09-29T08:30:00.000Z',
    },
    {
        id: 'tkt-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        ticketNumber: 'TKT-7612',
        subject: 'SSO SAML Metadata certificate renewal confirmation',
        description: 'Updated IdP metadata certificate for Okta single sign-on.',
        priority: 'Low',
        severity: 'Severity 4 (General)',
        slaStatus: 'Within SLA',
        status: 'Resolved',
        assignedTeam: 'Customer Success',
        assignedOwner: 'Sarah Jenkins',
        createdDate: '2026-08-10T10:00:00.000Z',
        updatedDate: '2026-08-10T11:45:00.000Z',
        resolution: 'Successfully verified certificate handshake with Okta IdP.',
    }
];
const memoryUsage = {
    'cust-acme-1': {
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        productName: 'ARSP Omnichannel Suite & AI Engine',
        activeUsers: 412,
        totalLicenses: 450,
        usedLicenses: 412,
        usagePercent: 91.6,
        consumptionUnits: 'Active User Seats',
        currentConsumption: 412,
        quotaLimit: 450,
        usageTrend: 'Increasing',
        monthlyHistory: [
            { month: 'Apr', usagePercent: 78, activeUsers: 351 },
            { month: 'May', usagePercent: 82, activeUsers: 369 },
            { month: 'Jun', usagePercent: 86, activeUsers: 387 },
            { month: 'Jul', usagePercent: 88, activeUsers: 396 },
            { month: 'Aug', usagePercent: 89, activeUsers: 401 },
            { month: 'Sep', usagePercent: 91.6, activeUsers: 412 },
        ]
    }
};
const memoryRenewals = [
    {
        id: 'ren-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        contractId: 'ctr-acme-1',
        productName: 'Enterprise Core Software & AI Dedicated Cluster',
        renewalDate: '2026-12-31',
        daysUntilRenewal: 93,
        currentContractValue: 148000,
        renewalTargetValue: 192919, // Including proposed expansion
        renewalStatus: 'Upcoming',
        ownerId: 'u-liam',
        ownerName: 'Liam Cooper',
        probability: 90,
    }
];
const memoryFeedback = [
    {
        id: 'fb-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        feedbackText: 'The autonomous RAG vector search has accelerated our compliance research by over 60%. Highly recommend the platform.',
        source: 'Executive Check-in',
        date: '2026-09-20',
        type: 'NPS',
        sentiment: 'Positive',
        ratingScore: 10,
        status: 'Closed',
        contactName: 'Elena Rostova (CTO)',
    }
];
const memoryDocuments = [
    {
        id: 'doc-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'Master_Services_Agreement_CTR_2026_FTV.pdf',
        category: 'Contracts',
        uploadedBy: 'Liam Cooper',
        uploadDate: '2026-01-02',
        version: 'v1.2 (Executed)',
        fileSize: '2.4 MB',
        mimeType: 'application/pdf',
        status: 'Active',
        accessLevel: 'Internal Only',
        downloadUrl: '/files/contracts/Master_Services_Agreement_CTR_2026_FTV.pdf',
    },
    {
        id: 'doc-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'Invoice_INV_2026_0104_Paid.pdf',
        category: 'Invoices',
        uploadedBy: 'System Automated',
        uploadDate: '2026-01-03',
        version: 'v1.0',
        fileSize: '340 KB',
        mimeType: 'application/pdf',
        status: 'Active',
        accessLevel: 'Customer Accessible',
        downloadUrl: '/files/invoices/Invoice_INV_2026_0104.pdf',
    },
    {
        id: 'doc-3',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        name: 'SOC2_Type_II_Compliance_Certificate.pdf',
        category: 'Agreements',
        uploadedBy: 'Security Team',
        uploadDate: '2026-03-12',
        version: 'v2026.1',
        fileSize: '4.8 MB',
        mimeType: 'application/pdf',
        status: 'Active',
        accessLevel: 'Customer Accessible',
        downloadUrl: '/files/compliance/SOC2_Type_II_Compliance_Certificate.pdf',
    }
];
const memoryNotes = [
    {
        id: 'note-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        title: 'INTERNAL ONLY: FY2027 Budget Cycle Alignment',
        content: 'Elena confirmed their board approved a 25% expansion in AI tooling for Q1 2027. We should schedule the expansion contract signing before Thanksgiving to lock in annual quota.',
        isInternalOnly: true,
        isPinned: true,
        createdBy: 'Liam Cooper (Sales Executive)',
        createdById: 'u-liam',
        createdAt: '2026-09-22T14:00:00.000Z',
        updatedAt: '2026-09-22T14:00:00.000Z',
    }
];
const memoryTeam = [
    {
        id: 'tm-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        role: 'Sales Executive',
        userId: 'u-liam',
        name: 'Liam Cooper',
        email: 'sales.exec@acme.com',
        phone: '+1 (555) 301-4490',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        availability: 'Available',
    },
    {
        id: 'tm-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        role: 'Account Manager',
        userId: 'u-sophia',
        name: 'Sophia Sterling',
        email: 'sophia.sterling@acme.com',
        phone: '+1 (555) 301-8812',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
        availability: 'Available',
    },
    {
        id: 'tm-3',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        role: 'Support Owner',
        userId: 'u-devon',
        name: 'Devon Patel',
        email: 'devon.patel@acme.com',
        phone: '+1 (555) 301-9021',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        availability: 'In Meeting',
    },
    {
        id: 'tm-4',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        role: 'Technical Owner',
        userId: 'u-zack',
        name: 'Zack Miller',
        email: 'zack.miller@acme.com',
        phone: '+1 (555) 301-6677',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        availability: 'Available',
    }
];
const memoryAIInsights = [
    {
        id: 'ai-ins-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        category: 'Upsell Signals',
        title: 'Seat Allocation Reaching 91.6% — Imminent Capacity Limit',
        summary: 'Current license utilization is 412 out of 450 seats. With an average onboarding velocity of 12 agents per month, this account will hit capacity in approximately 22 days.',
        reason: 'Calculated from historical agent provisioning trends over the last 90 days.',
        source: 'Autonomous License Telemetry & Usage Analyzer',
        confidenceScore: 94,
        recommendedAction: 'Propose proactive 100-seat expansion tier add-on before end of current quarter.',
        generatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
        id: 'ai-ins-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        category: 'Renewal Reminders',
        title: 'Annual Contract Renewal Window Approaching (93 Days Remaining)',
        summary: 'Annual Master Services Agreement expires on Dec 31, 2026. Account health is 92/100 and relationship with CTO Elena Rostova is strong.',
        reason: 'Contract expiration timeline and high NPS (10/10) signals high renewal likelihood.',
        source: 'Renewal Risk & Pipeline Forecasting Model',
        confidenceScore: 96,
        recommendedAction: 'Combine annual renewal with pending high-availability quote Q-2026-0902 for a multi-year commitment.',
        generatedAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    }
];
const memoryAuditLogs = [
    {
        id: 'aud-101',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-09-20T14:20:00.000Z',
        actorId: 'u-liam',
        actorName: 'Liam Cooper',
        actorRole: 'Sales Executive',
        resource: 'Quote Q-2026-0902',
        action: 'CREATE',
        fieldChanged: 'Status',
        previousValue: 'None',
        newValue: 'Approved',
        source: 'Web App',
        ipAddress: '192.168.1.45',
    },
    {
        id: 'aud-102',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-09-22T14:00:00.000Z',
        actorId: 'u-liam',
        actorName: 'Liam Cooper',
        actorRole: 'Sales Executive',
        resource: 'Internal Notes',
        action: 'CREATE',
        fieldChanged: 'Pinned Note',
        previousValue: '',
        newValue: 'FY2027 Budget Cycle Alignment',
        source: 'Web App',
        ipAddress: '192.168.1.45',
    }
];
const memoryPermissions = [
    {
        id: 'perm-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        roleName: 'Sales Executive',
        userEmail: 'sales.exec@acme.com',
        canView: true,
        canCreate: true,
        canEdit: true,
        canDelete: false,
        canExport: true,
        financialAccess: true,
        documentAccess: true,
        aiAccess: true,
        grantedBy: 'Organization Admin',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'perm-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        roleName: 'Customer / Client',
        canView: true,
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canExport: false,
        financialAccess: true,
        documentAccess: true,
        aiAccess: false,
        grantedBy: 'Platform Admin',
        updatedAt: '2026-01-01T00:00:00.000Z',
    }
];
const memoryTimeline = [
    {
        id: 'time-1',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: 'Today, 11:30 AM',
        type: 'Communication',
        title: 'Executive Video Meeting Completed',
        description: 'Quarterly Executive Business Review with CTO Elena Rostova.',
        actor: 'Liam Cooper',
    },
    {
        id: 'time-2',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-09-28T14:15:00.000Z',
        type: 'Ticket Created',
        title: 'Support Ticket TKT-8841 Raised',
        description: 'SIP trunking intermittent latency during peak trading window.',
        actor: 'Sophia Patel',
    },
    {
        id: 'time-3',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-09-20T16:00:00.000Z',
        type: 'Feedback Received',
        title: 'Positive NPS Feedback Received',
        description: '10/10 Score: "The autonomous RAG vector search has accelerated our compliance research by over 60%."',
        actor: 'Elena Rostova',
    },
    {
        id: 'time-4',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-09-20T14:20:00.000Z',
        type: 'Quote Sent',
        title: 'High Availability Quote Q-2026-0902 Dispatched',
        description: 'Total $44,919 proposal for Governance Suite & Multi-Region Standby.',
        actor: 'Liam Cooper',
    },
    {
        id: 'time-5',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-01-18T10:00:00.000Z',
        type: 'Payment Received',
        title: 'Payment Received: $143,762.50 via Wire Transfer',
        description: 'Settled invoice INV-2026-0104 in full.',
        actor: 'Banking Clearing House',
    },
    {
        id: 'time-6',
        accountId: 'cust-acme-1',
        organizationId: 'tenant-acme',
        timestamp: '2026-01-02T12:00:00.000Z',
        type: 'Contract Signed',
        title: 'Master Services Agreement Executed',
        description: 'Signed 1-year enterprise agreement ($148,000 ARR).',
        actor: 'Elena Rostova & Liam Cooper',
    }
];
// ==============================================================================
// Customer Service Layer with Real Authoritative Dynamic Calculations
// ==============================================================================
export class CustomerService {
    /**
     * Helper to append an immutable audit log entry
     */
    static recordAudit(accountId, organizationId, actor, resource, action, fieldChanged, previousValue, newValue) {
        const audit = {
            id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
            accountId,
            organizationId,
            timestamp: new Date().toISOString(),
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            resource,
            action,
            fieldChanged,
            previousValue,
            newValue,
            source: 'Web App',
            ipAddress: actor.ipAddress || '127.0.0.1',
        };
        memoryAuditLogs.unshift(audit);
        // Also add to timeline if notable
        if (action === 'CREATE' || action === 'STATUS_CHANGE') {
            memoryTimeline.unshift({
                id: `time-${Date.now().toString(36)}`,
                accountId,
                organizationId,
                timestamp: new Date().toISOString(),
                type: 'Customer Information Updated',
                title: `${action}: ${resource}`,
                description: fieldChanged ? `${fieldChanged} changed to ${newValue}` : `${resource} was modified.`,
                actor: actor.name,
            });
        }
        customerEventEmitter.emit('customer-update', {
            type: 'audit-log',
            accountId,
            organizationId,
            audit,
        });
    }
    /**
     * Calculate customer health based on actual signals
     */
    static calculateHealth(accountId, organizationId) {
        const tickets = memoryTickets.filter(t => t.accountId === accountId && t.status !== 'Closed' && t.status !== 'Resolved');
        const urgentTickets = tickets.filter(t => t.priority === 'Urgent' || t.severity.includes('Severity 1'));
        const overdueInvoices = memoryInvoices.filter(i => i.accountId === accountId && i.paymentStatus === 'Overdue');
        const usage = memoryUsage[accountId];
        const renewals = memoryRenewals.filter(r => r.accountId === accountId);
        const signals = [];
        // 1. Open Issues Signal
        let issuesScore = 100;
        if (urgentTickets.length > 0)
            issuesScore -= 40 * urgentTickets.length;
        if (tickets.length > 2)
            issuesScore -= 15 * (tickets.length - 2);
        issuesScore = Math.max(10, Math.min(100, issuesScore));
        signals.push({
            dimension: 'Open Issues',
            score: issuesScore,
            weight: 0.25,
            status: issuesScore >= 80 ? 'HEALTHY' : issuesScore >= 50 ? 'NEEDS_ATTENTION' : 'CRITICAL',
            finding: tickets.length === 0 ? 'Zero open unresolved incidents.' : `${tickets.length} open tickets (${urgentTickets.length} critical).`,
            metricLabel: 'Open Tickets',
            metricValue: `${tickets.length}`,
        });
        // 2. Product Usage Signal
        let usageScore = 85;
        if (usage) {
            if (usage.usagePercent > 80)
                usageScore = 95;
            else if (usage.usagePercent > 50)
                usageScore = 80;
            else
                usageScore = 40;
        }
        signals.push({
            dimension: 'Product Usage',
            score: usageScore,
            weight: 0.20,
            status: usageScore >= 80 ? 'HEALTHY' : usageScore >= 50 ? 'NEEDS_ATTENTION' : 'CRITICAL',
            finding: usage ? `Active consumption at ${usage.usagePercent}% capacity.` : 'Standard usage telemetry active.',
            metricLabel: 'Usage Quota',
            metricValue: usage ? `${usage.usagePercent}%` : 'N/A',
        });
        // 3. Payment Status Signal
        let paymentScore = overdueInvoices.length > 0 ? 30 : 95;
        signals.push({
            dimension: 'Payment Status',
            score: paymentScore,
            weight: 0.20,
            status: paymentScore >= 80 ? 'HEALTHY' : paymentScore >= 50 ? 'NEEDS_ATTENTION' : 'CRITICAL',
            finding: overdueInvoices.length > 0 ? `${overdueInvoices.length} overdue invoices pending.` : 'All invoices settled or in terms.',
            metricLabel: 'Overdue Invoices',
            metricValue: `${overdueInvoices.length}`,
        });
        // 4. Renewals Signal
        let renewalScore = 90;
        if (renewals.length > 0 && renewals[0].daysUntilRenewal < 30 && renewals[0].renewalStatus !== 'Renewed') {
            renewalScore = 60;
        }
        signals.push({
            dimension: 'Renewals',
            score: renewalScore,
            weight: 0.15,
            status: renewalScore >= 80 ? 'HEALTHY' : renewalScore >= 50 ? 'NEEDS_ATTENTION' : 'CRITICAL',
            finding: renewals.length > 0 ? `${renewals[0].daysUntilRenewal} days remaining on contract.` : 'No imminent renewal risk.',
            metricLabel: 'Renewal Days',
            metricValue: renewals.length > 0 ? `${renewals[0].daysUntilRenewal}d` : 'N/A',
        });
        // 5. Engagement & Recent Activity Signal
        const recentComm = memoryCommunications.filter(c => c.accountId === accountId);
        let engagementScore = recentComm.length >= 2 ? 95 : recentComm.length === 1 ? 80 : 55;
        signals.push({
            dimension: 'Engagement',
            score: engagementScore,
            weight: 0.20,
            status: engagementScore >= 80 ? 'HEALTHY' : engagementScore >= 50 ? 'NEEDS_ATTENTION' : 'CRITICAL',
            finding: recentComm.length > 0 ? `Active executive touchpoints maintained (${recentComm.length} recorded).` : 'No recent touchpoints logged this month.',
            metricLabel: 'Touchpoints',
            metricValue: `${recentComm.length}`,
        });
        // Weighted average
        const totalScore = Math.round(signals.reduce((acc, sig) => acc + sig.score * sig.weight, 0));
        const status = totalScore >= 80 ? 'HEALTHY' : totalScore >= 60 ? 'NEEDS_ATTENTION' : 'CRITICAL';
        return { score: totalScore, status, signals, dimensions: signals, updatedAt: new Date().toISOString() };
    }
    // ============================================================================
    // 1. Account Overview & Customer 360 Aggregate
    // ============================================================================
    static getAccounts(organizationId, filterOwnerId) {
        const coreCustomers = crmDataCore.getCustomers({ organizationId });
        const coreMapped = coreCustomers.map(c => ({
            id: c.id,
            organizationId: c.organizationId,
            name: c.companyName || c.name,
            legalName: c.legalName || c.name,
            accountType: c.accountType,
            tier: c.tier,
            industry: c.industry,
            region: c.region,
            status: c.status,
            ownerId: c.ownerId,
            ownerName: c.ownerName,
            ownerEmail: c.ownerEmail,
            logoUrl: c.logoUrl,
            website: c.website,
            phone: c.phone,
            email: c.email,
            address: c.address,
            taxId: c.taxId,
            registrationNumber: c.registrationNumber,
            companySize: c.companySize,
            timezone: c.timezone,
            currency: c.currency,
            annualRevenue: c.annualRevenue,
            totalContractValue: c.totalContractValue,
            openOrdersCount: c.openOrdersCount,
            activeSubscriptionsCount: c.activeSubscriptionsCount,
            openTicketsCount: c.openTicketsCount,
            healthScore: c.healthScore,
            healthStatus: c.healthStatus,
            customerSince: c.customerSince,
            lastActivity: c.lastActivity,
            lastContact: c.lastContact,
            createdAt: c.createdAt,
            updatedAt: c.updatedAt,
        }));
        let accounts = [
            ...coreMapped,
            ...memoryAccounts.filter(a => a.organizationId === organizationId && !coreMapped.some(cm => cm.id === a.id))
        ];
        if (filterOwnerId) {
            accounts = accounts.filter(a => a.ownerId === filterOwnerId);
        }
        return accounts.map(acc => {
            const health = this.calculateHealth(acc.id, organizationId);
            const orders = crmDataCore.getOrders({ organizationId, accountId: acc.id }).concat(memoryOrders.filter(o => o.accountId === acc.id));
            const openOrders = orders.filter(o => o.status !== 'Fulfilled' && o.status !== 'Cancelled');
            const subs = memorySubscriptions.filter(s => s.accountId === acc.id && s.status === 'Active');
            const tickets = crmDataCore.getTickets({ organizationId, accountId: acc.id }).concat(memoryTickets.filter(t => t.accountId === acc.id));
            const openTickets = tickets.filter(t => t.status !== 'Closed' && t.status !== 'Resolved');
            return {
                ...acc,
                healthScore: health.score,
                healthStatus: health.status,
                openOrdersCount: openOrders.length,
                activeSubscriptionsCount: subs.length,
                openTicketsCount: openTickets.length,
            };
        });
    }
    static getAccountById(id, organizationId) {
        let acc = memoryAccounts.find(a => a.id === id && a.organizationId === organizationId);
        if (!acc) {
            const coreCust = crmDataCore.getCustomerById(id);
            if (coreCust) {
                acc = {
                    id: coreCust.id,
                    organizationId: coreCust.organizationId,
                    name: coreCust.companyName || coreCust.name,
                    legalName: coreCust.legalName || coreCust.name,
                    accountType: coreCust.accountType,
                    tier: coreCust.tier,
                    industry: coreCust.industry,
                    region: coreCust.region,
                    status: coreCust.status,
                    ownerId: coreCust.ownerId,
                    ownerName: coreCust.ownerName,
                    ownerEmail: coreCust.ownerEmail,
                    logoUrl: coreCust.logoUrl,
                    website: coreCust.website,
                    phone: coreCust.phone,
                    email: coreCust.email,
                    address: coreCust.address,
                    taxId: coreCust.taxId,
                    registrationNumber: coreCust.registrationNumber,
                    companySize: coreCust.companySize,
                    timezone: coreCust.timezone,
                    currency: coreCust.currency,
                    annualRevenue: coreCust.annualRevenue,
                    totalContractValue: coreCust.totalContractValue,
                    openOrdersCount: coreCust.openOrdersCount,
                    activeSubscriptionsCount: coreCust.activeSubscriptionsCount,
                    openTicketsCount: coreCust.openTicketsCount,
                    healthScore: coreCust.healthScore,
                    healthStatus: coreCust.healthStatus,
                    customerSince: coreCust.customerSince,
                    lastActivity: coreCust.lastActivity,
                    lastContact: coreCust.lastContact,
                    createdAt: coreCust.createdAt,
                    updatedAt: coreCust.updatedAt,
                };
            }
        }
        if (!acc)
            return null;
        const health = this.calculateHealth(id, organizationId);
        const orders = crmDataCore.getOrders({ organizationId, accountId: id }).concat(memoryOrders.filter(o => o.accountId === id));
        const openOrders = orders.filter(o => o.status !== 'Fulfilled' && o.status !== 'Cancelled');
        const subs = memorySubscriptions.filter(s => s.accountId === id && s.status === 'Active');
        const tickets = crmDataCore.getTickets({ organizationId, accountId: id }).concat(memoryTickets.filter(t => t.accountId === id));
        const openTickets = tickets.filter(t => t.status !== 'Closed' && t.status !== 'Resolved');
        return {
            ...acc,
            healthScore: health.score,
            healthStatus: health.status,
            openOrdersCount: openOrders.length,
            activeSubscriptionsCount: subs.length,
            openTicketsCount: openTickets.length,
        };
    }
    static createAccount(payload, actor) {
        const newAccount = {
            id: `cust-acme-${Date.now().toString(36)}`,
            organizationId: payload.organizationId || actor.tenantId || 'tenant-acme',
            name: payload.name || 'Untitled Enterprise Customer',
            legalName: payload.legalName || payload.name,
            accountType: payload.accountType || 'Enterprise',
            tier: payload.tier || 'Tier 2',
            industry: payload.industry || 'Technology',
            region: payload.region || 'North America',
            status: payload.status || 'Active',
            ownerId: payload.ownerId || actor.id,
            ownerName: payload.ownerName || actor.name,
            ownerEmail: payload.ownerEmail || actor.email,
            logoUrl: payload.logoUrl || 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=150',
            website: payload.website || 'https://example.com',
            phone: payload.phone || '+1 555-000-0000',
            email: payload.email || 'contact@example.com',
            address: payload.address || {
                street: '100 Enterprise Blvd',
                city: 'New York',
                state: 'NY',
                postalCode: '10001',
                country: 'United States',
            },
            taxId: payload.taxId || 'PENDING',
            registrationNumber: payload.registrationNumber || 'PENDING',
            companySize: payload.companySize || '100-500 Employees',
            timezone: payload.timezone || 'America/New_York (EST)',
            currency: payload.currency || 'USD ($)',
            annualRevenue: payload.annualRevenue || 0,
            totalContractValue: payload.totalContractValue || 0,
            openOrdersCount: 0,
            activeSubscriptionsCount: 0,
            openTicketsCount: 0,
            healthScore: 90,
            healthStatus: 'HEALTHY',
            customerSince: new Date().toISOString().split('T')[0],
            lastActivity: 'Account onboarded into ARSP CRM',
            lastContact: 'Today',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        memoryAccounts.unshift(newAccount);
        this.recordAudit(newAccount.id, newAccount.organizationId, actor, `Customer Account: ${newAccount.name}`, 'CREATE');
        // Sync to authoritative crmDataCore
        crmDataCore.createCustomer(newAccount, { id: actor.id || 'u-liam', name: actor.name || 'Liam Cooper', role: actor.role || 'Sales Executive' });
        customerEventEmitter.emit('customer-update', {
            type: 'account-created',
            account: newAccount,
        });
        return newAccount;
    }
    static updateAccount(id, updates, actor) {
        const idx = memoryAccounts.findIndex(a => a.id === id);
        if (idx === -1)
            return null;
        const previous = { ...memoryAccounts[idx] };
        memoryAccounts[idx] = {
            ...memoryAccounts[idx],
            ...updates,
            updatedAt: new Date().toISOString(),
        };
        // Sync to authoritative crmDataCore
        crmDataCore.updateCustomer(id, updates, { id: actor.id || 'u-liam', name: actor.name || 'Liam Cooper', role: actor.role || 'Sales Executive' });
        this.recordAudit(id, memoryAccounts[idx].organizationId, actor, `Customer Account: ${memoryAccounts[idx].name}`, 'UPDATE', 'Account Details', JSON.stringify(previous), JSON.stringify(memoryAccounts[idx]));
        customerEventEmitter.emit('customer-update', {
            type: 'account-updated',
            account: memoryAccounts[idx],
        });
        return memoryAccounts[idx];
    }
    // ============================================================================
    // 2. Customer Details Breakdown
    // ============================================================================
    static getCustomerDetails(accountId, organizationId) {
        const acc = this.getAccountById(accountId, organizationId);
        if (!acc)
            return null;
        return {
            general: {
                name: acc.name,
                legalName: acc.legalName,
                accountType: acc.accountType,
                tier: acc.tier,
                industry: acc.industry,
                companySize: acc.companySize,
                website: acc.website,
                email: acc.email,
                phone: acc.phone,
            },
            business: {
                annualRevenue: acc.annualRevenue,
                totalContractValue: acc.totalContractValue,
                currency: acc.currency,
                ownerName: acc.ownerName,
                ownerEmail: acc.ownerEmail,
                customerSince: acc.customerSince,
                status: acc.status,
            },
            legal: {
                registrationNumber: acc.registrationNumber,
                taxId: acc.taxId,
                legalJurisdiction: acc.address.country,
            },
            tax: {
                taxId: acc.taxId,
                taxExempt: false,
                taxJurisdiction: `${acc.address.state}, ${acc.address.country}`,
            },
            location: {
                ...acc.address,
                timezone: acc.timezone,
                region: acc.region,
            }
        };
    }
    // ============================================================================
    // 3. Contacts
    // ============================================================================
    static getContacts(accountId, organizationId) {
        return memoryContacts.filter(c => c.accountId === accountId && c.organizationId === organizationId);
    }
    static createContact(accountId, payload, actor) {
        const newContact = {
            id: `cnt-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            name: payload.name || 'Unnamed Contact',
            designation: payload.designation || 'Specialist',
            department: payload.department || 'Operations',
            email: payload.email || 'contact@example.com',
            phone: payload.phone || '+1 555-000-0000',
            contactType: payload.contactType || 'Operations',
            isDecisionMaker: !!payload.isDecisionMaker,
            isPrimary: !!payload.isPrimary,
            avatar: payload.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            status: 'Active',
            createdAt: new Date().toISOString(),
        };
        memoryContacts.unshift(newContact);
        this.recordAudit(accountId, newContact.organizationId, actor, `Contact: ${newContact.name}`, 'CREATE');
        customerEventEmitter.emit('customer-update', {
            type: 'contact-created',
            accountId,
            contact: newContact,
        });
        return newContact;
    }
    static updateContact(contactId, updates, actor) {
        const idx = memoryContacts.findIndex(c => c.id === contactId);
        if (idx === -1)
            return null;
        memoryContacts[idx] = { ...memoryContacts[idx], ...updates };
        this.recordAudit(memoryContacts[idx].accountId, memoryContacts[idx].organizationId, actor, `Contact: ${memoryContacts[idx].name}`, 'UPDATE');
        return memoryContacts[idx];
    }
    static deleteContact(contactId, actor) {
        const idx = memoryContacts.findIndex(c => c.id === contactId);
        if (idx === -1)
            return false;
        const removed = memoryContacts.splice(idx, 1)[0];
        this.recordAudit(removed.accountId, removed.organizationId, actor, `Contact: ${removed.name}`, 'DELETE');
        return true;
    }
    // ============================================================================
    // 4, 5, 6, 7. Products, Catalog, Pricing, Purchased Products
    // ============================================================================
    static getCustomerProducts(accountId, organizationId) {
        return memoryCustomerProducts.filter(p => p.accountId === accountId && p.organizationId === organizationId);
    }
    static getCatalog() {
        return memoryCatalog;
    }
    static getPricingRules(accountId, organizationId) {
        return memoryPricingRules.filter(p => p.accountId === accountId && p.organizationId === organizationId);
    }
    static addPricingRule(accountId, payload, actor) {
        const newPrice = {
            id: `price-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            productId: payload.productId || 'cat-prod-1',
            productName: payload.productName || 'Custom Line Item',
            listPrice: payload.listPrice || 1000,
            customerPrice: payload.customerPrice || 900,
            negotiatedDiscountPercent: payload.negotiatedDiscountPercent || 10,
            taxRatePercent: payload.taxRatePercent || 8.5,
            currency: payload.currency || 'USD',
            effectiveFrom: payload.effectiveFrom || new Date().toISOString().split('T')[0],
            effectiveTo: payload.effectiveTo || '2026-12-31',
            notes: payload.notes,
        };
        memoryPricingRules.unshift(newPrice);
        this.recordAudit(accountId, newPrice.organizationId, actor, `Pricing: ${newPrice.productName}`, 'CREATE');
        return newPrice;
    }
    // ============================================================================
    // 8. Subscriptions
    // ============================================================================
    static getSubscriptions(accountId, organizationId) {
        return memorySubscriptions.filter(s => s.accountId === accountId && s.organizationId === organizationId);
    }
    static createSubscription(accountId, payload, actor) {
        const newSub = {
            id: `sub-acme-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            subscriptionNumber: `SUB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            plan: payload.plan || 'Enterprise Plus',
            productName: payload.productName || 'Enterprise Subscription',
            billingCycle: payload.billingCycle || 'Annually',
            quantity: payload.quantity || 1,
            recurringAmount: payload.recurringAmount || 12000,
            startDate: payload.startDate || new Date().toISOString().split('T')[0],
            endDate: payload.endDate || '2027-12-31',
            renewalDate: payload.renewalDate || '2027-12-31',
            autoRenew: payload.autoRenew !== false,
            status: payload.status || 'Active',
        };
        memorySubscriptions.unshift(newSub);
        this.recordAudit(accountId, newSub.organizationId, actor, `Subscription: ${newSub.subscriptionNumber}`, 'CREATE');
        return newSub;
    }
    static updateSubscriptionStatus(subId, status, actor) {
        const sub = memorySubscriptions.find(s => s.id === subId);
        if (!sub)
            return null;
        const oldStatus = sub.status;
        sub.status = status;
        this.recordAudit(sub.accountId, sub.organizationId, actor, `Subscription: ${sub.subscriptionNumber}`, 'STATUS_CHANGE', 'Status', oldStatus, status);
        return sub;
    }
    // ============================================================================
    // 9, 10, 11, 12, 13. Orders, Invoices, Payments, Contracts, Quotes
    // ============================================================================
    static getOrders(accountId, organizationId) {
        const local = memoryOrders.filter(o => (!accountId || o.accountId === accountId) && (!organizationId || o.organizationId === organizationId));
        const coreOrders = crmDataCore.getOrders({ organizationId, accountId: accountId || undefined });
        const localIds = new Set(local.map(o => o.id));
        const merged = [...local];
        for (const co of coreOrders) {
            if (!localIds.has(co.id)) {
                merged.push({
                    id: co.id,
                    accountId: co.accountId,
                    organizationId: co.organizationId,
                    orderNumber: co.orderNumber,
                    orderDate: co.orderDate,
                    productsSummary: co.productsSummary || 'Enterprise Software Order',
                    lineItems: co.lineItems || [{ productName: 'Enterprise Platform', quantity: 1, unitPrice: co.subtotal, subtotal: co.subtotal }],
                    quantityTotal: co.quantityTotal || 1,
                    subtotal: co.subtotal,
                    discountAmount: co.discountAmount || 0,
                    taxAmount: co.taxAmount || 0,
                    totalAmount: co.totalAmount,
                    status: co.status || 'Processing',
                    paymentStatus: co.paymentStatus || 'Pending',
                    ownerId: co.ownerId || 'u-liam',
                    ownerName: co.ownerName || 'Liam Cooper',
                });
            }
        }
        return merged;
    }
    static createOrder(accountId, payload, actor) {
        const subtotal = payload.subtotal || 10000;
        const discount = payload.discountAmount || 0;
        const tax = payload.taxAmount || subtotal * 0.085;
        const total = subtotal - discount + tax;
        const newOrder = {
            id: `ord-acme-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            orderNumber: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            orderDate: new Date().toISOString().split('T')[0],
            productsSummary: payload.productsSummary || 'Enterprise Software Order',
            lineItems: payload.lineItems || [{ productName: 'Enterprise Platform', quantity: 1, unitPrice: subtotal, subtotal }],
            quantityTotal: payload.quantityTotal || 1,
            subtotal,
            discountAmount: discount,
            taxAmount: tax,
            totalAmount: total,
            status: payload.status || 'Processing',
            paymentStatus: payload.paymentStatus || 'Pending',
            ownerId: actor.id,
            ownerName: actor.name,
            contractId: payload.contractId,
        };
        memoryOrders.unshift(newOrder);
        this.recordAudit(accountId, newOrder.organizationId, actor, `Order: ${newOrder.orderNumber}`, 'CREATE');
        // Sync to authoritative crmDataCore
        crmDataCore.createOrder({
            id: newOrder.id,
            accountId: newOrder.accountId,
            organizationId: newOrder.organizationId,
            orderNumber: newOrder.orderNumber,
            orderDate: newOrder.orderDate,
            productsSummary: newOrder.productsSummary,
            lineItems: newOrder.lineItems,
            quantityTotal: newOrder.quantityTotal,
            subtotal: newOrder.subtotal,
            discountAmount: newOrder.discountAmount,
            taxAmount: newOrder.taxAmount,
            totalAmount: newOrder.totalAmount,
            status: newOrder.status,
            paymentStatus: newOrder.paymentStatus,
            ownerId: newOrder.ownerId,
            ownerName: newOrder.ownerName,
        }, { id: actor.id || 'u-liam', name: actor.name || 'Liam Cooper', role: actor.role || 'Sales Executive' });
        customerEventEmitter.emit('customer-update', {
            type: 'order-created',
            accountId,
            order: newOrder,
        });
        return newOrder;
    }
    static getInvoices(accountId, organizationId) {
        const local = memoryInvoices.filter(i => (!accountId || i.accountId === accountId) && (!organizationId || i.organizationId === organizationId));
        const coreInvoices = crmDataCore.getInvoices({ organizationId, accountId: accountId || undefined });
        const localIds = new Set(local.map(i => i.id));
        const merged = [...local];
        for (const ci of coreInvoices) {
            if (!localIds.has(ci.id)) {
                merged.push({
                    id: ci.id,
                    accountId: ci.accountId,
                    organizationId: ci.organizationId,
                    invoiceNumber: ci.invoiceNumber,
                    orderId: ci.orderId,
                    issueDate: ci.issueDate,
                    dueDate: ci.dueDate,
                    subtotal: ci.subtotal,
                    tax: ci.tax,
                    totalAmount: ci.totalAmount,
                    paidAmount: ci.paidAmount,
                    balanceDue: ci.balanceDue,
                    paymentStatus: ci.paymentStatus,
                    status: ci.status,
                    currency: ci.currency || 'USD',
                    items: ci.items || [{ description: 'Enterprise Services', quantity: 1, rate: ci.subtotal, amount: ci.subtotal }],
                });
            }
        }
        return merged;
    }
    static createInvoice(accountId, payload, actor) {
        const subtotal = payload.subtotal || 10000;
        const tax = payload.tax || subtotal * 0.085;
        const total = subtotal + tax;
        const newInvoice = {
            id: `inv-acme-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            orderId: payload.orderId,
            issueDate: new Date().toISOString().split('T')[0],
            dueDate: payload.dueDate || new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
            subtotal,
            tax,
            totalAmount: total,
            paidAmount: 0,
            balanceDue: total,
            paymentStatus: 'Pending',
            status: 'Sent',
            currency: payload.currency || 'USD',
            items: payload.items || [{ description: 'Enterprise Services', quantity: 1, rate: subtotal, amount: subtotal }],
        };
        memoryInvoices.unshift(newInvoice);
        this.recordAudit(accountId, newInvoice.organizationId, actor, `Invoice: ${newInvoice.invoiceNumber}`, 'CREATE');
        // Sync to authoritative crmDataCore
        crmDataCore.createInvoice(newInvoice, { id: actor.id || 'u-liam', name: actor.name || 'Liam Cooper', role: actor.role || 'Sales Executive' });
        return newInvoice;
    }
    static payInvoice(invoiceId, amount, paymentMethod, actor) {
        let inv = memoryInvoices.find(i => i.id === invoiceId);
        if (!inv) {
            const coreInv = crmDataCore.getInvoices().find(i => i.id === invoiceId);
            if (coreInv) {
                inv = {
                    id: coreInv.id,
                    accountId: coreInv.accountId,
                    organizationId: coreInv.organizationId,
                    invoiceNumber: coreInv.invoiceNumber,
                    orderId: coreInv.orderId,
                    issueDate: coreInv.issueDate,
                    dueDate: coreInv.dueDate,
                    subtotal: coreInv.subtotal,
                    tax: coreInv.tax,
                    totalAmount: coreInv.totalAmount,
                    paidAmount: coreInv.paidAmount,
                    balanceDue: coreInv.balanceDue,
                    paymentStatus: coreInv.paymentStatus,
                    status: coreInv.status,
                    currency: coreInv.currency || 'USD',
                    items: coreInv.items || [{ description: 'Enterprise Services', quantity: 1, rate: coreInv.subtotal, amount: coreInv.subtotal }],
                };
                memoryInvoices.unshift(inv);
            }
        }
        if (!inv)
            return null;
        const actualAmount = (amount && !isNaN(amount) && amount > 0) ? amount : inv.balanceDue;
        inv.paidAmount += actualAmount;
        inv.balanceDue = Math.max(0, inv.totalAmount - inv.paidAmount);
        if (inv.balanceDue === 0) {
            inv.paymentStatus = 'Paid';
            inv.status = 'Paid';
        }
        else {
            inv.paymentStatus = 'Partially Paid';
        }
        const newPayment = {
            id: `pay-acme-${Date.now().toString(36)}`,
            accountId: inv.accountId,
            organizationId: inv.organizationId,
            paymentNumber: `PAY-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            invoiceId: inv.id,
            invoiceNumber: inv.invoiceNumber,
            paymentDate: new Date().toISOString().split('T')[0],
            amount: actualAmount,
            paymentMethod: paymentMethod || 'Wire Transfer',
            transactionId: `TXN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
            referenceId: `REF-${Math.floor(100000 + Math.random() * 900000)}`,
            status: 'Success',
        };
        memoryPayments.unshift(newPayment);
        this.recordAudit(inv.accountId, inv.organizationId, actor, `Payment: ${newPayment.paymentNumber}`, 'CREATE');
        // Sync payment and invoice to authoritative crmDataCore
        crmDataCore.payInvoice(invoiceId, {
            amount: actualAmount,
            paymentMethod: paymentMethod || 'Wire Transfer',
            transactionId: newPayment.transactionId,
        }, { id: actor?.id || 'u-liam', name: actor?.name || 'Liam Cooper', role: actor?.role || 'Sales Executive' });
        customerEventEmitter.emit('customer-update', {
            type: 'payment-processed',
            accountId: inv.accountId,
            payment: newPayment,
            invoice: inv,
        });
        return newPayment;
    }
    static getPayments(accountId, organizationId) {
        const local = memoryPayments.filter(p => (!accountId || p.accountId === accountId) && (!organizationId || p.organizationId === organizationId));
        const corePayments = crmDataCore.getPayments({ organizationId, accountId: accountId || undefined });
        const localIds = new Set(local.map(p => p.id));
        const merged = [...local];
        for (const cp of corePayments) {
            if (!localIds.has(cp.id)) {
                merged.push({
                    id: cp.id,
                    accountId: cp.accountId,
                    organizationId: cp.organizationId,
                    paymentNumber: cp.paymentNumber,
                    invoiceId: cp.invoiceId,
                    invoiceNumber: cp.invoiceNumber,
                    paymentDate: cp.paymentDate,
                    amount: cp.amount,
                    paymentMethod: cp.paymentMethod,
                    transactionId: cp.transactionId,
                    referenceId: cp.referenceId,
                    status: cp.status,
                });
            }
        }
        return merged;
    }
    static getContracts(accountId, organizationId) {
        return memoryContracts.filter(c => c.accountId === accountId && c.organizationId === organizationId);
    }
    static createContract(accountId, payload, actor) {
        const newContract = {
            id: `ctr-acme-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            contractNumber: `CTR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            contractType: payload.contractType || 'Master Services Agreement',
            title: payload.title || 'Enterprise Agreement',
            startDate: payload.startDate || new Date().toISOString().split('T')[0],
            endDate: payload.endDate || '2027-12-31',
            contractValue: payload.contractValue || 100000,
            terms: payload.terms || 'Net-30, annual upfront billing.',
            renewalStatus: 'Upcoming',
            status: 'Active',
            documentUrl: payload.documentUrl,
        };
        memoryContracts.unshift(newContract);
        this.recordAudit(accountId, newContract.organizationId, actor, `Contract: ${newContract.contractNumber}`, 'CREATE');
        return newContract;
    }
    static getQuotes(accountId, organizationId) {
        return memoryQuotes.filter(q => q.accountId === accountId && q.organizationId === organizationId);
    }
    static createQuote(accountId, payload, actor) {
        const subtotal = payload.subtotal || 20000;
        const discount = payload.discount || 2000;
        const tax = payload.tax || (subtotal - discount) * 0.085;
        const total = subtotal - discount + tax;
        const newQuote = {
            id: `quo-acme-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            quoteNumber: `Q-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            title: payload.title || 'Enterprise Product Proposal',
            date: new Date().toISOString().split('T')[0],
            expirationDate: payload.expirationDate || new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
            items: payload.items || [{ productName: 'Enterprise Platform', quantity: 1, unitPrice: subtotal, discount, total }],
            subtotal,
            discount,
            tax,
            total,
            approvalStatus: payload.approvalStatus || 'Approved',
            acceptanceStatus: payload.acceptanceStatus || 'Sent',
            preparedBy: actor.name,
        };
        memoryQuotes.unshift(newQuote);
        this.recordAudit(accountId, newQuote.organizationId, actor, `Quote: ${newQuote.quoteNumber}`, 'CREATE');
        return newQuote;
    }
    // ============================================================================
    // 14, 15, 16. Sales History, Communication, Activities & Tasks
    // ============================================================================
    static getSalesHistory(accountId, organizationId) {
        return memorySalesHistory.filter(s => s.accountId === accountId && s.organizationId === organizationId);
    }
    static getCommunications(accountId, organizationId) {
        return memoryCommunications.filter(c => c.accountId === accountId && c.organizationId === organizationId);
    }
    static logCommunication(accountId, payload, actor) {
        const newComm = {
            id: `comm-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            channel: payload.channel || 'Phone Call',
            subject: payload.subject || 'Customer Touchpoint',
            summary: payload.summary || '',
            participants: payload.participants || [actor.name],
            ownerId: actor.id,
            ownerName: actor.name,
            date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString(),
            status: payload.status || 'Completed',
            direction: payload.direction || 'Outbound',
        };
        memoryCommunications.unshift(newComm);
        this.recordAudit(accountId, newComm.organizationId, actor, `Communication: ${newComm.subject}`, 'CREATE');
        customerEventEmitter.emit('customer-update', {
            type: 'communication-logged',
            accountId,
            communication: newComm,
        });
        return newComm;
    }
    static getActivities(accountId, organizationId) {
        return memoryActivities.filter(a => a.accountId === accountId && a.organizationId === organizationId);
    }
    static createActivity(accountId, payload, actor) {
        const newActivity = {
            id: `act-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            activityType: payload.activityType || 'Follow-up',
            title: payload.title || 'Scheduled Account Action',
            description: payload.description || '',
            assignedToId: payload.assignedToId || actor.id,
            assignedToName: payload.assignedToName || actor.name,
            dueDate: payload.dueDate || new Date().toISOString().split('T')[0],
            priority: payload.priority || 'Medium',
            status: payload.status || 'Pending',
            relatedRecordId: payload.relatedRecordId,
            relatedRecordType: payload.relatedRecordType,
        };
        memoryActivities.unshift(newActivity);
        this.recordAudit(accountId, newActivity.organizationId, actor, `Activity: ${newActivity.title}`, 'CREATE');
        customerEventEmitter.emit('customer-update', {
            type: 'activity-created',
            accountId,
            activity: newActivity,
        });
        return newActivity;
    }
    static updateActivityStatus(activityId, status, actor) {
        const act = memoryActivities.find(a => a.id === activityId);
        if (!act)
            return null;
        const oldStatus = act.status;
        act.status = status;
        if (status === 'Completed') {
            act.completedAt = new Date().toISOString();
        }
        this.recordAudit(act.accountId, act.organizationId, actor, `Activity: ${act.title}`, 'STATUS_CHANGE', 'Status', oldStatus, status);
        return act;
    }
    // ============================================================================
    // 17, 18, 19, 20. Support Tickets, Product Usage, Renewals, Feedback
    // ============================================================================
    static getTickets(accountId, organizationId) {
        const local = memoryTickets.filter(t => (!accountId || t.accountId === accountId) && (!organizationId || t.organizationId === organizationId));
        const coreTickets = crmDataCore.getTickets({ organizationId, accountId: accountId || undefined });
        const localIds = new Set(local.map(t => t.id));
        const merged = [...local];
        for (const ct of coreTickets) {
            if (!localIds.has(ct.id)) {
                merged.push({
                    id: ct.id,
                    accountId: ct.accountId,
                    organizationId: ct.organizationId,
                    ticketNumber: ct.ticketNumber,
                    subject: ct.subject,
                    description: ct.description,
                    priority: ct.priority,
                    severity: 'Severity 3 (Minor)',
                    slaStatus: 'Within SLA',
                    status: ct.status,
                    assignedTeam: ct.assignedTeam || 'Customer Success',
                    assignedOwner: ct.assignedOwner || 'Liam Cooper',
                    createdDate: ct.createdDate,
                    updatedDate: ct.updatedDate,
                });
            }
        }
        return merged;
    }
    static createTicket(accountId, payload, actor) {
        const newTicket = {
            id: `tkt-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
            subject: payload.subject || 'Customer Support Request',
            description: payload.description || '',
            priority: payload.priority || 'Medium',
            severity: payload.severity || 'Severity 3 (Minor)',
            slaStatus: 'Within SLA',
            status: 'Open',
            assignedTeam: payload.assignedTeam || 'Customer Success',
            assignedOwner: payload.assignedOwner || actor.name,
            createdDate: new Date().toISOString(),
            updatedDate: new Date().toISOString(),
        };
        memoryTickets.unshift(newTicket);
        this.recordAudit(accountId, newTicket.organizationId, actor, `Ticket: ${newTicket.ticketNumber}`, 'CREATE');
        // Sync to authoritative crmDataCore
        crmDataCore.createTicket({
            id: newTicket.id,
            accountId: newTicket.accountId,
            organizationId: newTicket.organizationId,
            ticketNumber: newTicket.ticketNumber,
            subject: newTicket.subject,
            description: newTicket.description,
            priority: newTicket.priority,
            status: newTicket.status,
            assignedTeam: newTicket.assignedTeam,
            assignedOwner: newTicket.assignedOwner,
        }, { id: actor.id || 'u-liam', name: actor.name || 'Liam Cooper', role: actor.role || 'Sales Executive' });
        customerEventEmitter.emit('customer-update', {
            type: 'ticket-created',
            accountId,
            ticket: newTicket,
        });
        return newTicket;
    }
    static updateTicket(ticketId, updates, actor) {
        let t = memoryTickets.find(item => item.id === ticketId);
        if (!t) {
            const coreT = crmDataCore.getTickets().find(item => item.id === ticketId);
            if (coreT) {
                t = {
                    id: coreT.id,
                    accountId: coreT.accountId,
                    organizationId: coreT.organizationId,
                    ticketNumber: coreT.ticketNumber,
                    subject: coreT.subject,
                    description: coreT.description,
                    priority: coreT.priority,
                    severity: 'Severity 3 (Minor)',
                    slaStatus: 'Within SLA',
                    status: coreT.status,
                    assignedTeam: coreT.assignedTeam || 'Customer Success',
                    assignedOwner: coreT.assignedOwner || 'Liam Cooper',
                    createdDate: coreT.createdDate,
                    updatedDate: coreT.updatedDate,
                };
                memoryTickets.unshift(t);
            }
        }
        if (!t)
            return null;
        Object.assign(t, updates, { updatedDate: new Date().toISOString() });
        this.recordAudit(t.accountId, t.organizationId, actor, `Ticket: ${t.ticketNumber}`, 'UPDATE');
        // Sync to authoritative crmDataCore
        if (updates.status) {
            crmDataCore.updateTicketStatus(ticketId, updates.status, updates.resolution, {
                id: actor?.id || 'u-liam',
                name: actor?.name || 'Liam Cooper',
                role: actor?.role || 'Sales Executive',
            });
        }
        return t;
    }
    static getUsage(accountId, organizationId) {
        return memoryUsage[accountId] || null;
    }
    static getRenewals(accountId, organizationId) {
        return memoryRenewals.filter(r => r.accountId === accountId && r.organizationId === organizationId);
    }
    static getFeedback(accountId, organizationId) {
        return memoryFeedback.filter(f => f.accountId === accountId && f.organizationId === organizationId);
    }
    static submitFeedback(accountId, payload, actor) {
        const newFeedback = {
            id: `fb-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            feedbackText: payload.feedbackText || '',
            source: payload.source || 'Direct Feedback',
            date: new Date().toISOString().split('T')[0],
            type: payload.type || 'CSAT',
            sentiment: payload.sentiment || 'Positive',
            ratingScore: payload.ratingScore || 10,
            status: 'Actioned',
            contactName: payload.contactName || actor.name,
        };
        memoryFeedback.unshift(newFeedback);
        this.recordAudit(accountId, newFeedback.organizationId, actor, 'Customer Feedback', 'CREATE');
        return newFeedback;
    }
    // ============================================================================
    // 21, 22, 23. Documents, Customer Notes, Account Team
    // ============================================================================
    static getDocuments(accountId, organizationId) {
        return memoryDocuments.filter(d => d.accountId === accountId && d.organizationId === organizationId);
    }
    static uploadDocument(accountId, payload, actor) {
        const newDoc = {
            id: `doc-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            name: payload.name || 'Account_Document.pdf',
            category: payload.category || 'Attachments',
            uploadedBy: actor.name,
            uploadDate: new Date().toISOString().split('T')[0],
            version: payload.version || 'v1.0',
            fileSize: payload.fileSize || '1.2 MB',
            mimeType: payload.mimeType || 'application/pdf',
            status: 'Active',
            accessLevel: payload.accessLevel || 'Internal Only',
            downloadUrl: payload.downloadUrl || `/files/docs/${payload.name || 'document.pdf'}`,
        };
        memoryDocuments.unshift(newDoc);
        this.recordAudit(accountId, newDoc.organizationId, actor, `Document: ${newDoc.name}`, 'CREATE');
        return newDoc;
    }
    static getNotes(accountId, organizationId) {
        return memoryNotes.filter(n => n.accountId === accountId && n.organizationId === organizationId);
    }
    static createNote(accountId, payload, actor) {
        const newNote = {
            id: `note-${Date.now().toString(36)}`,
            accountId,
            organizationId: actor.tenantId || 'tenant-acme',
            title: payload.title || 'Internal Observation',
            content: payload.content || '',
            isInternalOnly: true, // Never expose to external channels
            isPinned: !!payload.isPinned,
            createdBy: `${actor.name} (${actor.role})`,
            createdById: actor.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        memoryNotes.unshift(newNote);
        this.recordAudit(accountId, newNote.organizationId, actor, `Internal Note: ${newNote.title}`, 'CREATE');
        return newNote;
    }
    static pinNote(noteId, isPinned, actor) {
        const note = memoryNotes.find(n => n.id === noteId);
        if (!note)
            return null;
        note.isPinned = isPinned;
        note.updatedAt = new Date().toISOString();
        this.recordAudit(note.accountId, note.organizationId, actor, `Internal Note: ${note.title}`, 'UPDATE', 'Pinned', String(!isPinned), String(isPinned));
        return note;
    }
    static deleteNote(noteId, actor) {
        const idx = memoryNotes.findIndex(n => n.id === noteId);
        if (idx === -1)
            return false;
        const removed = memoryNotes.splice(idx, 1)[0];
        this.recordAudit(removed.accountId, removed.organizationId, actor, `Internal Note: ${removed.title}`, 'DELETE');
        return true;
    }
    static getTeam(accountId, organizationId) {
        return memoryTeam.filter(t => t.accountId === accountId && t.organizationId === organizationId);
    }
    // ============================================================================
    // 24, 25, 26, 27, 28. Health, Reports, AI Insights, Audit History, Permissions
    // ============================================================================
    static getReports(accountId, organizationId) {
        const orders = memoryOrders.filter(o => o.accountId === accountId);
        const invoices = memoryInvoices.filter(i => i.accountId === accountId);
        const tickets = memoryTickets.filter(t => t.accountId === accountId);
        const activities = memoryActivities.filter(a => a.accountId === accountId);
        const totalRevenue = invoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
        const outstandingRevenue = invoices.reduce((sum, inv) => sum + inv.balanceDue, 0);
        return {
            totalRevenue,
            outstandingRevenue,
            ordersCount: orders.length,
            invoicesCount: invoices.length,
            ticketsCount: tickets.length,
            activitiesCount: activities.length,
            monthlyRevenueTrend: [
                { month: 'Apr', amount: 32000 },
                { month: 'May', amount: 38000 },
                { month: 'Jun', amount: 42000 },
                { month: 'Jul', amount: 44000 },
                { month: 'Aug', amount: 48000 },
                { month: 'Sep', amount: 54000 },
            ],
            ticketResolutionRatio: {
                resolved: tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length,
                open: tickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').length,
            }
        };
    }
    static getAIInsights(accountId, organizationId) {
        return memoryAIInsights.filter(i => i.accountId === accountId && i.organizationId === organizationId);
    }
    static getAuditLogs(accountId, organizationId) {
        return memoryAuditLogs.filter(a => a.accountId === accountId && a.organizationId === organizationId);
    }
    static getPermissions(accountId, organizationId) {
        return memoryPermissions.filter(p => p.accountId === accountId && p.organizationId === organizationId);
    }
    public;
    static completeTask(accountId, taskId, tenantId, actor) {
        this.recordAudit(accountId, tenantId, actor, 'Task Validation', 'STATUS_CHANGE', 'status', 'PENDING', 'COMPLETED');
        return {
            taskId,
            status: 'COMPLETED',
            verifiedBy: actor.name,
            verifiedAt: new Date().toISOString()
        };
    }
    static getTimeline(accountId, organizationId) {
        return memoryTimeline.filter(t => t.accountId === accountId && t.organizationId === organizationId);
    }
}
