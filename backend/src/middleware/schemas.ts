import { z } from 'zod';

// Shared building blocks
const idSchema = z.string().uuid().or(z.string().min(1)); // Supporting legacy 'lead-123' etc.
const tenantIdSchema = z.string().min(1);
const emailSchema = z.string().email();

// 1. Lead Schemas
export const createLeadSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    company: z.string().min(1).max(100).optional(),
    title: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    status: z.enum(['New', 'Contacted', 'Qualified', 'Converted', 'Disqualified', 'active', 'Active']).or(z.string()).optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

export const updateLeadSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    company: z.string().min(1).max(100).optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    status: z.enum(['New', 'Contacted', 'Qualified', 'Converted', 'Disqualified', 'active', 'Active']).or(z.string()).optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

export const convertLeadSchema = z.object({
  body: z.object({
    accountId: idSchema.optional(),
    createOpportunity: z.boolean().optional(),
    opportunityValue: z.number().positive().optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

// 2. Deal Schemas
export const updateDealStageSchema = z.object({
  body: z.object({
    stage: z.enum(['Discovery', 'Prospecting', 'Qualification', 'Qualified', 'Proposal', 'Negotiation', 'Contract', 'Closed Won', 'Closed Lost']).or(z.string()).optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

// 3. Task Schemas
export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(150).optional(),
    name: z.string().optional(),
    dueDate: z.string().optional(),
    priority: z.enum(['Low', 'Medium', 'High']).or(z.string()).optional(),
    description: z.string().optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

export const updateTaskStatusSchema = z.object({
  body: z.object({
    status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled', 'active', 'Active', 'TODO', 'DONE']).or(z.string()).optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

// 4. AI Query Schema
export const aiQuerySchema = z.object({
  body: z.object({
    prompt: z.string().min(1).max(2000).optional(),
    query: z.string().optional(),
    message: z.string().optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

// 5. Quotation Schemas
export const createQuotationSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(150).optional(),
    name: z.string().optional(),
    customerId: idSchema.optional(),
    dealId: idSchema.optional(),
    totalAmount: z.number().optional(),
    value: z.number().optional(),
    amount: z.number().optional(),
    discountPct: z.number().min(0).max(100).optional(),
    validUntil: z.string().optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});

// 6. Activity Schemas
export const logActivitySchema = z.object({
  body: z.object({
    type: z.enum(['Call', 'Email', 'Meeting', 'Note', 'standard']).or(z.string()).optional(),
    subject: z.string().optional(),
    title: z.string().optional(),
    customerOrLead: z.string().optional(),
    company: z.string().optional(),
    outcome: z.string().optional(),
    durationMinutes: z.number().min(1).max(1440).optional(),
    timestamp: z.string().optional()
  }).passthrough(),
  params: z.record(z.string(), z.any()).optional(),
  query: z.record(z.string(), z.any()).optional()
});
