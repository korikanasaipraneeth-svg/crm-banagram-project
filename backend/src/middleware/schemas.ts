import { z } from 'zod';

// Shared building blocks
const idSchema = z.string().uuid().or(z.string().min(3)); // Supporting legacy 'lead-123' etc.
const tenantIdSchema = z.string().min(3);
const emailSchema = z.string().email();

// 1. Lead Schemas
export const createLeadSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    company: z.string().min(2).max(100),
    email: emailSchema.optional(),
    phone: z.string().optional(),
    status: z.enum(['New', 'Contacted', 'Qualified', 'Converted', 'Disqualified']).optional()
  }).passthrough(),
  params: z.object({}),
  query: z.object({})
});

export const updateLeadSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    company: z.string().min(2).max(100).optional(),
    email: emailSchema.optional(),
    phone: z.string().optional(),
    status: z.enum(['New', 'Contacted', 'Qualified', 'Converted', 'Disqualified']).optional()
  }).passthrough(),
  params: z.object({
    id: idSchema
  }),
  query: z.object({})
});

export const convertLeadSchema = z.object({
  body: z.object({
    accountId: idSchema.optional(),
    createOpportunity: z.boolean().optional(),
    opportunityValue: z.number().positive().optional()
  }).passthrough(),
  params: z.object({
    id: idSchema
  }),
  query: z.object({})
});

// 2. Deal Schemas
export const updateDealStageSchema = z.object({
  body: z.object({
    stage: z.enum(['Discovery', 'Prospecting', 'Qualification', 'Proposal', 'Negotiation', 'Contract', 'Closed Won', 'Closed Lost'])
  }).passthrough(),
  params: z.object({
    id: idSchema
  }),
  query: z.object({})
});

// 3. Task Schemas
export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(150),
    dueDate: z.string().datetime().or(z.string()),
    priority: z.enum(['Low', 'Medium', 'High']).optional(),
    description: z.string().optional()
  }).passthrough(),
  params: z.object({}),
  query: z.object({})
});

export const updateTaskStatusSchema = z.object({
  body: z.object({
    status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled'])
  }).passthrough(),
  params: z.object({
    id: idSchema
  }),
  query: z.object({})
});

// 4. AI Query Schema
export const aiQuerySchema = z.object({
  body: z.object({
    prompt: z.string().min(2).max(1000)
  }).passthrough(),
  params: z.object({}),
  query: z.object({})
});

// 5. Quotation Schemas
export const createQuotationSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(150),
    customerId: idSchema,
    dealId: idSchema.optional(),
    totalAmount: z.number().positive(),
    discountPct: z.number().min(0).max(100).optional(),
    validUntil: z.string().optional()
  }).passthrough(),
  params: z.object({}),
  query: z.object({})
});

// 6. Activity Schemas
export const logActivitySchema = z.object({
  body: z.object({
    type: z.enum(['Call', 'Email', 'Meeting', 'Note']),
    subject: z.string().min(3).max(200),
    customerOrLead: z.string().min(2).max(100),
    outcome: z.string().optional(),
    durationMinutes: z.number().min(1).max(1440).optional(),
    timestamp: z.string().optional()
  }).passthrough(),
  params: z.object({}),
  query: z.object({})
});
