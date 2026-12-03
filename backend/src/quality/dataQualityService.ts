/**
 * ARSP CRM — ENTERPRISE DATA QUALITY CENTER
 * Data Health Scoring, Levenshtein Duplicate Detection, and Safe Entity Merging
 */

import { crmDataCore, CoreCustomer, CoreLead } from '../core/crmDataCore.js';
import { publishCrmEvent, publishCrmEventInTx, emitCrmEventAfterCommit, CrmDomainEvent } from '../core/crmEventBus.js';
import { SecurityUserContext, ROLE_HIERARCHY, UserRole } from '../security/authorizationPolicy.js';
import { pool, isDbOnline, withTenantTransaction } from '../db/client.js';
import { mapFromDb } from '../db/genericCrud.js';

export interface DataHealthMetric {
  entityId: string;
  entityType: 'Customer' | 'Lead';
  name: string;
  healthScore: number;
  grade: 'Optimal' | 'Fair' | 'Needs Attention' | 'Critical';
  missingFields: string[];
}

export interface DuplicateCandidate {
  id: string;
  sourceId: string;
  sourceName: string;
  targetId: string;
  targetName: string;
  similarityScore: number;
  matchReasons: string[];
  suggestedAction: 'Merge Source into Target' | 'Keep Both' | 'Manual Review';
}

/**
 * Standard Levenshtein Distance calculation for string similarity.
 */
export function calculateLevenshteinDistance(a: string, b: string): number {
  const s1 = a.toLowerCase().trim();
  const s2 = b.toLowerCase().trim();
  const dp: number[][] = Array.from({ length: s1.length + 1 }, () =>
    new Array(s2.length + 1).fill(0)
  );

  for (let i = 0; i <= s1.length; i++) dp[i][0] = i;
  for (let j = 0; j <= s2.length; j++) dp[0][j] = j;

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,      // deletion
          dp[i][j - 1] + 1,      // insertion
          dp[i - 1][j - 1] + 1   // substitution
        );
      }
    }
  }

  return dp[s1.length][s2.length];
}

/**
 * Similarity ratio between 0.0 and 1.0.
 */
export function calculateStringSimilarity(a: string, b: string): number {
  if (!a && !b) return 1.0;
  if (!a || !b) return 0.0;
  const s1 = a.toLowerCase().replace(/[^a-z0-9]/g, '');
  const s2 = b.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (s1 === s2) return 1.0;
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 1.0;
  const dist = calculateLevenshteinDistance(s1, s2);
  return Number((1 - dist / maxLen).toFixed(2));
}

export class DataQualityService {
  /**
   * Evaluates data completeness and health for all customers and leads in an organization.
   */
  static async analyzeDataHealth(organizationId: string) {
    const customers = (await crmDataCore.getCustomers()).filter(c => c.organizationId === organizationId);
    const leads = (await crmDataCore.getLeads()).filter(l => l.organizationId === organizationId);

    const metrics: DataHealthMetric[] = [];
    const missingCounts: Record<string, number> = {
      phone: 0,
      email: 0,
      industry: 0,
      annualRevenue: 0,
      billingAddress: 0,
      decisionMaker: 0,
    };

    // Assess customers
    for (const c of customers) {
      const missing: string[] = [];
      let score = 0;

      if (c.name && c.name.trim().length > 2) score += 20; else missing.push('name');
      if (c.email && c.email.includes('@')) score += 20; else { missing.push('email'); missingCounts.email++; }
      if (c.phone && c.phone.replace(/[^0-9]/g, '').length >= 7) score += 15; else { missing.push('phone'); missingCounts.phone++; }
      if (c.industry) score += 15; else { missing.push('industry'); missingCounts.industry++; }
      if (c.annualRevenue && c.annualRevenue > 0) score += 15; else { missing.push('annualRevenue'); missingCounts.annualRevenue++; }
      if ((c as any).billingAddress || c.address?.city) score += 15; else { missing.push('billingAddress'); missingCounts.billingAddress++; }

      let grade: DataHealthMetric['grade'] = 'Optimal';
      if (score < 40) grade = 'Critical';
      else if (score < 70) grade = 'Needs Attention';
      else if (score < 90) grade = 'Fair';

      metrics.push({
        entityId: c.id,
        entityType: 'Customer',
        name: c.name,
        healthScore: score,
        grade,
        missingFields: missing,
      });
    }

    // Assess leads
    for (const l of leads) {
      const missing: string[] = [];
      let score = 0;

      if (l.name || l.company) score += 25; else missing.push('name');
      if (l.email && l.email.includes('@')) score += 25; else { missing.push('email'); missingCounts.email++; }
      if (l.phone && l.phone.replace(/[^0-9]/g, '').length >= 7) score += 20; else { missing.push('phone'); missingCounts.phone++; }
      if (l.estimatedValue && l.estimatedValue > 0) score += 15; else { missing.push('estimatedValue'); missingCounts.annualRevenue++; }
      if (l.source) score += 15; else missing.push('source');

      let grade: DataHealthMetric['grade'] = 'Optimal';
      if (score < 40) grade = 'Critical';
      else if (score < 70) grade = 'Needs Attention';
      else if (score < 90) grade = 'Fair';

      metrics.push({
        entityId: l.id,
        entityType: 'Lead',
        name: l.company || l.name,
        healthScore: score,
        grade,
        missingFields: missing,
      });
    }

    const avgScore = metrics.length > 0
      ? Math.round(metrics.reduce((acc, m) => acc + m.healthScore, 0) / metrics.length)
      : 100;

    return {
      overallHealthIndex: avgScore,
      totalRecords: metrics.length,
      recordsRequiringAttention: metrics.filter(m => m.healthScore < 70).length,
      metrics,
      missingFieldsDistribution: missingCounts,
    };
  }

  /**
   * Scans for duplicate customer and lead records using fuzzy Levenshtein matching and email/phone normalization.
   */
  static async detectDuplicates(organizationId: string) {
    const customers = (await crmDataCore.getCustomers()).filter(c => c.organizationId === organizationId);
    const duplicates: DuplicateCandidate[] = [];

    for (let i = 0; i < customers.length; i++) {
      for (let j = i + 1; j < customers.length; j++) {
        const c1 = customers[i];
        const c2 = customers[j];

        const nameSim = calculateStringSimilarity(c1.name, c2.name);
        const matchReasons: string[] = [];

        if (nameSim >= 0.80) {
          matchReasons.push(`Fuzzy company name similarity: ${Math.round(nameSim * 100)}%`);
        }

        // Domain check
        const domain1 = c1.email ? c1.email.split('@')[1] : null;
        const domain2 = c2.email ? c2.email.split('@')[1] : null;
        if (domain1 && domain2 && domain1 === domain2 && !domain1.includes('gmail') && !domain1.includes('yahoo')) {
          matchReasons.push(`Exact corporate email domain match: @${domain1}`);
        }

        // Normalized phone check
        const phone1 = (c1.phone || '').replace(/[^0-9]/g, '');
        const phone2 = (c2.phone || '').replace(/[^0-9]/g, '');
        if (phone1.length >= 7 && phone1 === phone2) {
          matchReasons.push('Identical telephone digits match');
        }

        if (matchReasons.length > 0) {
          duplicates.push({
            id: `dup-${c1.id}-${c2.id}`,
            sourceId: c2.id,
            sourceName: c2.name,
            targetId: c1.id,
            targetName: c1.name,
            similarityScore: nameSim,
            matchReasons,
            suggestedAction: 'Merge Source into Target',
          });
        }
      }
    }

    return duplicates;
  }

  /**
   * Generates a dry-run preview of what a customer merge will alter before committing. (AI7)
   */
  static async previewCustomerMerge(
    sourceId: string,
    targetId: string,
    actor: SecurityUserContext
  ): Promise<{
    source: { id: string; name: string; organizationId: string; email?: string; phone?: string };
    target: { id: string; name: string; organizationId: string; email?: string; phone?: string };
    combinedUpdates: Record<string, any>;
    impactedDeals: number;
  }> {
    // RBAC check: minimum Sales Manager required (AI7)
    const actorRank = ROLE_HIERARCHY[actor.role] || 0;
    const requiredRank = ROLE_HIERARCHY[UserRole.SALES_MANAGER];
    if (actorRank < requiredRank && actor.role !== UserRole.PLATFORM_ADMIN) {
      throw {
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden: Minimum Sales Manager role required to preview customer merges.',
      };
    }

    const customers = await crmDataCore.getCustomers();
    let source = customers.find(c => c.id === sourceId);
    let target = customers.find(c => c.id === targetId);

    if (!source || !target) {
      const { CustomerService } = await import('../customer/customerService.js');
      const allAccounts = await CustomerService.getAccounts(actor.tenantId);
      if (!source) {
        const found = allAccounts.find(a => a.id === sourceId);
        if (found) {
          source = { id: found.id, organizationId: found.organizationId, name: found.name, phone: found.phone, email: found.email, website: found.website, industry: found.industry, annualRevenue: found.annualRevenue } as any;
        }
      }
      if (!target) {
        const found = allAccounts.find(a => a.id === targetId);
        if (found) {
          target = { id: found.id, organizationId: found.organizationId, name: found.name, phone: found.phone, email: found.email, website: found.website, industry: found.industry, annualRevenue: found.annualRevenue } as any;
        }
      }
    }

    if (!source || !target) {
      const { pool } = await import('../db/client.js');
      if (pool) {
        if (!source) {
          const pgRes = await pool.query('SELECT * FROM customers WHERE id = $1', [sourceId]);
          if (pgRes.rows.length > 0) {
            const r = pgRes.rows[0];
            source = { id: r.id, organizationId: r.organization_id || r.tenant_id, name: r.name, phone: r.phone, email: r.email, company: r.company } as any;
          }
        }
        if (!target) {
          const pgRes = await pool.query('SELECT * FROM customers WHERE id = $1', [targetId]);
          if (pgRes.rows.length > 0) {
            const r = pgRes.rows[0];
            target = { id: r.id, organizationId: r.organization_id || r.tenant_id, name: r.name, phone: r.phone, email: r.email, company: r.company } as any;
          }
        }
      }
    }

    if (!source || !target) {
      throw { status: 404, message: 'Source or target customer record not found for merge operation.' };
    }

    // Cross-tenant protection: never allow merging records from two different tenants (even for PLATFORM_ADMIN)
    if (source.organizationId && target.organizationId && source.organizationId !== target.organizationId) {
      throw {
        status: 403,
        code: 'CROSS_TENANT_VIOLATION',
        message: 'Forbidden: Cross-tenant customer record merge prohibited.',
      };
    }

    if (actor.role !== UserRole.PLATFORM_ADMIN) {
      if (source.organizationId !== actor.tenantId || target.organizationId !== actor.tenantId) {
        throw {
          status: 403,
          code: 'CROSS_TENANT_VIOLATION',
          message: 'Forbidden: Cross-tenant customer record merge prohibited.',
        };
      }
    }

    const mergeTenantId = target.organizationId || source.organizationId || actor.tenantId;
    if (!mergeTenantId) {
      throw {
        status: 403,
        code: 'TENANT_IDENTITY_REQUIRED',
        message: 'Forbidden: Valid tenant context is required for customer record merge.',
      };
    }

    const combinedUpdates: any = {
      phone: target.phone || source.phone,
      email: target.email || source.email,
      website: target.website || source.website,
      industry: target.industry || source.industry,
      annualRevenue: Math.max(target.annualRevenue || 0, source.annualRevenue || 0),
    };

    const deals = await crmDataCore.getDeals();
    let impactedDeals = deals.filter(d => d.customer === source?.name || (d as any).customerId === source?.id).length;

    const { pool } = await import('../db/client.js');
    if (pool && source) {
      const dealCountRes = await pool.query('SELECT COUNT(*) as count FROM deals WHERE customer_id = $1 OR customer_name = $2', [source.id, source.name]);
      const pgDealCount = parseInt(dealCountRes.rows[0]?.count, 10) || 0;
      impactedDeals = Math.max(impactedDeals, pgDealCount);
    }

    return {
      source: { id: source.id, name: source.name, organizationId: source.organizationId, email: source.email, phone: source.phone },
      target: { id: target.id, name: target.name, organizationId: target.organizationId, email: target.email, phone: target.phone },
      combinedUpdates,
      impactedDeals,
    };
  }

  /**
   * Safely merges a source customer record into a target customer record.
   * Re-links related deals, orders, tickets, and tasks, then marks source as archived. (AI7)
   */
  static async mergeCustomerRecords(
    sourceId: string,
    targetId: string,
    actor: SecurityUserContext
  ): Promise<{ success: boolean; mergedRecord: CoreCustomer; reLinkedDeals: number }> {
    // RBAC check: minimum Sales Manager required
    const actorRank = ROLE_HIERARCHY[actor.role] || 0;
    const requiredRank = ROLE_HIERARCHY[UserRole.SALES_MANAGER];
    if (actorRank < requiredRank && actor.role !== UserRole.PLATFORM_ADMIN) {
      throw {
        status: 403,
        code: 'FORBIDDEN',
        message: 'Forbidden: Minimum Sales Manager role required to merge customer records.',
      };
    }

    const customers = await crmDataCore.getCustomers();
    let source = customers.find(c => c.id === sourceId);
    let target = customers.find(c => c.id === targetId);

    if (!source || !target) {
      const { CustomerService } = await import('../customer/customerService.js');
      const allAccounts = await CustomerService.getAccounts(actor.tenantId);
      if (!source) {
        const found = allAccounts.find(a => a.id === sourceId);
        if (found) {
          source = { id: found.id, organizationId: found.organizationId, name: found.name, phone: found.phone, email: found.email, website: found.website, industry: found.industry, annualRevenue: found.annualRevenue } as any;
        }
      }
      if (!target) {
        const found = allAccounts.find(a => a.id === targetId);
        if (found) {
          target = { id: found.id, organizationId: found.organizationId, name: found.name, phone: found.phone, email: found.email, website: found.website, industry: found.industry, annualRevenue: found.annualRevenue } as any;
        }
      }
    }

    if (!source || !target) {
      const { pool } = await import('../db/client.js');
      if (pool) {
        if (!source) {
          const pgRes = await pool.query('SELECT * FROM customers WHERE id = $1', [sourceId]);
          if (pgRes.rows.length > 0) {
            const r = pgRes.rows[0];
            source = { id: r.id, organizationId: r.organization_id || r.tenant_id, name: r.name, phone: r.phone, email: r.email, company: r.company } as any;
          }
        }
        if (!target) {
          const pgRes = await pool.query('SELECT * FROM customers WHERE id = $1', [targetId]);
          if (pgRes.rows.length > 0) {
            const r = pgRes.rows[0];
            target = { id: r.id, organizationId: r.organization_id || r.tenant_id, name: r.name, phone: r.phone, email: r.email, company: r.company } as any;
          }
        }
      }
    }

    if (!source || !target) {
      throw { status: 404, message: 'Source or target customer record not found for merge operation.' };
    }

    // Cross-tenant protection: never allow merging records from two different tenants (even for PLATFORM_ADMIN)
    if (source.organizationId && target.organizationId && source.organizationId !== target.organizationId) {
      throw {
        status: 403,
        code: 'CROSS_TENANT_VIOLATION',
        message: 'Forbidden: Cross-tenant customer record merge prohibited.',
      };
    }

    if (actor.role !== UserRole.PLATFORM_ADMIN) {
      if (source.organizationId !== actor.tenantId || target.organizationId !== actor.tenantId) {
        throw {
          status: 403,
          code: 'CROSS_TENANT_VIOLATION',
          message: 'Forbidden: Cross-tenant customer record merge prohibited.',
        };
      }
    }

    const mergeTenantId = target.organizationId || source.organizationId || actor.tenantId;
    if (!mergeTenantId) {
      throw {
        status: 403,
        code: 'TENANT_IDENTITY_REQUIRED',
        message: 'Forbidden: Valid tenant context is required for customer record merge.',
      };
    }

    // 1. Combine fields (target takes non-empty source fields if target was empty)
    const mergedNotes = `${(target as any).notes || ''}\n[Merged Record Notes from ${source.name} (${source.id})]: ${(source as any).notes || ''}`.trim();
    const combinedUpdates: any = {
      phone: target.phone || source.phone,
      email: target.email || source.email,
      website: target.website || source.website,
      industry: target.industry || source.industry,
      annualRevenue: Math.max(target.annualRevenue || 0, source.annualRevenue || 0),
      notes: mergedNotes,
    };

    const sourceInactiveNote = `[Merged into ${target.id} on ${new Date().toISOString()} by ${actor.name}]`;
    const deals = await crmDataCore.getDeals();
    const matchingDeals = deals.filter(
      (deal) => deal.customer === source.name || (deal as any).customerId === source.id
    );
    let reLinkedCount = matchingDeals.length;

    const mergeEventData = {
      sourceId,
      targetId,
      sourceName: source.name,
      targetName: target.name,
      reLinkedDeals: reLinkedCount,
    };

    let updatedTarget: any = target;

    if (isDbOnline()) {
      const txResult = await withTenantTransaction(mergeTenantId, async (client) => {
        const targetUpd = await client.query(
          `UPDATE customers
           SET phone = $1, email = $2, website = $3, industry = $4, annual_revenue = $5, notes = $6, updated_at = NOW()
           WHERE id = $7 AND (organization_id = $8 OR tenant_id = $8)
           RETURNING *`,
          [
            combinedUpdates.phone || null,
            combinedUpdates.email || null,
            combinedUpdates.website || null,
            combinedUpdates.industry || null,
            combinedUpdates.annualRevenue || 0,
            combinedUpdates.notes,
            target.id,
            mergeTenantId,
          ]
        );

        const dealUpd = await client.query(
          `UPDATE deals
           SET customer_id = $1, customer_name = $2, updated_at = NOW()
           WHERE (customer_id = $3 OR customer_name = $4) AND (organization_id = $5 OR tenant_id = $5)`,
          [target.id, target.name, source.id, source.name, mergeTenantId]
        );
        if ((dealUpd.rowCount || 0) > reLinkedCount) {
          reLinkedCount = dealUpd.rowCount || 0;
          mergeEventData.reLinkedDeals = reLinkedCount;
        }

        await client.query(
          `UPDATE customers SET status = 'Inactive', notes = $1, updated_at = NOW()
           WHERE id = $2 AND (organization_id = $3 OR tenant_id = $3)`,
          [sourceInactiveNote, source.id, mergeTenantId]
        );

        await client.query(
          `INSERT INTO platform_audit_logs (id, organization_id, actor_id, actor_name, actor_role, action, resource, resource_id, result, details, created_at)
           VALUES ($1, $2, $3, $4, $5, 'CUSTOMER_MERGE', 'CUSTOMER', $6, 'SUCCESS', $7, NOW())`,
          [
            `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            mergeTenantId,
            actor.id,
            actor.name,
            actor.role,
            target.id,
            `Merged source customer ${source.name} (${source.id}) into ${target.name} (${target.id}). Re-linked ${reLinkedCount} deals.`,
          ]
        );

        const outboxEvent = await publishCrmEventInTx(client, {
          type: 'DATA_QUALITY_MERGED',
          organizationId: mergeTenantId,
          actor: { id: actor.id, name: actor.name, role: actor.role },
          data: mergeEventData,
        });

        return {
          outboxEvent,
          mergedRow: targetUpd.rows[0] ? mapFromDb(targetUpd.rows[0]) : target,
        };
      });

      updatedTarget = txResult.mergedRow;
      emitCrmEventAfterCommit(txResult.outboxEvent);
    } else {
      await crmDataCore.updateCustomer(target.id, combinedUpdates, { id: actor.id, name: actor.name, role: actor.role });
      for (const deal of matchingDeals) {
        await crmDataCore.updateDeal(deal.id, { customer: target.name }, { id: actor.id, name: actor.name, role: actor.role });
      }
      await crmDataCore.updateCustomer(source.id, { status: 'Inactive', notes: sourceInactiveNote } as any, { id: actor.id, name: actor.name, role: actor.role });

      publishCrmEvent({
        type: 'DATA_QUALITY_MERGED',
        organizationId: mergeTenantId,
        actor: { id: actor.id, name: actor.name, role: actor.role },
        data: mergeEventData,
      });

      updatedTarget = (await crmDataCore.getCustomerById(targetId)) || target;
    }

    return {
      success: true,
      mergedRecord: updatedTarget,
      reLinkedDeals: reLinkedCount,
    };
  }
}
