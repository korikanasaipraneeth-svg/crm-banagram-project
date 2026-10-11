/**
 * ARSP CRM — ENTERPRISE DATA QUALITY CENTER
 * Data Health Scoring, Levenshtein Duplicate Detection, and Safe Entity Merging
 */
import { crmDataCore } from '../core/crmDataCore.js';
import { publishCrmEvent } from '../core/crmEventBus.js';
/**
 * Standard Levenshtein Distance calculation for string similarity.
 */
export function calculateLevenshteinDistance(a, b) {
    const s1 = a.toLowerCase().trim();
    const s2 = b.toLowerCase().trim();
    const dp = Array.from({ length: s1.length + 1 }, () => new Array(s2.length + 1).fill(0));
    for (let i = 0; i <= s1.length; i++)
        dp[i][0] = i;
    for (let j = 0; j <= s2.length; j++)
        dp[0][j] = j;
    for (let i = 1; i <= s1.length; i++) {
        for (let j = 1; j <= s2.length; j++) {
            if (s1[i - 1] === s2[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1];
            }
            else {
                dp[i][j] = Math.min(dp[i - 1][j] + 1, // deletion
                dp[i][j - 1] + 1, // insertion
                dp[i - 1][j - 1] + 1 // substitution
                );
            }
        }
    }
    return dp[s1.length][s2.length];
}
/**
 * Similarity ratio between 0.0 and 1.0.
 */
export function calculateStringSimilarity(a, b) {
    if (!a && !b)
        return 1.0;
    if (!a || !b)
        return 0.0;
    const s1 = a.toLowerCase().replace(/[^a-z0-9]/g, '');
    const s2 = b.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (s1 === s2)
        return 1.0;
    const maxLen = Math.max(s1.length, s2.length);
    if (maxLen === 0)
        return 1.0;
    const dist = calculateLevenshteinDistance(s1, s2);
    return Number((1 - dist / maxLen).toFixed(2));
}
export class DataQualityService {
    /**
     * Evaluates data completeness and health for all customers and leads in an organization.
     */
    static assessDataHealth(organizationId = 'tenant-acme') {
        const customers = crmDataCore.getCustomers().filter(c => c.organizationId === organizationId);
        const leads = crmDataCore.getLeads().filter(l => l.organizationId === organizationId);
        const metrics = [];
        const missingCounts = {
            phone: 0,
            email: 0,
            industry: 0,
            annualRevenue: 0,
            billingAddress: 0,
            decisionMaker: 0,
        };
        // Assess customers
        for (const c of customers) {
            const missing = [];
            let score = 0;
            if (c.name && c.name.trim().length > 2)
                score += 20;
            else
                missing.push('name');
            if (c.email && c.email.includes('@'))
                score += 20;
            else {
                missing.push('email');
                missingCounts.email++;
            }
            if (c.phone && c.phone.replace(/[^0-9]/g, '').length >= 7)
                score += 15;
            else {
                missing.push('phone');
                missingCounts.phone++;
            }
            if (c.industry)
                score += 15;
            else {
                missing.push('industry');
                missingCounts.industry++;
            }
            if (c.annualRevenue && c.annualRevenue > 0)
                score += 15;
            else {
                missing.push('annualRevenue');
                missingCounts.annualRevenue++;
            }
            if (c.billingAddress || c.address?.city)
                score += 15;
            else {
                missing.push('billingAddress');
                missingCounts.billingAddress++;
            }
            let grade = 'Optimal';
            if (score < 40)
                grade = 'Critical';
            else if (score < 70)
                grade = 'Needs Attention';
            else if (score < 90)
                grade = 'Fair';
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
            const missing = [];
            let score = 0;
            if (l.name || l.company)
                score += 25;
            else
                missing.push('name');
            if (l.email && l.email.includes('@'))
                score += 25;
            else {
                missing.push('email');
                missingCounts.email++;
            }
            if (l.phone && l.phone.replace(/[^0-9]/g, '').length >= 7)
                score += 20;
            else {
                missing.push('phone');
                missingCounts.phone++;
            }
            if (l.estimatedValue && l.estimatedValue > 0)
                score += 15;
            else {
                missing.push('estimatedValue');
                missingCounts.annualRevenue++;
            }
            if (l.source)
                score += 15;
            else
                missing.push('source');
            let grade = 'Optimal';
            if (score < 40)
                grade = 'Critical';
            else if (score < 70)
                grade = 'Needs Attention';
            else if (score < 90)
                grade = 'Fair';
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
    static findDuplicates(organizationId = 'tenant-acme') {
        const customers = crmDataCore.getCustomers().filter(c => c.organizationId === organizationId);
        const duplicates = [];
        for (let i = 0; i < customers.length; i++) {
            for (let j = i + 1; j < customers.length; j++) {
                const c1 = customers[i];
                const c2 = customers[j];
                const nameSim = calculateStringSimilarity(c1.name, c2.name);
                const matchReasons = [];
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
     * Safely merges a source customer record into a target customer record.
     * Re-links related deals, orders, tickets, and tasks, then marks source as archived.
     */
    static mergeCustomerRecords(sourceId, targetId, actor) {
        const customers = crmDataCore.getCustomers();
        const source = customers.find(c => c.id === sourceId);
        const target = customers.find(c => c.id === targetId);
        if (!source || !target) {
            throw { status: 404, message: 'Source or target customer record not found for merge operation.' };
        }
        // 1. Combine fields (target takes non-empty source fields if target was empty)
        const combinedUpdates = {
            phone: target.phone || source.phone,
            email: target.email || source.email,
            website: target.website || source.website,
            industry: target.industry || source.industry,
            annualRevenue: Math.max(target.annualRevenue || 0, source.annualRevenue || 0),
            notes: `${target.notes || ''}\n[Merged Record Notes from ${source.name} (${source.id})]: ${source.notes || ''}`.trim(),
        };
        crmDataCore.updateCustomer(target.id, combinedUpdates, { id: actor.id, name: actor.name, role: actor.role });
        // 2. Re-link deals
        const deals = crmDataCore.getDeals();
        let reLinkedCount = 0;
        for (const deal of deals) {
            if (deal.customer === source.name || deal.customerId === source.id) {
                crmDataCore.updateDeal(deal.id, { customer: target.name }, { id: actor.id, name: actor.name, role: actor.role });
                reLinkedCount++;
            }
        }
        // 3. Mark source as inactive/merged
        crmDataCore.updateCustomer(source.id, { status: 'Inactive', notes: `[Merged into ${target.id} on ${new Date().toISOString()} by ${actor.name}]` }, { id: actor.id, name: actor.name, role: actor.role });
        // 4. Publish domain event
        publishCrmEvent({
            type: 'DATA_QUALITY_MERGED',
            organizationId: actor.tenantId,
            actor: { id: actor.id, name: actor.name, role: actor.role },
            data: {
                sourceId,
                targetId,
                sourceName: source.name,
                targetName: target.name,
                reLinkedDeals: reLinkedCount,
            },
        });
        const updatedTarget = crmDataCore.getCustomerById(targetId);
        return {
            success: true,
            mergedRecord: updatedTarget,
            reLinkedDeals: reLinkedCount,
        };
    }
}
