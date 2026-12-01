/**
 * ARSP CRM — ENTERPRISE GROUNDED RAG ENGINE
 * Tenant-Isolated Knowledge Retrieval with Role-Based Metadata Filtering (AI1, AI2, AI8)
 */

import { SecurityUserContext, ROLE_HIERARCHY, UserRole } from '../security/authorizationPolicy.js';

export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  title: string;
  category: 'Policy' | 'Product' | 'Security' | 'Playbook' | 'Pricing' | 'SLA' | 'Contracts' | 'Invoices' | 'Quotations' | 'Agreements' | 'Attachments' | string;
  content: string;
  requiredRole: string; // Minimum role required to view or retrieve this document chunk
  tags: string[];
  updatedAt: string;
}

export interface RetrievalResult {
  documentId: string;
  title: string;
  category: string;
  excerpt: string;
  similarityScore: number;
  citation: string;
}

export interface IngestDocumentPayload {
  id?: string;
  tenantId: string;
  title: string;
  category: string;
  content: string;
  requiredRole?: string;
  rolesAllowed?: string[];
  tags?: string[];
  accessLevel?: string;
}

// Enterprise default grounded knowledge base
const KNOWLEDGE_BASE: KnowledgeDocument[] = [
  {
    id: 'kb-sales-playbook',
    tenantId: 'tenant-acme',
    title: 'Enterprise Q4 Sales Strategy & Discount Matrix',
    category: 'Playbook',
    content: 'Standard discounts up to 10% can be approved by Sales Executives. Discounts from 11% to 20% require Sales Manager approval. Discounts exceeding 20% mandate Organization Admin sign-off with VP approval. Fast-track approval SLA is 4 business hours.',
    requiredRole: UserRole.SALES_EXECUTIVE,
    tags: ['pricing', 'discounts', 'approval', 'sales'],
    updatedAt: '2026-09-15T09:00:00Z',
  },
  {
    id: 'kb-sec-compliance',
    tenantId: 'tenant-acme',
    title: 'SOC2 Type II & FedRAMP Security Architecture Guidelines',
    category: 'Security',
    content: 'All CRM telemetry and data streams are encrypted at rest with AES-256 and in transit via TLS 1.3. Multi-tenant database queries must strictly enforce tenant_id partition constraints. Cross-tenant queries are blocked at the ORM/SQL layer.',
    requiredRole: UserRole.TEAM_LEAD,
    tags: ['security', 'compliance', 'soc2', 'tenant-isolation'],
    updatedAt: '2026-09-01T12:00:00Z',
  },
  {
    id: 'kb-sla-policy',
    tenantId: 'tenant-acme',
    title: 'Customer Success SLA & Support Escalation Tiers',
    category: 'SLA',
    content: 'Severity 1 (System Down) incidents have a guaranteed 15-minute response SLA. Severity 2 incidents have 1 hour response SLA. Escalation chain routes from Support Lead -> Sales Manager -> Regional Director.',
    requiredRole: UserRole.SALES_EXECUTIVE,
    tags: ['sla', 'support', 'escalation', 'customer'],
    updatedAt: '2026-08-20T10:30:00Z',
  },
  {
    id: 'kb-exec-governance',
    tenantId: 'tenant-acme',
    title: 'Executive Board Governance & Acquisition Playbook',
    category: 'Policy',
    content: 'Confidential executive governance guidelines for enterprise mergers, major contract acquisitions above $1M ARR, and compliance audit schedules. Restricted strictly to Organization Admins and Platform Admins.',
    requiredRole: UserRole.ORG_ADMIN,
    tags: ['governance', 'board', 'confidential', 'mergers'],
    updatedAt: '2026-09-10T14:00:00Z',
  },
  {
    id: 'kb-prod-specs',
    tenantId: 'tenant-acme',
    title: 'TENANTHRX Omnichannel Suite V4 Feature Specifications',
    category: 'Product',
    content: 'TENANTHRX CRM includes native real-time SSE event bus, multi-tenant RBAC/ABAC engine, dynamic 3D WebGL analytics visualization, automated BANT lead scoring, and bi-directional customer timeline sync.',
    requiredRole: UserRole.CUSTOMER,
    tags: ['product', 'architecture', 'features', 'specifications'],
    updatedAt: '2026-09-28T08:00:00Z',
  },
];

export class GroundedRagEngine {
  /**
   * Performs semantic / keyword grounded document retrieval.
   * Strictly enforces:
   * 1. Multi-tenant isolation: (doc.tenantId === user.tenantId)
   * 2. Role-based metadata filtering: user.role >= doc.requiredRole
   */
  static search(query: string, user: SecurityUserContext, topK: number = 3): RetrievalResult[] {
    const userRank = ROLE_HIERARCHY[user.role] || 0;
    let cleanQuery = (query || '').replace(/\+/g, ' ');
    try {
      cleanQuery = decodeURIComponent(cleanQuery);
    } catch {
      // If query contains literal % signs (e.g. "20% discount") that are not URL-encoded, keep as-is
    }
    cleanQuery = cleanQuery.toLowerCase().trim();
    if (!cleanQuery) return [];

    const STOP_WORDS = new Set([
      'the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'in', 'to', 'for', 'of', 'or', 'by', 'with', 'from',
      'that', 'this', 'it', 'as', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
      'did', 'but', 'if', 'then', 'else', 'when', 'up', 'down', 'out', 'all', 'any', 'both', 'each', 'few', 'more',
      'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can',
      'will', 'just', 'should', 'now', 'what', 'who', 'how', 'where', 'why'
    ]);
    const rawTerms = cleanQuery.split(/[\s,;.\-_+]+/).filter(t => t.length > 2);
    const queryTerms = rawTerms.filter(t => !STOP_WORDS.has(t));
    if (queryTerms.length === 0) return [];

    const eligibleDocs = KNOWLEDGE_BASE.filter(doc => {
      // 1. Tenant match (unless Platform Admin)
      if (user.role !== UserRole.PLATFORM_ADMIN && doc.tenantId !== user.tenantId) {
        return false;
      }

      // 2. Role authorization check
      const docRequiredRank = ROLE_HIERARCHY[doc.requiredRole] || 0;
      if (userRank < docRequiredRank) {
        return false;
      }

      return true;
    });

    const scored = eligibleDocs.map(doc => {
      let score = 0;
      const lowerTitle = doc.title.toLowerCase();
      const lowerContent = doc.content.toLowerCase();
      const lowerTags = doc.tags.map(t => t.toLowerCase());

      for (const term of queryTerms) {
        if (lowerTitle.includes(term)) score += 3.0;
        if (lowerTags.includes(term)) score += 2.0;
        if (lowerContent.includes(term)) score += 1.0;
      }

      return {
        doc,
        score,
      };
    });

    return scored
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map(item => ({
        documentId: item.doc.id,
        title: item.doc.title,
        category: item.doc.category,
        excerpt: item.doc.content.length > 200 ? item.doc.content.slice(0, 200) + '...' : item.doc.content,
        similarityScore: Math.min(0.99, Number((0.65 + (item.score / 15)).toFixed(3))),
        citation: `[Source: ${item.doc.title} (${item.doc.category})]`,
      }));
  }

  /**
   * Adds or indexes a new document in the RAG repository.
   */
  static indexDocument(doc: Omit<KnowledgeDocument, 'id' | 'updatedAt'> & { id?: string }): KnowledgeDocument {
    const newDoc: KnowledgeDocument = {
      ...doc,
      id: doc.id || `kb-doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      updatedAt: new Date().toISOString(),
    };
    KNOWLEDGE_BASE.push(newDoc);
    return newDoc;
  }

  /**
   * Ingests, chunks, and indexes a document into the RAG vector store.
   * Handles tenant isolation and role assignment based on access level.
   */
  static ingestAndIndexDocument(payload: IngestDocumentPayload): KnowledgeDocument[] {
    let requiredRole = payload.requiredRole;
    if (!requiredRole) {
      if (payload.rolesAllowed && payload.rolesAllowed.length > 0) {
        if (payload.rolesAllowed.includes(UserRole.SALES_MANAGER) || payload.rolesAllowed.includes('Sales Manager')) {
          requiredRole = UserRole.SALES_MANAGER;
        } else if (payload.rolesAllowed.includes(UserRole.ORG_ADMIN) || payload.rolesAllowed.includes('Admin')) {
          requiredRole = UserRole.ORG_ADMIN;
        } else {
          requiredRole = payload.rolesAllowed[0];
        }
      } else if (payload.accessLevel === 'Customer Accessible') {
        requiredRole = UserRole.CUSTOMER;
      } else {
        requiredRole = UserRole.SALES_EXECUTIVE;
      }
    }

    // Sanitize document content against indirect prompt injection vectors (D-04)
    const rawContent = (payload.content || '')
      .replace(/\[\s*(system|assistant|instruction|override)\b.*?\]/gi, '[DOCUMENT_NOTE]')
      .replace(/<\/?(system|assistant|admin|user)>/gi, '')
      .trim();
    if (!rawContent) {
      return [];
    }

    // Auto-extract tags from category and title
    const tags = new Set<string>(payload.tags || []);
    tags.add(payload.category.toLowerCase());
    payload.title.toLowerCase().split(/\s+/).filter(w => w.length > 3).forEach(w => tags.add(w));

    // Chunking: If document content exceeds 400 chars, chunk into ~350 char segments with 50 char overlap
    const chunkSize = 350;
    const chunkOverlap = 50;
    const indexedChunks: KnowledgeDocument[] = [];

    if (rawContent.length <= chunkSize) {
      const doc = this.indexDocument({
        id: payload.id,
        tenantId: payload.tenantId,
        title: payload.title,
        category: payload.category,
        content: rawContent,
        requiredRole,
        tags: Array.from(tags),
      });
      indexedChunks.push(doc);
    } else {
      let startIndex = 0;
      let chunkNum = 1;
      while (startIndex < rawContent.length) {
        const endIndex = Math.min(startIndex + chunkSize, rawContent.length);
        const chunkText = rawContent.substring(startIndex, endIndex);
        const doc = this.indexDocument({
          id: payload.id ? `${payload.id}-chunk-${chunkNum}` : undefined,
          tenantId: payload.tenantId,
          title: `${payload.title} (Part ${chunkNum})`,
          category: payload.category,
          content: chunkText,
          requiredRole,
          tags: Array.from(tags),
        });
        indexedChunks.push(doc);
        chunkNum++;
        if (endIndex === rawContent.length) break;
        startIndex += (chunkSize - chunkOverlap);
      }
    }

    return indexedChunks;
  }

  /**
   * Returns all documents indexed for a specific tenant (for debugging/audit).
   */
  static getDocumentsForTenant(tenantId: string): KnowledgeDocument[] {
    return KNOWLEDGE_BASE.filter(d => d.tenantId === tenantId);
  }
}
