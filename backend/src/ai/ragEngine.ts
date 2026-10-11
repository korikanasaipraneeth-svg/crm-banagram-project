/**
 * ARSP CRM — ENTERPRISE GROUNDED RAG ENGINE
 * Tenant-Isolated Knowledge Retrieval with Role-Based Metadata Filtering
 */

import { SecurityUserContext, ROLE_HIERARCHY, UserRole } from '../security/authorizationPolicy.js';

export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  title: string;
  category: 'Policy' | 'Product' | 'Security' | 'Playbook' | 'Pricing' | 'SLA';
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
    title: 'ARSP Omnichannel Suite V4 Feature Specifications',
    category: 'Product',
    content: 'ARSP CRM includes native real-time SSE event bus, multi-tenant RBAC/ABAC engine, dynamic 3D WebGL analytics visualization, automated BANT lead scoring, and bi-directional customer timeline sync.',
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
    const queryTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);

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
        excerpt: item.doc.content.slice(0, 200) + '...',
        similarityScore: Math.min(0.99, Number((0.65 + (item.score / 15)).toFixed(3))),
        citation: `[Source: ${item.doc.title} (${item.doc.category})]`,
      }));
  }

  /**
   * Adds or indexes a new document in the RAG repository.
   */
  static indexDocument(doc: Omit<KnowledgeDocument, 'id' | 'updatedAt'>): KnowledgeDocument {
    const newDoc: KnowledgeDocument = {
      ...doc,
      id: `kb-doc-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    KNOWLEDGE_BASE.push(newDoc);
    return newDoc;
  }
}
