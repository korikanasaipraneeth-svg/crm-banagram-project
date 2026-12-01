/**
 * TENANTHRX CRM Enterprise — Master OpenAPI 3.0.3 Specification
 * Provides complete machine-readable contract documentation for all REST API endpoints.
 */

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'TENANTHRX CRM Enterprise REST API',
    version: '4.0.0-enterprise',
    description: 'Autonomous AI-Native Customer Relationship Management Platform with 9-Tier RBAC, Multi-Tenant Isolation, Grounded RAG, and Real-Time Event Bus.',
    contact: {
      name: 'TENANTHRX Enterprise Architecture Team',
      email: 'architecture@tenanthrx.io',
      url: 'https://tenanthrx.io',
    },
    license: {
      name: 'Proprietary Enterprise License',
      url: 'https://tenanthrx.io/license',
    },
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
    {
      url: 'https://api.crm.tenanthrx.io',
      description: 'Production Global Gateway',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Provide cryptographic JWT issued by /api/v1/auth/login or dev token in development.',
      },
      TenantHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'x-tenant-id',
        description: 'Multi-tenant organization scope identifier (for Platform Admins switching tenants).',
      },
    },
    schemas: {
      StandardResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          requestId: { type: 'string', example: 'REQ-1791983215-ABC123' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          error: { type: 'string', example: 'Detailed error message' },
          message: { type: 'string', example: 'Detailed error message' },
          requestId: { type: 'string', example: 'REQ-1791983215-ABC123' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      ErrorEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          error: { type: 'string', example: 'Detailed error message' },
          message: { type: 'string', example: 'Detailed error message' },
          requestId: { type: 'string', example: 'REQ-1791983215-ABC123' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      AuditEvent: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'audit-001' },
          userId: { type: 'string', example: 'u-123' },
          tenantId: { type: 'string', example: 'tenant-acme' },
          action: { type: 'string', example: 'DEAL_DISCOUNT_APPROVED' },
          resource: { type: 'string', example: 'deal-001' },
          ipAddress: { type: 'string', example: '127.0.0.1' },
          userAgent: { type: 'string', example: 'Mozilla/5.0...' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      HealthStatus: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['healthy', 'shutting_down', 'unhealthy'], example: 'healthy' },
          service: { type: 'string', example: 'arsp-crm-backend' },
          version: { type: 'string', example: '4.0.0-enterprise' },
          environment: { type: 'string', example: 'development' },
          database: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'online' },
              pool: {
                type: 'object',
                properties: {
                  totalCount: { type: 'integer', example: 5 },
                  idleCount: { type: 'integer', example: 4 },
                  waitingCount: { type: 'integer', example: 0 },
                },
              },
            },
          },
          telemetry: {
            type: 'object',
            properties: {
              uptimeSeconds: { type: 'number', example: 1245.8 },
              memoryUsageMB: { type: 'number', example: 85.4 },
              p50LatencyMs: { type: 'number', example: 4.2 },
              p95LatencyMs: { type: 'number', example: 12.8 },
              p99LatencyMs: { type: 'number', example: 28.5 },
            },
          },
        },
      },
      Lead: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'lead-001' },
          organizationId: { type: 'string', example: 'tenant-acme' },
          name: { type: 'string', example: 'Apex Cloud Systems' },
          contactPerson: { type: 'string', example: 'David Chen' },
          email: { type: 'string', format: 'email', example: 'dchen@apexcloud.io' },
          phone: { type: 'string', example: '+1 (555) 234-8901' },
          company: { type: 'string', example: 'Apex Cloud Systems' },
          source: { type: 'string', example: 'Website Demo Request' },
          status: { type: 'string', enum: ['New', 'Contacted', 'Qualified', 'Lost', 'Converted'], example: 'Qualified' },
          score: { type: 'integer', minimum: 0, maximum: 100, example: 92 },
          assignedTo: { type: 'string', example: 'Liam Cooper' },
          ownerId: { type: 'string', example: 'u-liam' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Deal: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'deal-001' },
          organizationId: { type: 'string', example: 'tenant-acme' },
          dealNumber: { type: 'string', example: 'D-2026-001' },
          title: { type: 'string', example: 'Enterprise CRM Migration & AI Rollout' },
          customerName: { type: 'string', example: 'FinTech Velocity Inc.' },
          customerId: { type: 'string', example: 'cust-002' },
          value: { type: 'number', example: 148000.00 },
          stage: { type: 'string', enum: ['Discovery', 'Proposal', 'Negotiation', 'Contract', 'Won', 'Lost'], example: 'Negotiation' },
          winProbability: { type: 'integer', minimum: 0, maximum: 100, example: 85 },
          riskScore: { type: 'integer', minimum: 0, maximum: 100, example: 8 },
          ownerId: { type: 'string', example: 'u-liam' },
          ownerName: { type: 'string', example: 'Liam Cooper' },
          expectedClose: { type: 'string', format: 'date', example: '2026-11-30' },
        },
      },
      Customer: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'cust-001' },
          organizationId: { type: 'string', example: 'tenant-acme' },
          name: { type: 'string', example: 'Apex Cloud Systems' },
          company: { type: 'string', example: 'Apex Cloud Systems' },
          email: { type: 'string', format: 'email', example: 'contact@apexcloud.io' },
          phone: { type: 'string', example: '+1 (555) 234-8901' },
          status: { type: 'string', example: 'Active' },
          tier: { type: 'string', enum: ['Enterprise', 'Growth', 'Standard'], example: 'Enterprise' },
          industry: { type: 'string', example: 'Cloud Infrastructure' },
          healthScore: { type: 'integer', minimum: 0, maximum: 100, example: 96 },
          arr: { type: 'number', example: 240000.00 },
          ownerId: { type: 'string', example: 'u-liam' },
          ownerName: { type: 'string', example: 'Liam Cooper' },
        },
      },
      ApprovalItem: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'appr-12345' },
          tenantId: { type: 'string', example: 'tenant-acme' },
          type: { type: 'string', example: 'Deal Discount Approval' },
          title: { type: 'string', example: 'Discount Request: FinTech Velocity Inc.' },
          requesterId: { type: 'string', example: 'u-liam' },
          requesterName: { type: 'string', example: 'Liam Cooper' },
          requesterRole: { type: 'string', example: 'Sales Executive' },
          targetApproverRole: { type: 'string', example: 'Sales Manager' },
          status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'ESCALATED', 'EXPIRED'], example: 'PENDING' },
          discountPct: { type: 'number', example: 18.0 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      CopilotQueryRequest: {
        type: 'object',
        required: ['prompt'],
        properties: {
          prompt: { type: 'string', example: 'What is our standard discount matrix policy?' },
          proposedAction: {
            type: 'object',
            properties: {
              type: { type: 'string', example: 'APPLY_DISCOUNT' },
              payload: { type: 'object' },
            },
          },
        },
      },
      CopilotQueryResponse: {
        type: 'object',
        properties: {
          answer: { type: 'string', example: 'Based on authorized knowledge base...' },
          citations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                citation: { type: 'string' },
                similarityScore: { type: 'number' },
              },
            },
          },
          riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
          hitlRequired: { type: 'boolean' },
          hitlApprovalId: { type: 'string' },
          auditLogId: { type: 'string' },
          confidence: { type: 'number' },
          isGrounded: { type: 'boolean' },
        },
      },
    },
  },
  security: [
    { BearerAuth: [] },
  ],
  paths: {
    '/health': {
      get: {
        summary: 'System Liveness & Health Probe',
        description: 'Returns real-time backend operational status, PostgreSQL connection pool health, and observability metrics.',
        security: [],
        responses: {
          '200': {
            description: 'Backend is healthy and operational',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthStatus' } } },
          },
          '503': {
            description: 'System is shutting down or database is offline',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/health/ready': {
      get: {
        summary: 'Readiness Probe (Kubernetes / Orchestrator)',
        description: 'Verifies the application is ready to accept incoming production traffic.',
        security: [],
        responses: {
          '200': { description: 'Application is ready' },
          '503': { description: 'Application unready or draining' },
        },
      },
    },
    '/health/live': {
      get: {
        summary: 'Liveness Probe (Kubernetes / Orchestrator)',
        description: 'Lightweight liveness probe checking process heartbeats.',
        security: [],
        responses: {
          '200': { description: 'Process alive' },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        summary: 'Enterprise Authentication Gateway',
        description: 'Authenticates enterprise user credentials using scrypt and returns cryptographic signed JWT with tenant claims.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'sales.exec@acme.com' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Authentication successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    token: { type: 'string' },
                    user: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        email: { type: 'string' },
                        role: { type: 'string' },
                        tenantId: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          '401': {
            description: 'Invalid credentials or account locked',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/v1/leads': {
      get: {
        summary: 'List Ingested Leads',
        description: 'Retrieves tenant-isolated leads with pagination, search query, status filters, and sorting.',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search term across name, company, email' },
          { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Filter by lead qualification status' },
        ],
        responses: {
          '200': {
            description: 'Paginated lead collection',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Lead' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer' },
                        limit: { type: 'integer' },
                        total: { type: 'integer' },
                        pages: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized' },
        },
      },
      post: {
        summary: 'Create New Lead Prospect',
        description: 'Captures and ingests a new sales lead with automated multi-factor AI scoring.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'company', 'email'],
                properties: {
                  name: { type: 'string', example: 'Vertex AI Corp' },
                  company: { type: 'string', example: 'Vertex AI Corp' },
                  contactPerson: { type: 'string', example: 'Sarah Connor' },
                  email: { type: 'string', format: 'email', example: 'sarah@vertex.io' },
                  phone: { type: 'string', example: '+1 555-0199' },
                  source: { type: 'string', example: 'Webinar' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Lead created successfully',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Lead' } } },
          },
          '400': { description: 'Validation error' },
        },
      },
    },
    '/api/v1/deals': {
      get: {
        summary: 'List Opportunities & Pipeline Deals',
        description: 'Returns tenant-isolated commercial pipeline deals.',
        responses: {
          '200': {
            description: 'List of active deals',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Deal' } } } },
          },
        },
      },
    },
    '/api/v1/customers': {
      get: {
        summary: 'List Enterprise Customer Accounts',
        description: 'Returns customer organizations scoped to authenticated tenant.',
        responses: {
          '200': {
            description: 'List of customers',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Customer' } } } },
          },
        },
      },
    },
    '/api/v1/approvals': {
      get: {
        summary: 'List Approval Center Items',
        description: 'Returns pending and resolved approval requests routed to current user role.',
        responses: {
          '200': {
            description: 'List of approvals and SLA metrics',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        items: { type: 'array', items: { $ref: '#/components/schemas/ApprovalItem' } },
                        stats: {
                          type: 'object',
                          properties: {
                            pending: { type: 'integer' },
                            approved: { type: 'integer' },
                            slaBreached: { type: 'integer' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/ai/copilot/query': {
      post: {
        summary: 'Grounded AI Copilot & Semantic Retrieval',
        description: 'Executes natural language queries with Grounded RAG synthesis, prompt injection firewall, and HITL action interception.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CopilotQueryRequest' } } },
        },
        responses: {
          '200': {
            description: 'Grounded Copilot answer with source citations and risk scoring',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CopilotQueryResponse' } } },
          },
          '400': {
            description: 'Prompt injection or jailbreak attempt blocked by security firewall',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '429': {
            description: 'AI token quota or sliding-window rate limit exceeded',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/v1/search': {
      get: {
        summary: 'Global Multi-Entity CRM Search',
        description: 'Performs unified tokenized search across customers, contacts, leads, deals, orders, and documents with role-aware filtering.',
        parameters: [
          { name: 'q', in: 'query', required: true, schema: { type: 'string' }, description: 'Query string to search' },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': {
            description: 'Consolidated search results across all authorized entities',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        leads: { type: 'array', items: { type: 'object' } },
                        customers: { type: 'array', items: { type: 'object' } },
                        deals: { type: 'array', items: { type: 'object' } },
                        contacts: { type: 'array', items: { type: 'object' } },
                        documents: { type: 'array', items: { type: 'object' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/realtime/stream': {
      get: {
        summary: 'Server-Sent Events (SSE) Real-Time Notification Stream',
        description: 'Maintains long-lived HTTP connection streaming monotonic CRM update events with Last-Event-ID catch-up.',
        parameters: [
          { name: 'ticket', in: 'query', schema: { type: 'string' }, description: 'Single-use SSE connection ticket' },
          { name: 'Last-Event-ID', in: 'header', schema: { type: 'string' }, description: 'Sequence ID for replaying missed events' },
        ],
        responses: {
          '200': {
            description: 'Text stream delivering JSON SSE events',
            content: { 'text/event-stream': {} },
          },
          '401': { description: 'Missing or invalid authentication / SSE ticket' },
        },
      },
    },
    '/api/v1/auth/me': {
      get: {
        summary: 'Get Authenticated User Profile',
        description: 'Returns profile, tenant context, and role clearance for currently authenticated session.',
        responses: {
          '200': {
            description: 'Authenticated user profile',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/StandardResponse' } } },
          },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/health/live': {
      get: {
        summary: 'Liveness Probe (Kubernetes / Orchestrator)',
        description: 'Lightweight liveness probe checking process heartbeats.',
        security: [],
        responses: {
          '200': { description: 'Process alive' },
        },
      },
    },
    '/api/v1/health/ready': {
      get: {
        summary: 'Readiness Probe (Kubernetes / Orchestrator)',
        description: 'Verifies the application is ready to accept incoming production traffic.',
        security: [],
        responses: {
          '200': { description: 'Application is ready' },
          '503': { description: 'Application unready or draining' },
        },
      },
    },
    '/api/v1/realtime/ticket': {
      post: {
        summary: 'Create Single-Use SSE Real-Time Ticket',
        description: 'Issues a cryptographically signed, short-lived (60s) ticket for authenticating native EventSource SSE connections.',
        responses: {
          '200': {
            description: 'SSE ticket created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    ticket: { type: 'string', example: 'sse-ticket-abc123xyz' },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/ai/grounded-query': {
      post: {
        summary: 'Grounded RAG AI Query',
        description: 'Executes context-grounded natural language search across tenant records.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CopilotQueryRequest' } } },
        },
        responses: {
          '200': {
            description: 'Grounded answer',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CopilotQueryResponse' } } },
          },
        },
      },
    },
    '/api/v1/ai/copilot/actions/propose': {
      post: {
        summary: 'Propose High-Risk Copilot Action',
        description: 'Analyzes intended mutation and issues a Human-In-The-Loop proposal ticket with risk score.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        responses: {
          '200': {
            description: 'Proposed action ticket generated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/StandardResponse' } } },
          },
        },
      },
    },
    '/api/v1/ai/copilot/actions/execute': {
      post: {
        summary: 'Execute Approved Copilot Action',
        description: 'Executes an action proposal that has received explicit human approval.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        responses: {
          '200': {
            description: 'Action executed successfully',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/StandardResponse' } } },
          },
        },
      },
    },
    '/api/v1/global-search': {
      get: {
        summary: 'Global Multi-Entity CRM Search',
        description: 'Performs unified tokenized search across customers, contacts, leads, deals, orders, and documents.',
        parameters: [
          { name: 'q', in: 'query', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '200': {
            description: 'Search results',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/StandardResponse' } } },
          },
        },
      },
    },
  },
};
