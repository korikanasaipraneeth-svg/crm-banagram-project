/**
 * ARSP CRM — ENTERPRISE CENTRALIZED APPROVAL CENTER
 * Multi-Type Approvals, SLA Escalation Engine & Idempotent State Mutation
 */

import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';
import { crmDataCore } from '../core/crmDataCore.js';
import { publishCrmEvent } from '../core/crmEventBus.js';

export type ApprovalType =
  | 'Special Discount'
  | 'Deal Stage Override'
  | 'High-Tier Credit'
  | 'Data Quality Merge'
  | 'AI Agent Action'
  | 'Quote Exception';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Escalated' | 'Cancelled';

export interface ApprovalItem {
  id: string;
  organizationId: string;
  type: ApprovalType;
  title: string;
  details: string;
  requesterId: string;
  requesterName: string;
  requesterRole: string;
  assignedApproverRole: string;
  assignedApproverId?: string;
  dealOrEntityId?: string;
  amountOrValue?: number;
  discountPct?: number;
  slaHours: number;
  submittedAt: string;
  deadlineAt: string;
  status: ApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewerNotes?: string;
  executionPayload?: Record<string, any>;
  executedAt?: string;
}

const memoryApprovals: ApprovalItem[] = [
  {
    id: 'appr-01',
    organizationId: 'tenant-acme',
    type: 'Special Discount',
    title: '15% Volume Discount Request for FinTech Global Deal',
    details: 'Customer FinTech Global requires a 15% discount for a multi-year enterprise commitment ($320k ARR).',
    requesterId: 'u-liam',
    requesterName: 'Liam Cooper',
    requesterRole: UserRole.SALES_EXECUTIVE,
    assignedApproverRole: UserRole.SALES_MANAGER,
    assignedApproverId: 'user-sales-mgr',
    dealOrEntityId: 'deal-1',
    amountOrValue: 320000,
    discountPct: 15,
    slaHours: 24,
    submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    deadlineAt: new Date(Date.now() + 3600000 * 22).toISOString(),
    status: 'Pending',
    executionPayload: { action: 'APPLY_DISCOUNT', dealId: 'deal-1', discountPct: 15 },
  },
  {
    id: 'appr-02',
    organizationId: 'tenant-acme',
    type: 'Deal Stage Override',
    title: 'Fast-Track Negotiation Phase for BioHealth Dynamics',
    details: 'Requesting immediate progression from Discovery directly to Negotiation due to existing MSA.',
    requesterId: 'u-sarah',
    requesterName: 'Sarah Jenkins',
    requesterRole: UserRole.TEAM_LEAD,
    assignedApproverRole: UserRole.SALES_MANAGER,
    assignedApproverId: 'user-sales-mgr',
    dealOrEntityId: 'deal-2',
    amountOrValue: 185000,
    slaHours: 12,
    submittedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    deadlineAt: new Date(Date.now() + 3600000 * 8).toISOString(),
    status: 'Pending',
  },
];

export class ApprovalCenter {
  /**
   * Submits a new approval request.
   */
  static async createApproval(
    data: {
      type: ApprovalType;
      title: string;
      details: string;
      dealOrEntityId?: string;
      amountOrValue?: number;
      discountPct?: number;
      slaHours?: number;
      executionPayload?: Record<string, any>;
    },
    requester: SecurityUserContext
  ): Promise<ApprovalItem> {
    // Determine target approver role
    let targetApproverRole: string = UserRole.SALES_MANAGER;
    if (data.type === 'Special Discount' && (data.discountPct || 0) > 20) {
      targetApproverRole = UserRole.ORG_ADMIN;
    } else if (data.type === 'Data Quality Merge' || data.type === 'High-Tier Credit') {
      targetApproverRole = UserRole.ORG_ADMIN;
    }

    const slaHours = data.slaHours || 24;
    const now = new Date();
    const deadline = new Date(now.getTime() + slaHours * 3600000);

    const item: ApprovalItem = {
      id: `appr-${Date.now().toString(36)}`,
      organizationId: requester.tenantId,
      type: data.type,
      title: data.title,
      details: data.details,
      requesterId: requester.id,
      requesterName: requester.name,
      requesterRole: requester.role,
      assignedApproverRole: targetApproverRole,
      dealOrEntityId: data.dealOrEntityId,
      amountOrValue: data.amountOrValue,
      discountPct: data.discountPct,
      slaHours,
      submittedAt: now.toISOString(),
      deadlineAt: deadline.toISOString(),
      status: 'Pending',
      executionPayload: data.executionPayload,
    };

    memoryApprovals.unshift(item);

    // Publish event
    publishCrmEvent({
      type: 'APPROVAL_REQUESTED',
      organizationId: requester.tenantId,
      data: item,
      actor: { id: requester.id, name: requester.name, role: requester.role },
    });

    return item;
  }

  /**
   * Retrieves approvals scoped to user tenant and role.
   */
  static async getApprovals(
    user: SecurityUserContext,
    filter?: { status?: ApprovalStatus; type?: ApprovalType }
  ): Promise<{ items: (ApprovalItem & { slaBreached: boolean })[]; stats: Record<string, number> }> {
    let list = memoryApprovals;

    // Tenant isolation
    if (user.role !== UserRole.PLATFORM_ADMIN) {
      list = list.filter(a => a.organizationId === user.tenantId);
    }

    // Role filtering: requesters see what they requested, approvers see what is assigned to their rank
    const userRank = ROLE_HIERARCHY[user.role] || 0;
    if (userRank < ROLE_HIERARCHY[UserRole.SALES_MANAGER]) {
      list = list.filter(a => a.requesterId === user.id);
    }

    if (filter?.status) {
      list = list.filter(a => a.status === filter.status);
    }
    if (filter?.type) {
      list = list.filter(a => a.type === filter.type);
    }

    const now = Date.now();
    const enriched = list.map(item => ({
      ...item,
      slaBreached: item.status === 'Pending' && now > new Date(item.deadlineAt).getTime(),
    }));

    return {
      items: enriched,
      stats: {
        total: list.length,
        pending: list.filter(a => a.status === 'Pending').length,
        approved: list.filter(a => a.status === 'Approved').length,
        rejected: list.filter(a => a.status === 'Rejected').length,
        escalated: list.filter(a => a.status === 'Escalated').length,
      },
    };
  }

  /**
   * Actions an approval (Approve, Reject, or Escalate).
   * Executes underlying state mutation idempotently upon approval.
   */
  static async actionApproval(
    id: string,
    action: 'approve' | 'reject' | 'escalate',
    actor: SecurityUserContext,
    notes?: string
  ): Promise<ApprovalItem> {
    const item = memoryApprovals.find(a => a.id === id);
    if (!item) {
      throw { status: 404, message: 'Approval item not found.' };
    }

    // Multi-tenant check: non-platform-admins can only action their own tenant's approvals
    if (actor.role !== UserRole.PLATFORM_ADMIN && item.organizationId !== actor.tenantId) {
      throw {
        status: 403,
        code: 'CROSS_TENANT_VIOLATION',
        message: 'Forbidden: Cannot action approval belonging to another organization.',
      };
    }

    // Check authorization: must be of sufficient rank to approve
    const actorRank = ROLE_HIERARCHY[actor.role] || 0;
    const requiredRank = ROLE_HIERARCHY[item.assignedApproverRole] || ROLE_HIERARCHY[UserRole.SALES_MANAGER];

    if (actorRank < requiredRank && actor.role !== UserRole.PLATFORM_ADMIN) {
      throw {
        status: 403,
        code: 'FORBIDDEN',
        message: `Forbidden: Approver must be at least ${item.assignedApproverRole} to action this item.`,
      };
    }

    const now = new Date().toISOString();
    item.reviewedBy = actor.name;
    item.reviewedAt = now;
    if (notes) item.reviewerNotes = notes;

    if (action === 'approve') {
      item.status = 'Approved';
      // Idempotent execution of underlying CRM state mutation
      if (item.executionPayload && !item.executedAt) {
        await this.executePayload(item.executionPayload, actor);
        item.executedAt = now;
      }
    } else if (action === 'reject') {
      item.status = 'Rejected';
    } else if (action === 'escalate') {
      item.status = 'Escalated';
      item.assignedApproverRole = UserRole.ORG_ADMIN;
    }

    // Broadcast event
    publishCrmEvent({
      type: 'APPROVAL_ACTIONED',
      organizationId: item.organizationId,
      data: item,
      actor: { id: actor.id, name: actor.name, role: actor.role },
    });

    return item;
  }

  /**
   * Internal execution engine for approved changes.
   */
  private static async executePayload(payload: any, actor: any) {
    if (payload.action === 'APPLY_DISCOUNT' && payload.dealId) {
      const deals = await crmDataCore.getDeals();
      const targetDeal = deals.find(d => d.id === payload.dealId);
      if (targetDeal) {
        const discountedValue = Math.round(targetDeal.value * (1 - (payload.discountPct || 0) / 100));
        await crmDataCore.updateDeal(payload.dealId, { value: discountedValue }, { id: actor.id, name: actor.name, role: actor.role });
      }
    } else if (payload.action === 'STAGE_OVERRIDE' && payload.dealId && payload.targetStage) {
      await crmDataCore.updateDeal(payload.dealId, { stage: payload.targetStage }, { id: actor.id, name: actor.name, role: actor.role });
    }
  }
}
