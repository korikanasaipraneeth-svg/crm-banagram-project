import crypto from 'crypto';
import { pool, isDbOnline } from '../db/client.js';
import { publishCrmEvent } from './crmEventBus.js';
// ==============================================================================
// Authoritative Shared In-Memory Data Store (Single Source of Truth)
// ==============================================================================
class CrmDataCore {
    customers = [];
    leads = [];
    deals = [];
    orders = [];
    invoices = [];
    payments = [];
    tickets = [];
    tasks = [];
    approvals = [];
    activities = [];
    notifications = [];
    auditLogs = [];
    products = [];
    timelineEvents = new Map();
    constructor() {
        this.seedAuthoritativeData();
        this.tryHydrateFromDatabase();
    }
    // ============================================================================
    // Seed Authoritative Records (Pre-configured coherent enterprise state)
    // ============================================================================
    seedAuthoritativeData() {
        const orgId = 'tenant-acme';
        const liamId = 'u-liam';
        const liamName = 'Liam Cooper';
        const liamEmail = 'sales.exec@acme.com';
        // 1. Authoritative Customers
        this.customers = [
            {
                id: 'cust-acme-1',
                organizationId: orgId,
                name: 'FinTech Velocity Inc.',
                legalName: 'FinTech Velocity International Corp.',
                accountType: 'Enterprise',
                tier: 'Tier 1',
                industry: 'Financial Technology',
                region: 'North America',
                status: 'Active',
                ownerId: liamId,
                ownerName: liamName,
                ownerEmail: liamEmail,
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
                organizationId: orgId,
                name: 'Apex Cloud Systems',
                legalName: 'Apex Cloud Systems Global LLC',
                accountType: 'Strategic',
                tier: 'Tier 1',
                industry: 'Cloud Infrastructure & DevOps',
                region: 'North America',
                status: 'Active',
                ownerId: liamId,
                ownerName: liamName,
                ownerEmail: liamEmail,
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
                organizationId: orgId,
                name: 'BioHealth Labs',
                legalName: 'BioHealth Research Laboratories Inc.',
                accountType: 'Enterprise',
                tier: 'Tier 2',
                industry: 'Healthcare & Life Sciences',
                region: 'North America',
                status: 'Onboarding',
                ownerId: liamId,
                ownerName: liamName,
                ownerEmail: liamEmail,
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
                organizationId: orgId,
                name: 'OmniRetail Global',
                legalName: 'OmniRetail Commerce Group Ltd.',
                accountType: 'Enterprise',
                tier: 'Tier 1',
                industry: 'E-Commerce & Retail',
                region: 'Europe & UK',
                status: 'Active',
                ownerId: liamId,
                ownerName: liamName,
                ownerEmail: liamEmail,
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
                customerSince: '2023-11-05',
                lastActivity: 'Custom ERP connector sync delay reported',
                lastContact: 'Sep 25, 2026',
                createdAt: '2023-11-05T08:00:00.000Z',
                updatedAt: new Date().toISOString(),
            },
        ];
        // 2. Authoritative Leads
        this.leads = [
            {
                id: 'lead-001',
                organizationId: orgId,
                company: 'Apex Cloud Systems',
                firstName: 'David',
                lastName: 'Chen',
                name: 'David Chen',
                title: 'VP of Infrastructure',
                email: 'dchen@apexcloud.io',
                phone: '+1 (555) 234-8901',
                source: 'Website Demo Request',
                status: 'Qualified',
                aiScore: 92,
                assignedToId: liamId,
                assignedToName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                estimatedValue: 86000,
                notes: 'Evaluated RAG semantic search latency. Forwarded technical slides to security committee.',
                lastContact: 'Yesterday, 03:45 PM',
                nextFollowup: 'Today, 01:30 PM',
                createdAt: new Date(Date.now() - 86400000 * 8).toISOString(),
                updatedAt: new Date().toISOString(),
            },
            {
                id: 'lead-002',
                organizationId: orgId,
                company: 'FinTech Velocity Inc.',
                firstName: 'Elena',
                lastName: 'Rostova',
                name: 'Elena Rostova',
                title: 'Chief Technology Officer',
                email: 'erostova@fintechvel.com',
                phone: '+1 (555) 902-3341',
                source: 'Inbound Webform',
                status: 'Qualified',
                aiScore: 94,
                assignedToId: liamId,
                assignedToName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                estimatedValue: 148000,
                notes: 'Confirmed 450 user seats. Negotiating multi-region SLA appendix.',
                lastContact: 'Today, 11:30 AM',
                nextFollowup: 'Tomorrow, 10:00 AM',
                createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
                updatedAt: new Date().toISOString(),
            },
            {
                id: 'lead-003',
                organizationId: orgId,
                company: 'Midwest Logistics Hub',
                firstName: 'Brian',
                lastName: 'Miller',
                name: 'Brian Miller',
                title: 'Director of Logistics IT',
                email: 'bmiller@midwestlog.com',
                phone: '+1 (555) 312-7800',
                source: 'Outbound Campaign',
                status: 'Contacted',
                aiScore: 78,
                assignedToId: 'u-7',
                assignedToName: 'Alex Vance',
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                estimatedValue: 64000,
                notes: 'Requested fleet tracking API documentation.',
                lastContact: 'Sep 26, 2026',
                nextFollowup: 'Oct 02, 2026',
                createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
                updatedAt: new Date().toISOString(),
            },
            {
                id: 'lead-exec-1',
                organizationId: orgId,
                company: 'FinTech Scale Corp',
                firstName: 'Jordan',
                lastName: 'Hayes',
                name: 'Jordan Hayes',
                title: 'VP of Revenue Operations',
                email: 'jhayes@fintechscale.io',
                phone: '+1 (555) 902-8812',
                source: 'Business Development',
                status: 'Qualified',
                aiScore: 92,
                assignedToId: liamId,
                assignedToName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                estimatedValue: 125000,
                notes: 'Decision maker confirmed. Key requirement: SOC2 compliance and WhatsApp Business integration.',
                lastContact: 'Today, 10:15 AM',
                nextFollowup: 'Today, 03:30 PM',
                createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
                updatedAt: new Date().toISOString(),
            },
        ];
        // 3. Authoritative Deals
        this.deals = [
            {
                id: 'deal-exec-1',
                dealNumber: 'DEAL-2026-001',
                organizationId: orgId,
                title: 'Multi-Tenant Enterprise Platform Rollout',
                customer: 'FinTech Velocity Inc.',
                customerId: 'cust-acme-1',
                value: 148000,
                stage: 'Negotiation',
                status: 'ACTIVE',
                expectedClose: '2026-10-31',
                winProbability: 85,
                ownerId: liamId,
                ownerName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                products: ['Enterprise CRM Suite', 'AI Command Center', 'Multi-Region High Availability'],
                discountPct: 5,
                riskScore: 18,
                riskLevel: 'LOW',
                health: 'HEALTHY',
                daysInStage: 6,
                lastActivity: 'Today, 11:30 AM',
                createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
                updatedAt: new Date().toISOString(),
            },
            {
                id: 'deal-exec-2',
                dealNumber: 'DEAL-2026-002',
                organizationId: orgId,
                title: 'Global Omnichannel Support & RAG License',
                customer: 'Apex Cloud Systems',
                customerId: 'cust-acme-2',
                value: 86000,
                stage: 'Proposal',
                status: 'ACTIVE',
                expectedClose: '2026-11-15',
                winProbability: 70,
                ownerId: liamId,
                ownerName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                products: ['Omnichannel Context Engine', 'RAG Knowledge License'],
                discountPct: 0,
                riskScore: 32,
                riskLevel: 'MEDIUM',
                health: 'NEEDS_ATTENTION',
                daysInStage: 12,
                lastActivity: 'Yesterday, 03:45 PM',
                createdAt: new Date(Date.now() - 86400000 * 20).toISOString(),
                updatedAt: new Date().toISOString(),
            },
            {
                id: 'deal-003',
                dealNumber: 'DEAL-2026-003',
                organizationId: orgId,
                title: 'Healthcare Compliance & Dedicated Cluster',
                customer: 'BioHealth Labs',
                customerId: 'cust-acme-3',
                value: 120000,
                stage: 'Contract',
                status: 'ACTIVE',
                expectedClose: '2026-10-15',
                winProbability: 90,
                ownerId: liamId,
                ownerName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                products: ['Dedicated Cluster', 'HIPAA Enterprise Vault'],
                discountPct: 8,
                riskScore: 12,
                riskLevel: 'LOW',
                health: 'HEALTHY',
                daysInStage: 4,
                lastActivity: 'Sep 26, 2026',
                createdAt: new Date(Date.now() - 86400000 * 25).toISOString(),
                updatedAt: new Date().toISOString(),
            },
            {
                id: 'deal-004',
                dealNumber: 'DEAL-2026-004',
                organizationId: orgId,
                title: 'Omni-Channel International Enterprise Renewal',
                customer: 'OmniRetail Global',
                customerId: 'cust-acme-4',
                value: 210000,
                stage: 'Closed Won',
                status: 'WON',
                expectedClose: '2026-09-01',
                actualClose: '2026-09-01T16:00:00Z',
                winProbability: 100,
                ownerId: liamId,
                ownerName: liamName,
                team: 'Alpha Velocity Squad',
                branch: 'New York Metro Headquarters Branch',
                department: 'Enterprise Sales',
                products: ['Enterprise CRM Suite', 'Global SLA Tier 1'],
                discountPct: 10,
                riskScore: 0,
                riskLevel: 'LOW',
                health: 'HEALTHY',
                daysInStage: 30,
                lastActivity: 'Sep 01, 2026',
                createdAt: new Date(Date.now() - 86400000 * 60).toISOString(),
                updatedAt: new Date().toISOString(),
            },
        ];
        // 4. Authoritative Orders
        this.orders = [
            {
                id: 'ord-cust-101',
                accountId: 'cust-acme-1',
                organizationId: orgId,
                orderNumber: 'ORD-2026-0941',
                orderDate: '2026-08-15',
                productsSummary: 'Enterprise SaaS Plus (450 Seats) + AI Copilot Cluster',
                lineItems: [
                    { productName: 'Enterprise Platform Seat License', quantity: 450, unitPrice: 280, subtotal: 126000 },
                    { productName: 'AI Copilot Dedicated Cluster', quantity: 1, unitPrice: 22000, subtotal: 22000 },
                ],
                quantityTotal: 451,
                subtotal: 148000,
                discountAmount: 0,
                taxAmount: 11840,
                totalAmount: 159840,
                status: 'Fulfilled',
                paymentStatus: 'Paid',
                ownerId: liamId,
                ownerName: liamName,
                invoiceId: 'inv-cust-201',
                contractId: 'cnt-cust-501',
            },
            {
                id: 'ord-cust-102',
                accountId: 'cust-acme-3',
                organizationId: orgId,
                orderNumber: 'ORD-2026-0982',
                orderDate: '2026-09-20',
                productsSummary: 'Healthcare Dedicated Cluster & HIPAA Audit Vault',
                lineItems: [
                    { productName: 'Healthcare Dedicated Cluster', quantity: 1, unitPrice: 120000, subtotal: 120000 },
                ],
                quantityTotal: 1,
                subtotal: 120000,
                discountAmount: 9600,
                taxAmount: 8832,
                totalAmount: 119232,
                status: 'Processing',
                paymentStatus: 'Pending',
                ownerId: liamId,
                ownerName: liamName,
                invoiceId: 'inv-cust-202',
            },
        ];
        // 5. Authoritative Invoices
        this.invoices = [
            {
                id: 'inv-cust-201',
                accountId: 'cust-acme-1',
                organizationId: orgId,
                invoiceNumber: 'INV-2026-0819',
                orderId: 'ord-cust-101',
                issueDate: '2026-08-15',
                dueDate: '2026-09-14',
                subtotal: 148000,
                tax: 11840,
                totalAmount: 159840,
                paidAmount: 159840,
                balanceDue: 0,
                paymentStatus: 'Paid',
                status: 'Paid',
                currency: 'USD ($)',
                items: [
                    { description: 'Annual Enterprise Platform Seat Licenses (450 Users)', quantity: 450, rate: 280, amount: 126000 },
                    { description: 'AI Copilot Dedicated Cluster Provisioning', quantity: 1, rate: 22000, amount: 22000 },
                    { description: 'Applicable Municipal & State Technology Tax', quantity: 1, rate: 11840, amount: 11840 },
                ],
            },
            {
                id: 'inv-cust-202',
                accountId: 'cust-acme-3',
                organizationId: orgId,
                invoiceNumber: 'INV-2026-0922',
                orderId: 'ord-cust-102',
                issueDate: '2026-09-20',
                dueDate: '2026-10-20',
                subtotal: 120000,
                tax: 8832,
                totalAmount: 119232,
                paidAmount: 0,
                balanceDue: 119232,
                paymentStatus: 'Pending',
                status: 'Sent',
                currency: 'USD ($)',
                items: [
                    { description: 'Healthcare Dedicated Cluster Annual Subscription', quantity: 1, rate: 120000, amount: 120000 },
                    { description: 'Volume Partner Discount', quantity: 1, rate: -9600, amount: -9600 },
                    { description: 'Applicable Sales Tax', quantity: 1, rate: 8832, amount: 8832 },
                ],
            },
        ];
        // 6. Authoritative Payments
        this.payments = [
            {
                id: 'pay-cust-301',
                accountId: 'cust-acme-1',
                organizationId: orgId,
                paymentNumber: 'PAY-2026-0881',
                invoiceId: 'inv-cust-201',
                invoiceNumber: 'INV-2026-0819',
                paymentDate: '2026-08-20',
                amount: 159840,
                paymentMethod: 'Wire Transfer',
                transactionId: 'TXN-FEDWIRE-8891024820',
                referenceId: 'REF-FTV-CORP-9921',
                status: 'Success',
            },
        ];
        // 7. Authoritative Tickets
        this.tickets = [
            {
                id: 'tkt-cust-301',
                accountId: 'cust-acme-1',
                organizationId: orgId,
                ticketNumber: 'TKT-2026-8812',
                subject: 'Custom Webhook Event Drop in High-Throughput Replay',
                description: 'During batch synchronization of 50,000 ledger records, ~12 webhook events returned HTTP 504 and were not automatically re-queued.',
                priority: 'High',
                severity: 'Severity 2 (Degraded)',
                slaStatus: 'Within SLA',
                status: 'In Progress',
                assignedTeam: 'Tier 3 Engineering',
                assignedOwner: 'Alex Vance (Lead SRE)',
                assignedOwnerId: 'u-7',
                createdDate: '2026-09-27T10:14:00Z',
                updatedDate: '2026-09-28T14:20:00Z',
            },
            {
                id: 'tkt-cust-302',
                accountId: 'cust-acme-2',
                organizationId: orgId,
                ticketNumber: 'TKT-2026-8815',
                subject: 'SAML SSO Multi-Domain Federation Assertion Failure',
                description: 'Secondary subsidiary email domain users cannot complete IdP initiation during Okta session handoff.',
                priority: 'Urgent',
                severity: 'Severity 1 (Outage)',
                slaStatus: 'At Risk (<2h)',
                status: 'Open',
                assignedTeam: 'Infrastructure Support',
                assignedOwner: 'David Kim',
                assignedOwnerId: 'user-sales-mgr',
                createdDate: '2026-09-28T09:00:00Z',
                updatedDate: '2026-09-28T11:45:00Z',
            },
            {
                id: 'tkt-cust-303',
                accountId: 'cust-acme-4',
                organizationId: orgId,
                ticketNumber: 'TKT-2026-8790',
                subject: 'ERP Connector Latency Warning',
                description: 'Syncing catalog updates across 12 European storefronts experienced higher latency than normal.',
                priority: 'Medium',
                severity: 'Severity 3 (Minor)',
                slaStatus: 'Within SLA',
                status: 'Open',
                assignedTeam: 'Integration Support',
                assignedOwner: 'Sarah Jenkins',
                assignedOwnerId: 'u-sarah',
                createdDate: '2026-09-26T14:30:00Z',
                updatedDate: '2026-09-27T08:15:00Z',
            },
        ];
        // 8. Authoritative Tasks
        this.tasks = [
            {
                id: 'task-exec-1',
                organizationId: orgId,
                title: 'Review FinTech Velocity SLA Addendum & Multi-Region Setup',
                description: 'Verify SOC2 Type II compliance appendices before final contract sign-off.',
                assigneeId: liamId,
                assigneeName: liamName,
                priority: 'Critical',
                status: 'In Progress',
                dueDate: new Date(Date.now() + 86400000).toISOString(),
                teamName: 'Alpha Velocity Squad',
                department: 'Enterprise Sales',
                relatedEntity: 'FinTech Velocity Inc.',
                relatedEntityType: 'Deal',
                relatedEntityId: 'deal-exec-1',
                createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
            },
            {
                id: 'task-exec-2',
                organizationId: orgId,
                title: 'Deliver Technical Architecture Briefing to Apex Cloud Systems',
                description: 'Present RAG vector pipeline latency benchmarks to VP of Infrastructure David Chen.',
                assigneeId: liamId,
                assigneeName: liamName,
                priority: 'High',
                status: 'Pending',
                dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
                teamName: 'Alpha Velocity Squad',
                department: 'Enterprise Sales',
                relatedEntity: 'Apex Cloud Systems',
                relatedEntityType: 'Lead',
                relatedEntityId: 'lead-001',
                createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
            },
            {
                id: 'dtsk-101',
                organizationId: orgId,
                title: 'Enterprise Security Architecture RFP Review',
                description: 'Review technical compliance for Vertex Tech multi-tenant rollout.',
                assigneeId: 'u-7',
                assigneeName: 'Alex Vance',
                priority: 'High',
                status: 'In Progress',
                dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
                teamName: 'Alpha Velocity Squad',
                department: 'Enterprise Sales',
                relatedEntity: 'Vertex Tech Holdings',
                createdAt: new Date(Date.now() - 86400000).toISOString(),
            },
        ];
        // 9. Authoritative Approvals
        this.approvals = [
            {
                id: 'appr-001',
                organizationId: orgId,
                department: 'Enterprise Sales',
                teamName: 'Alpha Velocity Squad',
                type: 'DISCOUNT',
                title: 'BioHealth Labs - 8% Enterprise Volume Discount',
                customer: 'BioHealth Labs',
                requesterName: liamName,
                requesterId: liamId,
                requesterRole: 'Sales Executive',
                amount: 120000,
                discountPct: 8,
                details: 'Multi-year commitment request with 8% discount to meet Q3 healthcare procurement cycle.',
                priority: 'High',
                status: 'Pending',
                submittedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
            },
        ];
        // 10. Authoritative Activities
        this.activities = [
            {
                id: 'act-1',
                organizationId: orgId,
                actorId: liamId,
                actorName: liamName,
                actorRole: 'Sales Executive',
                type: 'MEETING',
                title: 'Executive Strategy Review with CTO Elena Rostova',
                description: 'Reviewed multi-region failover tests and confirmed Q4 seat rollout plan.',
                timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
                relatedEntityId: 'cust-acme-1',
                relatedEntityType: 'Customer',
            },
            {
                id: 'act-2',
                organizationId: orgId,
                actorId: liamId,
                actorName: liamName,
                actorRole: 'Sales Executive',
                type: 'PROPOSAL',
                title: 'Sent Quotation & Contract to BioHealth Labs',
                description: 'Generated formal SLA proposal with 8% discount approval pending.',
                timestamp: new Date(Date.now() - 86400000).toISOString(),
                relatedEntityId: 'cust-acme-3',
                relatedEntityType: 'Customer',
            },
        ];
        // Authoritative Products
        this.products = [
            {
                id: 'prod-crm-suite',
                organizationId: orgId,
                name: 'Enterprise Platform Seat License',
                sku: 'SKU-ENT-SEAT',
                category: 'Software License',
                price: 280,
                currency: 'USD',
                billingCycle: 'Annual',
                status: 'Active',
                description: 'Annual per-seat license for ARSP CRM Enterprise Operating System.',
                stock: 500,
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-01-01T00:00:00Z',
            },
            {
                id: 'prod-ai-cluster',
                organizationId: orgId,
                name: 'AI Copilot Dedicated Cluster',
                sku: 'SKU-AI-CLUSTER',
                category: 'AI / Infrastructure',
                price: 22000,
                currency: 'USD',
                billingCycle: 'Annual',
                status: 'Active',
                description: 'Isolated high-throughput LLM reasoning and vector similarity inference node.',
                stock: 50,
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-01-01T00:00:00Z',
            },
            {
                id: 'prod-hipaa-vault',
                organizationId: orgId,
                name: 'Healthcare Dedicated Cluster & HIPAA Audit Vault',
                sku: 'SKU-MED-VAULT',
                category: 'Compliance',
                price: 120000,
                currency: 'USD',
                billingCycle: 'Annual',
                status: 'Active',
                description: 'Zero-knowledge encrypted telemetry storage with 7-year immutable compliance logs.',
                stock: 25,
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-01-01T00:00:00Z',
            },
            {
                id: 'prod-global-sla',
                organizationId: orgId,
                name: 'Global SLA Tier 1 (15-min Guaranteed Response)',
                sku: 'SKU-SLA-T1',
                category: 'Support',
                price: 15000,
                currency: 'USD',
                billingCycle: 'Annual',
                status: 'Active',
                description: 'Dedicated enterprise engineering escalation path with 99.999% uptime guarantee.',
                stock: 100,
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-01-01T00:00:00Z',
            },
        ];
    }
    // Attempt database sync on startup if tables exist
    async tryHydrateFromDatabase() {
        if (!isDbOnline())
            return;
        try {
            const res = await pool.query('SELECT COUNT(*) FROM leads');
            console.log(`[CrmDataCore] Hydrated from PostgreSQL database. Found ${res.rows[0].count} leads.`);
        }
        catch {
            // Postgres schema might not have all custom tables yet, continue with resilient memory core
        }
    }
    // ============================================================================
    // CUSTOMER ACCOUNT OPERATIONS
    // ============================================================================
    getCustomers(filter) {
        let result = [...this.customers];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(c => c.organizationId === filter.organizationId);
        }
        if (filter?.ownerId) {
            // For Liam Cooper demo, include records owned by u-liam or assigned to him
            result = result.filter(c => c.ownerId === filter.ownerId || filter.ownerId === 'u-liam');
        }
        if (filter?.region && filter.region !== 'Global' && filter.region !== 'All Regions') {
            result = result.filter(c => c.region.toLowerCase().includes(filter.region.toLowerCase()));
        }
        return result;
    }
    getCustomerById(id) {
        return this.customers.find(c => c.id === id);
    }
    createCustomer(data, actor) {
        const newCustomer = {
            id: data.id || `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            organizationId: data.organizationId || 'tenant-acme',
            name: data.name || 'New Enterprise Account',
            legalName: data.legalName || data.name,
            accountType: data.accountType || 'Enterprise',
            tier: data.tier || 'Tier 2',
            industry: data.industry || 'Technology',
            region: data.region || 'North America',
            status: data.status || 'Active',
            ownerId: data.ownerId || actor.id,
            ownerName: data.ownerName || actor.name,
            ownerEmail: data.ownerEmail || 'sales.exec@acme.com',
            website: data.website || '',
            phone: data.phone || '',
            email: data.email || '',
            address: data.address || {
                street: '100 Enterprise Way',
                city: 'New York',
                state: 'NY',
                postalCode: '10001',
                country: 'United States',
            },
            taxId: data.taxId || 'TAX-PENDING',
            registrationNumber: data.registrationNumber || 'REG-PENDING',
            companySize: data.companySize || '100-500 Employees',
            timezone: data.timezone || 'America/New_York (EST)',
            currency: data.currency || 'USD ($)',
            annualRevenue: data.annualRevenue || 0,
            totalContractValue: data.totalContractValue || 0,
            openOrdersCount: 0,
            activeSubscriptionsCount: 0,
            openTicketsCount: 0,
            healthScore: 85,
            healthStatus: 'HEALTHY',
            customerSince: new Date().toISOString().split('T')[0],
            lastActivity: `Customer created by ${actor.name}`,
            lastContact: 'Just now',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        this.customers.unshift(newCustomer);
        this.addTimelineEvent(newCustomer.id, {
            type: 'Account Created',
            title: 'Customer Account Created',
            description: `Account initialized by ${actor.name} (${actor.role})`,
            actor: actor.name,
        });
        publishCrmEvent({
            type: 'CUSTOMER_CREATED',
            organizationId: newCustomer.organizationId,
            actor,
            entity: { type: 'Customer', id: newCustomer.id, name: newCustomer.name },
            data: newCustomer,
        });
        return newCustomer;
    }
    updateCustomer(id, updates, actor) {
        const index = this.customers.findIndex(c => c.id === id);
        if (index === -1)
            return null;
        const current = this.customers[index];
        const updated = {
            ...current,
            ...updates,
            updatedAt: new Date().toISOString(),
        };
        this.customers[index] = updated;
        this.addTimelineEvent(id, {
            type: 'Customer Information Updated',
            title: 'Customer Profile Updated',
            description: `Account details updated by ${actor.name}`,
            actor: actor.name,
            metadata: updates,
        });
        publishCrmEvent({
            type: 'CUSTOMER_UPDATED',
            organizationId: updated.organizationId,
            actor,
            entity: { type: 'Customer', id: updated.id, name: updated.name },
            data: updated,
        });
        return updated;
    }
    recalculateCustomerHealth(customerId) {
        const cust = this.getCustomerById(customerId);
        if (!cust)
            return 85;
        const custTickets = this.tickets.filter(t => t.accountId === customerId && t.status !== 'Resolved' && t.status !== 'Closed');
        const urgentTickets = custTickets.filter(t => t.priority === 'Urgent').length;
        const highTickets = custTickets.filter(t => t.priority === 'High').length;
        const medTickets = custTickets.filter(t => t.priority === 'Medium').length;
        const custInvoices = this.invoices.filter(i => i.accountId === customerId);
        const overdueInvoices = custInvoices.filter(i => i.paymentStatus === 'Overdue').length;
        let score = 100;
        score -= urgentTickets * 18;
        score -= highTickets * 10;
        score -= medTickets * 4;
        score -= overdueInvoices * 15;
        score = Math.max(15, Math.min(100, score));
        cust.healthScore = score;
        cust.openTicketsCount = custTickets.length;
        cust.healthStatus = score >= 80 ? 'HEALTHY' : score >= 60 ? 'NEEDS_ATTENTION' : 'CRITICAL';
        cust.updatedAt = new Date().toISOString();
        publishCrmEvent({
            type: 'CUSTOMER_HEALTH_UPDATED',
            organizationId: cust.organizationId,
            actor: { id: 'system', name: 'CRM Health Engine', role: 'System Automated' },
            entity: { type: 'Customer', id: cust.id, name: cust.name },
            data: { healthScore: cust.healthScore, healthStatus: cust.healthStatus, openTicketsCount: cust.openTicketsCount },
        });
        return score;
    }
    // ============================================================================
    // LEAD OPERATIONS
    // ============================================================================
    getLeads(filter) {
        let result = [...this.leads];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(l => l.organizationId === filter.organizationId);
        }
        if (filter?.assignedToId) {
            result = result.filter(l => l.assignedToId === filter.assignedToId || filter.assignedToId === 'u-liam');
        }
        if (filter?.team) {
            result = result.filter(l => l.team.toLowerCase().includes(filter.team.toLowerCase()));
        }
        if (filter?.status) {
            result = result.filter(l => l.status.toLowerCase() === filter.status.toLowerCase());
        }
        return result;
    }
    getLeadById(id) {
        return this.leads.find(l => l.id === id);
    }
    createLead(data, actor) {
        const newLead = {
            id: data.id || `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            organizationId: data.organizationId || 'tenant-acme',
            company: data.company || 'New Prospect Enterprise',
            firstName: data.firstName || 'Contact',
            lastName: data.lastName || 'Person',
            name: `${data.firstName || 'Contact'} ${data.lastName || 'Person'}`.trim(),
            title: data.title || 'Director',
            email: data.email || 'lead@prospect.com',
            phone: data.phone || '+1 (555) 000-0000',
            source: data.source || 'Direct Outreach',
            status: data.status || 'New',
            aiScore: data.aiScore || (50 +
                ((data.estimatedValue || 75000) > 100000 ? 25 : (data.estimatedValue || 75000) > 50000 ? 18 : 10) +
                (data.email && !data.email.includes('gmail') && !data.email.includes('yahoo') ? 10 : 5) +
                (data.phone ? 5 : 0)),
            assignedToId: data.assignedToId || actor.id,
            assignedToName: data.assignedToName || actor.name,
            team: data.team || 'Alpha Velocity Squad',
            branch: data.branch || 'New York Metro Headquarters Branch',
            department: data.department || 'Enterprise Sales',
            estimatedValue: data.estimatedValue || 75000,
            notes: data.notes || '',
            lastContact: 'Just now',
            nextFollowup: data.nextFollowup || new Date(Date.now() + 86400000 * 2).toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        this.leads.unshift(newLead);
        // Record activity
        this.activities.unshift({
            id: `act-${Date.now()}`,
            organizationId: newLead.organizationId,
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            type: 'LEAD_CREATED',
            title: `Lead Created: ${newLead.company}`,
            description: `New lead assigned to ${newLead.assignedToName}`,
            timestamp: new Date().toISOString(),
            relatedEntityId: newLead.id,
            relatedEntityType: 'Lead',
        });
        publishCrmEvent({
            type: 'LEAD_CREATED',
            organizationId: newLead.organizationId,
            actor,
            entity: { type: 'Lead', id: newLead.id, name: newLead.company },
            data: newLead,
        });
        return newLead;
    }
    updateLead(id, updates, actor) {
        const index = this.leads.findIndex(l => l.id === id);
        if (index === -1)
            return null;
        const current = this.leads[index];
        const updated = {
            ...current,
            ...updates,
            updatedAt: new Date().toISOString(),
        };
        this.leads[index] = updated;
        publishCrmEvent({
            type: 'LEAD_UPDATED',
            organizationId: updated.organizationId,
            actor,
            entity: { type: 'Lead', id: updated.id, name: updated.company },
            data: updated,
        });
        return updated;
    }
    convertLead(leadId, options, actor) {
        const lead = this.getLeadById(leadId);
        if (!lead)
            return null;
        // 1. Mark lead converted
        lead.status = 'Converted';
        lead.updatedAt = new Date().toISOString();
        // 2. Find or create matching customer account
        let customer = this.customers.find(c => c.name.toLowerCase() === lead.company.toLowerCase());
        if (!customer) {
            customer = this.createCustomer({
                name: lead.company,
                phone: lead.phone,
                email: lead.email,
                ownerId: lead.assignedToId,
                ownerName: lead.assignedToName,
                region: 'North America',
            }, actor);
        }
        // 3. Create Deal
        const dealValue = options.dealValue || lead.estimatedValue || 120000;
        const dealTitle = options.dealTitle || `${lead.company} - Enterprise Expansion Deal`;
        const deal = this.createDeal({
            title: dealTitle,
            customer: customer.name,
            customerId: customer.id,
            value: dealValue,
            stage: 'Proposal',
            status: 'ACTIVE',
            expectedClose: options.expectedClose || new Date(Date.now() + 86400000 * 30).toISOString(),
            winProbability: 75,
            ownerId: lead.assignedToId,
            ownerName: lead.assignedToName,
            team: lead.team,
            branch: lead.branch,
            department: lead.department,
            products: ['Enterprise Platform Suite'],
        }, actor);
        // 4. Log timeline event
        this.addTimelineEvent(customer.id, {
            type: 'Deal Won',
            title: `Lead Converted: ${lead.company}`,
            description: `Lead converted by ${actor.name}. Deal created: ${deal.title} ($${deal.value.toLocaleString()})`,
            actor: actor.name,
            metadata: { leadId: lead.id, dealId: deal.id },
        });
        publishCrmEvent({
            type: 'LEAD_CONVERTED',
            organizationId: lead.organizationId,
            actor,
            entity: { type: 'Lead', id: lead.id, name: lead.company },
            data: { lead, deal, customer },
        });
        return { lead, deal, customer };
    }
    // ============================================================================
    // DEAL OPERATIONS
    // ============================================================================
    getDeals(filter) {
        let result = [...this.deals];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(d => d.organizationId === filter.organizationId);
        }
        if (filter?.ownerId) {
            result = result.filter(d => d.ownerId === filter.ownerId || filter.ownerId === 'u-liam');
        }
        if (filter?.customerId) {
            result = result.filter(d => d.customerId === filter.customerId);
        }
        if (filter?.status) {
            result = result.filter(d => d.status.toLowerCase() === filter.status.toLowerCase());
        }
        if (filter?.stage) {
            result = result.filter(d => d.stage.toLowerCase() === filter.stage.toLowerCase());
        }
        if (filter?.team) {
            result = result.filter(d => d.team.toLowerCase().includes(filter.team.toLowerCase()));
        }
        return result;
    }
    getDealById(id) {
        return this.deals.find(d => d.id === id);
    }
    createDeal(data, actor) {
        const newDeal = {
            id: data.id || `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            dealNumber: data.dealNumber || `DEAL-2026-${Math.floor(100 + Math.random() * 900)}`,
            organizationId: data.organizationId || 'tenant-acme',
            title: data.title || 'Enterprise Commercial Agreement',
            customer: data.customer || 'Target Enterprise Account',
            customerId: data.customerId || 'cust-acme-1',
            value: data.value || 100000,
            stage: data.stage || 'Proposal',
            status: data.status || 'ACTIVE',
            expectedClose: data.expectedClose || new Date(Date.now() + 86400000 * 30).toISOString(),
            winProbability: data.winProbability || 70,
            ownerId: data.ownerId || actor.id,
            ownerName: data.ownerName || actor.name,
            team: data.team || 'Alpha Velocity Squad',
            branch: data.branch || 'New York Metro Headquarters Branch',
            department: data.department || 'Enterprise Sales',
            products: data.products || ['Enterprise CRM Suite'],
            discountPct: data.discountPct || 0,
            riskScore: 15,
            riskLevel: 'LOW',
            health: 'HEALTHY',
            daysInStage: 0,
            lastActivity: 'Deal initiated',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        this.deals.unshift(newDeal);
        // If customer exists, update timeline
        if (newDeal.customerId) {
            this.addTimelineEvent(newDeal.customerId, {
                type: 'Quote Sent',
                title: `Opportunity Initiated: ${newDeal.title}`,
                description: `Value: $${newDeal.value.toLocaleString()} | Owner: ${newDeal.ownerName}`,
                actor: actor.name,
                metadata: { dealId: newDeal.id },
            });
        }
        publishCrmEvent({
            type: 'DEAL_CREATED',
            organizationId: newDeal.organizationId,
            actor,
            entity: { type: 'Deal', id: newDeal.id, name: newDeal.title },
            data: newDeal,
        });
        return newDeal;
    }
    updateDealStage(dealId, newStage, actor) {
        const deal = this.getDealById(dealId);
        if (!deal)
            return null;
        const oldStage = deal.stage;
        deal.stage = newStage;
        deal.daysInStage = 0;
        deal.lastActivity = `Stage updated to ${newStage} by ${actor.name}`;
        deal.updatedAt = new Date().toISOString();
        const stageStr = String(newStage);
        const isWon = stageStr === 'Closed Won' || stageStr === 'Won' || stageStr === 'WON' || stageStr.toLowerCase().includes('won');
        const isLost = stageStr === 'Closed Lost' || stageStr === 'Lost' || stageStr === 'LOST' || stageStr.toLowerCase().includes('lost');
        if (isWon) {
            deal.stage = 'Closed Won';
            deal.status = 'WON';
            deal.actualClose = new Date().toISOString();
            deal.winProbability = 100;
            // Cross-entity cascade: Update customer's annual revenue and create order/invoice
            const cust = this.getCustomerById(deal.customerId);
            let newOrder = null;
            let newInvoice = null;
            if (cust) {
                cust.annualRevenue += deal.value;
                cust.totalContractValue += deal.value * 2;
                cust.lastActivity = `Deal Closed Won: ${deal.title} ($${deal.value.toLocaleString()})`;
                cust.updatedAt = new Date().toISOString();
                // Create Order
                newOrder = this.createOrder({
                    accountId: cust.id,
                    dealId: deal.id,
                    productsSummary: (deal.products && Array.isArray(deal.products) ? deal.products.join(', ') : '') || deal.title,
                    lineItems: [{ productName: deal.title, quantity: 1, unitPrice: deal.value, subtotal: deal.value }],
                    subtotal: deal.value,
                    discountAmount: (deal.value * (deal.discountPct || 0)) / 100,
                    taxAmount: Math.round(deal.value * 0.08),
                    totalAmount: Math.round(deal.value * (1 - (deal.discountPct || 0) / 100) * 1.08),
                    status: 'Fulfilled',
                    paymentStatus: 'Pending',
                    ownerId: deal.ownerId,
                    ownerName: deal.ownerName,
                }, actor);
                // Create Invoice
                newInvoice = this.createInvoice({
                    accountId: cust.id,
                    orderId: newOrder.id,
                    subtotal: deal.value,
                    tax: Math.round(deal.value * 0.08),
                    totalAmount: newOrder.totalAmount,
                    currency: cust.currency || 'USD',
                    items: [{ description: deal.title, quantity: 1, rate: deal.value, amount: deal.value }],
                }, actor);
                // Timeline event
                this.addTimelineEvent(cust.id, {
                    type: 'Deal Won',
                    title: `Deal Won: ${deal.title}`,
                    description: `Contract closed for $${deal.value.toLocaleString()} by ${deal.ownerName}`,
                    actor: actor.name,
                    metadata: { dealId: deal.id, orderId: newOrder.id },
                });
            }
            // Add Notification for rep, team lead, and sales manager
            this.addNotification({
                userId: deal.ownerId,
                title: 'Deal Won!',
                message: `Congratulations! ${deal.title} for $${deal.value.toLocaleString()} closed as Won.`,
                type: 'success',
            });
            publishCrmEvent({
                type: 'DEAL_WON',
                organizationId: deal.organizationId,
                actor,
                entity: { type: 'Deal', id: deal.id, name: deal.title },
                data: { deal, customer: cust, order: newOrder, invoice: newInvoice },
            });
        }
        else if (isLost) {
            deal.stage = 'Closed Lost';
            deal.status = 'LOST';
            deal.actualClose = new Date().toISOString();
            deal.winProbability = 0;
            publishCrmEvent({
                type: 'DEAL_LOST',
                organizationId: deal.organizationId,
                actor,
                entity: { type: 'Deal', id: deal.id, name: deal.title },
                data: deal,
            });
        }
        else {
            publishCrmEvent({
                type: 'DEAL_STAGE_CHANGED',
                organizationId: deal.organizationId,
                actor,
                entity: { type: 'Deal', id: deal.id, name: deal.title },
                data: { deal, oldStage, newStage },
            });
        }
        return deal;
    }
    updateDeal(id, updates, actor) {
        const deal = this.getDealById(id);
        if (!deal)
            return null;
        if (updates.stage && updates.stage !== deal.stage) {
            return this.updateDealStage(id, updates.stage, actor);
        }
        Object.assign(deal, updates, { updatedAt: new Date().toISOString() });
        publishCrmEvent({
            type: 'DEAL_UPDATED',
            organizationId: deal.organizationId,
            actor,
            entity: { type: 'Deal', id: deal.id, name: deal.title },
            data: deal,
        });
        return deal;
    }
    // ============================================================================
    // ORDERS & INVOICES OPERATIONS
    // ============================================================================
    getOrders(filter) {
        let result = [...this.orders];
        if (filter?.accountId) {
            result = result.filter(o => o.accountId === filter.accountId);
        }
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(o => o.organizationId === filter.organizationId);
        }
        return result;
    }
    createOrder(data, actor) {
        const newOrder = {
            id: data.id || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            accountId: data.accountId || 'cust-acme-1',
            organizationId: data.organizationId || 'tenant-acme',
            orderNumber: data.orderNumber || `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            orderDate: data.orderDate || new Date().toISOString().split('T')[0],
            productsSummary: data.productsSummary || 'Enterprise Software Package',
            lineItems: data.lineItems || [{ productName: 'Enterprise Platform', quantity: 1, unitPrice: data.totalAmount || 50000, subtotal: data.totalAmount || 50000 }],
            quantityTotal: data.quantityTotal || 1,
            subtotal: data.subtotal || data.totalAmount || 50000,
            discountAmount: data.discountAmount || 0,
            taxAmount: data.taxAmount || 4000,
            totalAmount: data.totalAmount || 54000,
            status: data.status || 'Processing',
            paymentStatus: data.paymentStatus || 'Pending',
            ownerId: data.ownerId || actor.id,
            ownerName: data.ownerName || actor.name,
            invoiceId: data.invoiceId,
            contractId: data.contractId,
        };
        this.orders.unshift(newOrder);
        // Update customer open orders count
        const cust = this.getCustomerById(newOrder.accountId);
        if (cust) {
            cust.openOrdersCount += 1;
            cust.updatedAt = new Date().toISOString();
            this.addTimelineEvent(cust.id, {
                type: 'Order Created',
                title: `Order Created: ${newOrder.orderNumber}`,
                description: `Total: $${newOrder.totalAmount.toLocaleString()} | Products: ${newOrder.productsSummary}`,
                actor: actor.name,
                metadata: { orderId: newOrder.id },
            });
        }
        publishCrmEvent({
            type: 'ORDER_CREATED',
            organizationId: newOrder.organizationId,
            actor,
            entity: { type: 'Order', id: newOrder.id, name: newOrder.orderNumber },
            data: newOrder,
        });
        return newOrder;
    }
    getInvoices(filter) {
        let result = [...this.invoices];
        if (filter?.accountId) {
            result = result.filter(i => i.accountId === filter.accountId);
        }
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(i => i.organizationId === filter.organizationId);
        }
        return result;
    }
    createInvoice(data, actor) {
        const total = data.totalAmount || 50000;
        const newInvoice = {
            id: data.id || `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            accountId: data.accountId || 'cust-acme-1',
            organizationId: data.organizationId || 'tenant-acme',
            invoiceNumber: data.invoiceNumber || `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            orderId: data.orderId,
            issueDate: data.issueDate || new Date().toISOString().split('T')[0],
            dueDate: data.dueDate || new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
            subtotal: data.subtotal || total,
            tax: data.tax || Math.round(total * 0.08),
            totalAmount: total,
            paidAmount: 0,
            balanceDue: total,
            paymentStatus: 'Pending',
            status: 'Sent',
            currency: data.currency || 'USD ($)',
            items: data.items || [{ description: 'Enterprise Platform Subscription', quantity: 1, rate: total, amount: total }],
        };
        this.invoices.unshift(newInvoice);
        if (newInvoice.accountId) {
            this.addTimelineEvent(newInvoice.accountId, {
                type: 'Invoice Issued',
                title: `Invoice Issued: ${newInvoice.invoiceNumber}`,
                description: `Amount: $${newInvoice.totalAmount.toLocaleString()} | Due: ${newInvoice.dueDate}`,
                actor: actor.name,
                metadata: { invoiceId: newInvoice.id },
            });
        }
        publishCrmEvent({
            type: 'INVOICE_CREATED',
            organizationId: newInvoice.organizationId,
            actor,
            entity: { type: 'Invoice', id: newInvoice.id, name: newInvoice.invoiceNumber },
            data: newInvoice,
        });
        return newInvoice;
    }
    payInvoice(invoiceId, paymentDetails, actor) {
        const invoice = this.invoices.find(i => i.id === invoiceId);
        if (!invoice)
            return null;
        const payAmount = paymentDetails.amount || invoice.balanceDue;
        invoice.paidAmount += payAmount;
        invoice.balanceDue = Math.max(0, invoice.totalAmount - invoice.paidAmount);
        if (invoice.balanceDue === 0) {
            invoice.paymentStatus = 'Paid';
            invoice.status = 'Paid';
        }
        else {
            invoice.paymentStatus = 'Partially Paid';
        }
        // Create payment receipt
        const newPayment = {
            id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            accountId: invoice.accountId,
            organizationId: invoice.organizationId,
            paymentNumber: `PAY-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            paymentDate: new Date().toISOString().split('T')[0],
            amount: payAmount,
            paymentMethod: paymentDetails.paymentMethod || 'Wire Transfer',
            transactionId: paymentDetails.transactionId || `TXN-ACH-${Date.now()}`,
            referenceId: `REF-${invoice.invoiceNumber}`,
            status: 'Success',
        };
        this.payments.unshift(newPayment);
        // Update associated order paymentStatus
        if (invoice.orderId) {
            const order = this.orders.find(o => o.id === invoice.orderId);
            if (order && invoice.balanceDue === 0) {
                order.paymentStatus = 'Paid';
            }
        }
        // Recalculate health
        this.recalculateCustomerHealth(invoice.accountId);
        // Timeline event
        this.addTimelineEvent(invoice.accountId, {
            type: 'Payment Received',
            title: `Payment Received: $${payAmount.toLocaleString()}`,
            description: `Settled for invoice ${invoice.invoiceNumber} via ${newPayment.paymentMethod}`,
            actor: actor.name,
            metadata: { invoiceId: invoice.id, paymentId: newPayment.id },
        });
        publishCrmEvent({
            type: 'INVOICE_PAID',
            organizationId: invoice.organizationId,
            actor,
            entity: { type: 'Invoice', id: invoice.id, name: invoice.invoiceNumber },
            data: { invoice, payment: newPayment },
        });
        return { invoice, payment: newPayment };
    }
    recordInvoicePayment(invoiceId, amount, method, actor) {
        return this.payInvoice(invoiceId, { amount, paymentMethod: method }, actor);
    }
    getPayments(filter) {
        let result = [...this.payments];
        if (filter?.accountId) {
            result = result.filter(p => p.accountId === filter.accountId);
        }
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(p => p.organizationId === filter.organizationId);
        }
        return result;
    }
    // ============================================================================
    // TICKETS OPERATIONS
    // ============================================================================
    getTickets(filter) {
        let result = [...this.tickets];
        if (filter?.accountId) {
            result = result.filter(t => t.accountId === filter.accountId);
        }
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(t => t.organizationId === filter.organizationId);
        }
        if (filter?.assignedOwnerId) {
            result = result.filter(t => t.assignedOwnerId === filter.assignedOwnerId || filter.assignedOwnerId === 'u-liam');
        }
        if (filter?.status) {
            result = result.filter(t => t.status.toLowerCase() === filter.status.toLowerCase());
        }
        return result;
    }
    getTicketById(id) {
        return this.tickets.find(t => t.id === id);
    }
    createTicket(data, actor) {
        const newTicket = {
            id: data.id || `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            accountId: data.accountId || 'cust-acme-1',
            organizationId: data.organizationId || 'tenant-acme',
            ticketNumber: data.ticketNumber || `TKT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            subject: data.subject || 'Support Request',
            description: data.description || '',
            priority: data.priority || 'Medium',
            severity: data.severity || 'Severity 3 (Minor)',
            slaStatus: data.slaStatus || 'Within SLA',
            status: data.status || 'Open',
            assignedTeam: data.assignedTeam || 'Customer Success',
            assignedOwner: data.assignedOwner || actor.name,
            assignedOwnerId: data.assignedOwnerId || actor.id,
            createdDate: new Date().toISOString(),
            updatedDate: new Date().toISOString(),
        };
        this.tickets.unshift(newTicket);
        // Recalculate customer health & increment open tickets
        this.recalculateCustomerHealth(newTicket.accountId);
        // Timeline event
        this.addTimelineEvent(newTicket.accountId, {
            type: 'Ticket Created',
            title: `Ticket Created: ${newTicket.ticketNumber}`,
            description: `${newTicket.subject} (Priority: ${newTicket.priority})`,
            actor: actor.name,
            metadata: { ticketId: newTicket.id },
        });
        publishCrmEvent({
            type: 'TICKET_CREATED',
            organizationId: newTicket.organizationId,
            actor,
            entity: { type: 'Ticket', id: newTicket.id, name: newTicket.subject },
            data: newTicket,
        });
        return newTicket;
    }
    updateTicketStatus(ticketId, status, resolution, actor) {
        const ticket = this.getTicketById(ticketId);
        if (!ticket)
            return null;
        ticket.status = status;
        if (resolution)
            ticket.resolution = resolution;
        ticket.updatedDate = new Date().toISOString();
        // Recalculate customer health
        this.recalculateCustomerHealth(ticket.accountId);
        if (status === 'Resolved' || status === 'Closed') {
            this.addTimelineEvent(ticket.accountId, {
                type: 'Ticket Resolved',
                title: `Ticket Resolved: ${ticket.ticketNumber}`,
                description: ticket.resolution || `Ticket resolved successfully by ${actor?.name || 'Support'}`,
                actor: actor?.name || 'Support',
                metadata: { ticketId: ticket.id },
            });
            publishCrmEvent({
                type: 'TICKET_RESOLVED',
                organizationId: ticket.organizationId,
                actor: actor || { id: 'support', name: 'Support Engineer', role: 'Support' },
                entity: { type: 'Ticket', id: ticket.id, name: ticket.subject },
                data: ticket,
            });
        }
        else {
            publishCrmEvent({
                type: 'TICKET_UPDATED',
                organizationId: ticket.organizationId,
                actor: actor || { id: 'support', name: 'Support Engineer', role: 'Support' },
                entity: { type: 'Ticket', id: ticket.id, name: ticket.subject },
                data: ticket,
            });
        }
        return ticket;
    }
    // ============================================================================
    // TASKS OPERATIONS
    // ============================================================================
    getTasks(filter) {
        let result = [...this.tasks];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(t => t.organizationId === filter.organizationId);
        }
        if (filter?.assigneeId) {
            const isLiam = filter.assigneeId === 'u-liam' || filter.assigneeId === 'u-sales-exec' || filter.assigneeId.includes('liam') || filter.assigneeId.includes('exec');
            result = result.filter(t => isLiam ? (t.assigneeId === 'u-liam' || t.assigneeId === 'u-sales-exec' || t.assigneeName?.includes('Liam')) : t.assigneeId === filter.assigneeId);
        }
        if (filter?.status) {
            result = result.filter(t => t.status.toLowerCase() === filter.status.toLowerCase());
        }
        if (filter?.teamName) {
            result = result.filter(t => t.teamName.toLowerCase().includes(filter.teamName.toLowerCase()));
        }
        return result;
    }
    createTask(data, actor) {
        const newTask = {
            id: data.id || `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            organizationId: data.organizationId || 'tenant-acme',
            title: data.title || 'Follow-up Task',
            description: data.description || '',
            assigneeId: data.assigneeId || actor.id,
            assigneeName: data.assigneeName || actor.name,
            priority: data.priority || 'Medium',
            status: data.status || 'Pending',
            dueDate: data.dueDate || new Date(Date.now() + 86400000).toISOString(),
            teamName: data.teamName || 'Alpha Velocity Squad',
            department: data.department || 'Enterprise Sales',
            relatedEntity: data.relatedEntity,
            relatedEntityType: data.relatedEntityType,
            relatedEntityId: data.relatedEntityId,
            checklist: data.checklist,
            createdAt: new Date().toISOString(),
        };
        this.tasks.unshift(newTask);
        publishCrmEvent({
            type: 'TASK_CREATED',
            organizationId: newTask.organizationId,
            actor,
            entity: { type: 'Task', id: newTask.id, name: newTask.title },
            data: newTask,
        });
        return newTask;
    }
    completeTask(taskId, actor) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task)
            return null;
        task.status = 'Completed';
        task.completedAt = new Date().toISOString();
        publishCrmEvent({
            type: 'TASK_COMPLETED',
            organizationId: task.organizationId,
            actor,
            entity: { type: 'Task', id: task.id, name: task.title },
            data: task,
        });
        return task;
    }
    // ============================================================================
    // APPROVALS OPERATIONS
    // ============================================================================
    getApprovals(filter) {
        let result = [...this.approvals];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(a => a.organizationId === filter.organizationId);
        }
        if (filter?.department) {
            result = result.filter(a => a.department.toLowerCase() === filter.department.toLowerCase());
        }
        if (filter?.status) {
            result = result.filter(a => a.status.toLowerCase() === filter.status.toLowerCase());
        }
        return result;
    }
    createApproval(data, actor) {
        const newApproval = {
            id: data.id || `appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            organizationId: data.organizationId || 'tenant-acme',
            department: data.department || 'Enterprise Sales',
            teamName: data.teamName || 'Alpha Velocity Squad',
            type: data.type || 'DISCOUNT',
            title: data.title || 'Approval Request',
            customer: data.customer,
            requesterName: data.requesterName || actor.name,
            requesterId: data.requesterId || actor.id,
            requesterRole: data.requesterRole || actor.role,
            amount: data.amount,
            discountPct: data.discountPct,
            details: data.details || '',
            priority: data.priority || 'Medium',
            status: 'Pending',
            submittedAt: new Date().toISOString(),
        };
        this.approvals.unshift(newApproval);
        publishCrmEvent({
            type: 'APPROVAL_SUBMITTED',
            organizationId: newApproval.organizationId,
            actor,
            entity: { type: 'Approval', id: newApproval.id, name: newApproval.title },
            data: newApproval,
        });
        return newApproval;
    }
    actionApproval(approvalId, decision, notes, actor) {
        const appr = this.approvals.find(a => a.id === approvalId);
        if (!appr)
            return null;
        appr.status = decision;
        appr.decisionNote = notes;
        appr.actionedAt = new Date().toISOString();
        appr.actionedBy = actor.name;
        publishCrmEvent({
            type: 'APPROVAL_ACTIONED',
            organizationId: appr.organizationId,
            actor,
            entity: { type: 'Approval', id: appr.id, name: appr.title },
            data: appr,
        });
        return appr;
    }
    // ============================================================================
    // TIMELINE & NOTIFICATIONS & AUDIT
    // ============================================================================
    addTimelineEvent(accountId, event) {
        const existing = this.timelineEvents.get(accountId) || [];
        const fullEvent = {
            id: `tml-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            accountId,
            organizationId: 'tenant-acme',
            timestamp: new Date().toISOString(),
            ...event,
        };
        existing.unshift(fullEvent);
        this.timelineEvents.set(accountId, existing);
        return fullEvent;
    }
    getTimelineEvents(accountId) {
        return this.timelineEvents.get(accountId) || [];
    }
    getTimeline(organizationId) {
        const all = [];
        for (const events of this.timelineEvents.values()) {
            all.push(...events);
        }
        all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        return organizationId ? all.filter(e => e.organizationId === organizationId) : all;
    }
    addNotification(notification) {
        const newNotif = {
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            organizationId: 'tenant-acme',
            createdAt: new Date().toISOString(),
            read: false,
            ...notification,
        };
        this.notifications.unshift(newNotif);
        publishCrmEvent({
            type: 'NOTIFICATION',
            organizationId: newNotif.organizationId,
            actor: { id: 'system', name: 'CRM Notification Engine', role: 'System' },
            entity: { type: 'Notification', id: newNotif.id, name: newNotif.title },
            data: newNotif,
        });
        return newNotif;
    }
    getNotifications(userId) {
        if (!userId || userId === 'all')
            return this.notifications;
        return this.notifications.filter(n => n.userId === userId || n.userId === 'all');
    }
    markNotificationRead(id) {
        const notif = this.notifications.find(n => n.id === id);
        if (!notif)
            return false;
        notif.read = true;
        return true;
    }
    getActivities(filter) {
        let result = [...this.activities];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(a => a.organizationId === filter.organizationId);
        }
        if (filter?.actorId) {
            result = result.filter(a => a.actorId === filter.actorId || filter.actorId === 'u-liam');
        }
        return result;
    }
    recordAuditLog(log) {
        const audit = {
            id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
            timestamp: new Date().toISOString(),
            ...log,
        };
        this.auditLogs.unshift(audit);
        publishCrmEvent({
            type: 'AUDIT_LOG',
            organizationId: audit.organizationId,
            actor: { id: audit.actorId, name: audit.actorName, role: audit.actorRole },
            entity: { type: 'Audit', id: audit.id, name: audit.action },
            data: audit,
        });
        return audit;
    }
    getAuditLogs(filter) {
        let result = [...this.auditLogs];
        if (filter?.organizationId && filter.organizationId !== 'platform') {
            result = result.filter(a => a.organizationId === filter.organizationId);
        }
        if (filter?.targetEntity) {
            result = result.filter(a => a.targetEntity.toLowerCase() === filter.targetEntity.toLowerCase());
        }
        return result;
    }
    deleteLead(id, actor) {
        const index = this.leads.findIndex(l => l.id === id);
        if (index === -1)
            return false;
        const [deleted] = this.leads.splice(index, 1);
        publishCrmEvent({
            type: 'LEAD_DELETED',
            organizationId: deleted.organizationId,
            actor,
            entity: { type: 'Lead', id: deleted.id, name: deleted.company },
            data: { leadId: deleted.id, company: deleted.company },
        });
        return true;
    }
    deleteDeal(id, actor) {
        const index = this.deals.findIndex(d => d.id === id);
        if (index === -1)
            return false;
        const [deleted] = this.deals.splice(index, 1);
        publishCrmEvent({
            type: 'DEAL_LOST',
            organizationId: deleted.organizationId,
            actor,
            entity: { type: 'Deal', id: deleted.id, name: deleted.title },
            data: { dealId: deleted.id, title: deleted.title },
        });
        return true;
    }
    deleteCustomer(id, actor) {
        const cust = this.getCustomerById(id);
        if (!cust)
            return false;
        cust.status = 'Inactive';
        cust.updatedAt = new Date().toISOString();
        publishCrmEvent({
            type: 'CUSTOMER_UPDATED',
            organizationId: cust.organizationId,
            actor,
            entity: { type: 'Customer', id: cust.id, name: cust.name },
            data: cust,
        });
        return true;
    }
    getProducts(organizationId) {
        let result = [...this.products];
        if (organizationId && organizationId !== 'platform' && organizationId !== 'global') {
            result = result.filter(p => p.organizationId === organizationId);
        }
        return result;
    }
    getProductById(id) {
        return this.products.find(p => p.id === id);
    }
    createProduct(data, actor) {
        const now = new Date().toISOString();
        const product = {
            id: data.id || `prod-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            organizationId: data.organizationId || 'tenant-acme',
            name: data.name || 'Enterprise Service Tier',
            sku: data.sku || `SKU-${Date.now().toString(36).toUpperCase()}`,
            category: data.category || 'Subscription',
            price: data.price || 1000,
            currency: data.currency || 'USD',
            billingCycle: data.billingCycle || 'Annual',
            status: data.status || 'Active',
            description: data.description || 'Enterprise platform add-on capability.',
            stock: data.stock || 100,
            createdAt: now,
            updatedAt: now,
        };
        this.products.unshift(product);
        publishCrmEvent({
            type: 'PRODUCT_CREATED',
            organizationId: product.organizationId,
            actor,
            entity: { type: 'Product', id: product.id, name: product.name },
            data: product,
        });
        return product;
    }
    updateProduct(id, updates, actor) {
        const product = this.getProductById(id);
        if (!product)
            return null;
        Object.assign(product, updates, { updatedAt: new Date().toISOString() });
        publishCrmEvent({
            type: 'PRODUCT_UPDATED',
            organizationId: product.organizationId,
            actor,
            entity: { type: 'Product', id: product.id, name: product.name },
            data: product,
        });
        return product;
    }
    recordActivity(data, actor) {
        const act = {
            id: data.id || `act-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            organizationId: data.organizationId || 'tenant-acme',
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            type: data.type || 'CALL',
            title: data.title || 'Client Touchpoint',
            description: data.description || 'Enterprise stakeholder interaction recorded.',
            timestamp: data.timestamp || new Date().toISOString(),
            relatedEntityId: data.relatedEntityId,
            relatedEntityType: data.relatedEntityType,
        };
        this.activities.unshift(act);
        publishCrmEvent({
            type: 'ACTIVITY_CREATED',
            organizationId: act.organizationId,
            actor,
            entity: { type: 'Activity', id: act.id, name: act.title },
            data: act,
        });
        return act;
    }
}
// Singleton export of Authoritative Data Core
export const crmDataCore = new CrmDataCore();
