import crypto from 'crypto';
import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

function assertManagerOrLead(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Team Lead, Sales Manager, or Admin role required.' };
  }
}

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal sales teams.' };
  }
}

export class SalesTeamService {
  static async listAssignableUsers(user: SecurityUserContext) {
    requireDbOnline('teams.listAssignableUsers');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT id, name, email, role, department, region
         FROM users
         WHERE (tenant_id = $1 OR organization_id = $1) AND is_active = true
           AND role NOT IN ('Customer', 'Customer / Client', 'Customer Account')
         ORDER BY name ASC`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listTeams(user: SecurityUserContext) {
    requireDbOnline('teams.listTeams');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const teamsRes = await client.query(
        `SELECT * FROM sales_teams WHERE tenant_id = $1 ORDER BY created_at ASC`,
        [user.tenantId]
      );
      const membersRes = await client.query(
        `SELECT m.*,
          (SELECT COUNT(*)::int FROM leads l
           WHERE l.tenant_id = m.tenant_id AND l.owner_id = m.user_id
             AND COALESCE(l.status, 'New') NOT IN ('Converted', 'Lost', 'Disqualified')) AS active_lead_count,
          (SELECT COUNT(*)::int FROM leads l
           WHERE l.tenant_id = m.tenant_id AND l.owner_id = m.user_id
             AND l.status = 'Converted') AS converted_lead_count
         FROM sales_team_members m
         WHERE m.tenant_id = $1
         ORDER BY m.created_at ASC`,
        [user.tenantId]
      );

      const perfRes = await client.query(
        `SELECT lta.team_id,
                COUNT(*)::int AS total_leads,
                COUNT(*) FILTER (WHERE l.status = 'Converted')::int AS converted_leads,
                COUNT(*) FILTER (WHERE COALESCE(l.status, 'New') NOT IN ('Converted', 'Lost', 'Disqualified'))::int AS active_leads
         FROM lead_team_assignments lta
         JOIN leads l ON l.id = lta.lead_id AND l.tenant_id = lta.tenant_id
         WHERE lta.tenant_id = $1 AND lta.team_id IS NOT NULL
         GROUP BY lta.team_id`,
        [user.tenantId]
      );
      const perfMap = new Map(perfRes.rows.map((p) => [p.team_id, p]));

      return teamsRes.rows.map((t) => {
        const members = membersRes.rows
          .filter((m) => m.team_id === t.id)
          .map((m) => ({
            id: m.id,
            userId: m.user_id,
            userName: m.user_name,
            userEmail: m.user_email,
            teamRole: m.team_role,
            maxActiveLeads: m.max_active_leads,
            isAvailable: m.is_available,
            activeLeadCount: m.active_lead_count,
            convertedLeadCount: m.converted_lead_count,
            lastAssignedAt: m.last_assigned_at,
          }));
        const perf = perfMap.get(t.id) || { total_leads: 0, converted_leads: 0, active_leads: 0 };
        const total = Number(perf.total_leads || 0);
        const converted = Number(perf.converted_leads || 0);
        return {
          id: t.id,
          name: t.name,
          description: t.description || '',
          teamLeadId: t.team_lead_id,
          pipelineStageIds: t.pipeline_stage_ids || [],
          assignmentMode: t.assignment_mode,
          roundRobinCursor: t.round_robin_cursor,
          isActive: t.is_active,
          members,
          performance: {
            totalLeads: total,
            activeLeads: Number(perf.active_leads || 0),
            convertedLeads: converted,
            conversionRatePct: total > 0 ? Math.round((converted / total) * 100) : 0,
          },
          createdAt: t.created_at,
        };
      });
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createTeam(
    user: SecurityUserContext,
    input: {
      name: string;
      description?: string;
      teamLeadId?: string;
      pipelineStageIds?: string[];
      assignmentMode?: 'manual' | 'round_robin' | 'workload';
    }
  ) {
    requireDbOnline('teams.createTeam');
    assertManagerOrLead(user);
    if (!input.name?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Team name is required.' };
    }
    const id = `team-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO sales_teams (id, tenant_id, name, description, team_lead_id, pipeline_stage_ids, assignment_mode)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          input.description || '',
          input.teamLeadId || user.id,
          JSON.stringify(input.pipelineStageIds || []),
          input.assignmentMode || 'round_robin',
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async addMember(
    user: SecurityUserContext,
    teamId: string,
    input: {
      userId: string;
      userName: string;
      userEmail?: string;
      teamRole?: 'lead' | 'senior_rep' | 'member';
      maxActiveLeads?: number;
      isAvailable?: boolean;
    }
  ) {
    requireDbOnline('teams.addMember');
    assertManagerOrLead(user);
    if (!input.userId || !input.userName) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'userId and userName are required.' };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const tRes = await client.query(`SELECT id FROM sales_teams WHERE id = $1 AND tenant_id = $2`, [teamId, user.tenantId]);
      if (tRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Sales team not found.' };
      }
      const res = await client.query(
        `INSERT INTO sales_team_members (tenant_id, team_id, user_id, user_name, user_email, team_role, max_active_leads, is_available)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (team_id, user_id) DO UPDATE SET
           user_name = EXCLUDED.user_name,
           team_role = EXCLUDED.team_role,
           max_active_leads = EXCLUDED.max_active_leads,
           is_available = EXCLUDED.is_available
         RETURNING *`,
        [
          user.tenantId,
          teamId,
          input.userId,
          input.userName,
          input.userEmail || null,
          input.teamRole || 'member',
          Number(input.maxActiveLeads || 25),
          input.isAvailable ?? true,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async updateMember(
    user: SecurityUserContext,
    teamId: string,
    userId: string,
    input: { isAvailable?: boolean; maxActiveLeads?: number; teamRole?: 'lead' | 'senior_rep' | 'member' }
  ) {
    requireDbOnline('teams.updateMember');
    assertManagerOrLead(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const cur = await client.query(
        `SELECT * FROM sales_team_members WHERE team_id = $1 AND user_id = $2 AND tenant_id = $3`,
        [teamId, userId, user.tenantId]
      );
      if (cur.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Team member not found.' };
      }
      const m = cur.rows[0];
      const upd = await client.query(
        `UPDATE sales_team_members
         SET is_available = $1, max_active_leads = $2, team_role = $3
         WHERE id = $4 AND tenant_id = $5 RETURNING *`,
        [
          input.isAvailable ?? m.is_available,
          input.maxActiveLeads ?? m.max_active_leads,
          input.teamRole ?? m.team_role,
          m.id,
          user.tenantId,
        ]
      );
      return upd.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listRules(user: SecurityUserContext) {
    requireDbOnline('teams.listRules');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT r.*, t.name AS team_name
         FROM lead_assignment_rules r
         JOIN sales_teams t ON t.id = r.team_id
         WHERE r.tenant_id = $1
         ORDER BY r.priority ASC, r.created_at ASC`,
        [user.tenantId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        name: r.name,
        priority: r.priority,
        teamId: r.team_id,
        teamName: r.team_name,
        matchSource: r.match_source,
        matchCompanyContains: r.match_company_contains,
        matchMinScore: r.match_min_score,
        assignmentMode: r.assignment_mode,
        isActive: r.is_active,
        createdAt: r.created_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createRule(
    user: SecurityUserContext,
    input: {
      name: string;
      priority?: number;
      teamId: string;
      matchSource?: string;
      matchCompanyContains?: string;
      matchMinScore?: number;
      assignmentMode?: 'round_robin' | 'workload';
    }
  ) {
    requireDbOnline('teams.createRule');
    assertManagerOrLead(user);
    if (!input.name?.trim() || !input.teamId) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Rule name and teamId are required.' };
    }
    const id = `rule-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO lead_assignment_rules (
          id, tenant_id, name, priority, team_id, match_source, match_company_contains, match_min_score, assignment_mode
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          Number(input.priority ?? 100),
          input.teamId,
          input.matchSource || null,
          input.matchCompanyContains || null,
          input.matchMinScore ?? null,
          input.assignmentMode || 'round_robin',
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteRule(user: SecurityUserContext, ruleId: string) {
    requireDbOnline('teams.deleteRule');
    assertManagerOrLead(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `DELETE FROM lead_assignment_rules WHERE id = $1 AND tenant_id = $2 RETURNING id`,
        [ruleId, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Assignment rule not found.' };
      return { deleted: true, id: ruleId };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listUnassignedLeads(user: SecurityUserContext) {
    requireDbOnline('teams.listUnassignedLeads');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT l.id, l.name, l.email, l.company, l.source, l.status, l.score, lta.team_id, l.created_at
         FROM leads l
         LEFT JOIN lead_team_assignments lta ON lta.lead_id = l.id AND lta.tenant_id = l.tenant_id
         WHERE l.tenant_id = $1
           AND (l.owner_id IS NULL OR l.owner_id = '')
           AND (l.assigned_to IS NULL OR l.assigned_to = '')
           AND COALESCE(l.status, 'New') NOT IN ('Converted', 'Lost', 'Disqualified')
         ORDER BY l.score DESC, l.created_at DESC
         LIMIT 100`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async assignLead(
    user: SecurityUserContext,
    leadId: string,
    input: {
      mode?: 'manual' | 'round_robin' | 'workload' | 'rule_auto';
      teamId?: string;
      targetUserId?: string;
      reason?: string;
      onlyIfUnassigned?: boolean;
    }
  ) {
    requireDbOnline('teams.assignLead');
    assertInternalUser(user);

    const mode = input.mode || (input.targetUserId ? 'manual' : 'rule_auto');
    const isManager = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.TEAM_LEAD];

    // Non-managers can only self-claim unassigned leads
    if (!isManager) {
      if (mode !== 'manual' || input.targetUserId !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Only Team Leads or Managers can assign leads to other reps or run team routing.' };
      }
    }

    const result = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      // Lock lead row to prevent concurrent mis-assignment
      const leadRes = await client.query(
        `SELECT l.id, l.name, l.company, l.source, l.score, l.status, l.owner_id, l.assigned_to, lta.team_id
         FROM leads l
         LEFT JOIN lead_team_assignments lta ON lta.lead_id = l.id AND lta.tenant_id = l.tenant_id
         WHERE l.id = $1 AND l.tenant_id = $2
         FOR UPDATE OF l`,
        [leadId, user.tenantId]
      );
      if (leadRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Lead not found.' };
      }
      const lead = leadRes.rows[0];

      if (input.onlyIfUnassigned && (lead.owner_id || lead.assigned_to)) {
        throw { status: 409, code: 'ALREADY_ASSIGNED', message: `Lead is already assigned to ${lead.assigned_to || lead.owner_id}.` };
      }
      if (!isManager && (lead.owner_id || lead.assigned_to)) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Cannot reassign an already-owned lead without Team Lead or Manager approval.' };
      }

      let resolvedTeamId: string | null = input.teamId || lead.team_id || null;
      let resolvedRuleId: string | null = null;
      let effectiveMode: 'manual' | 'round_robin' | 'workload' | 'rule_auto' = mode;
      let chosenUserId = '';
      let chosenUserName = '';

      if (mode === 'rule_auto') {
        const rulesRes = await client.query(
          `SELECT * FROM lead_assignment_rules WHERE tenant_id = $1 AND is_active = true ORDER BY priority ASC, created_at ASC`,
          [user.tenantId]
        );
        const matchedRule = rulesRes.rows.find((r) => {
          if (r.match_source && String(lead.source || '').toLowerCase() !== String(r.match_source).toLowerCase()) return false;
          if (r.match_company_contains && !String(lead.company || '').toLowerCase().includes(String(r.match_company_contains).toLowerCase())) return false;
          if (r.match_min_score !== null && Number(lead.score || 0) < Number(r.match_min_score)) return false;
          return true;
        });
        if (!matchedRule && !resolvedTeamId) {
          throw { status: 404, code: 'NO_MATCHING_RULE', message: 'No active assignment rule matched this lead and no teamId was provided.' };
        }
        if (matchedRule) {
          resolvedRuleId = matchedRule.id;
          resolvedTeamId = matchedRule.team_id;
          effectiveMode = matchedRule.assignment_mode;
        } else {
          effectiveMode = 'round_robin';
        }
      }

      if (effectiveMode === 'manual') {
        if (!input.targetUserId) {
          throw { status: 400, code: 'VALIDATION_ERROR', message: 'targetUserId is required for manual assignment.' };
        }
        const uRes = await client.query(
          `SELECT id, name FROM users WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2) AND is_active = true LIMIT 1`,
          [input.targetUserId, user.tenantId]
        );
        if (uRes.rows.length === 0) {
          throw { status: 404, code: 'USER_NOT_FOUND', message: 'Target user not found in this tenant.' };
        }
        chosenUserId = uRes.rows[0].id;
        chosenUserName = uRes.rows[0].name;
      } else {
        if (!resolvedTeamId) {
          throw { status: 400, code: 'VALIDATION_ERROR', message: 'teamId is required for round-robin or workload assignment.' };
        }
        // Lock team row for atomic round-robin cursor update
        const teamRes = await client.query(
          `SELECT * FROM sales_teams WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
          [resolvedTeamId, user.tenantId]
        );
        if (teamRes.rows.length === 0) {
          throw { status: 404, code: 'TEAM_NOT_FOUND', message: 'Sales team not found.' };
        }
        const team = teamRes.rows[0];

        const memRes = await client.query(
          `SELECT m.*,
            (SELECT COUNT(*)::int FROM leads l
             WHERE l.tenant_id = m.tenant_id AND l.owner_id = m.user_id
               AND COALESCE(l.status, 'New') NOT IN ('Converted', 'Lost', 'Disqualified')) AS active_count
           FROM sales_team_members m
           WHERE m.team_id = $1 AND m.tenant_id = $2 AND m.is_available = true
           ORDER BY m.created_at ASC, m.user_id ASC`,
          [resolvedTeamId, user.tenantId]
        );

        const eligible = memRes.rows.filter((m) => Number(m.active_count) < Number(m.max_active_leads));
        if (eligible.length === 0) {
          throw { status: 409, code: 'NO_AVAILABLE_REPS', message: 'No available team members below max active lead capacity.' };
        }

        if (effectiveMode === 'workload') {
          eligible.sort((a, b) => {
            if (a.active_count !== b.active_count) return a.active_count - b.active_count;
            const ta = a.last_assigned_at ? new Date(a.last_assigned_at).getTime() : 0;
            const tb = b.last_assigned_at ? new Date(b.last_assigned_at).getTime() : 0;
            return ta - tb;
          });
          chosenUserId = eligible[0].user_id;
          chosenUserName = eligible[0].user_name;
        } else {
          // round_robin
          const idx = Number(team.round_robin_cursor || 0) % eligible.length;
          const picked = eligible[idx];
          chosenUserId = picked.user_id;
          chosenUserName = picked.user_name;
          await client.query(
            `UPDATE sales_teams SET round_robin_cursor = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`,
            [(idx + 1) % eligible.length, resolvedTeamId, user.tenantId]
          );
        }

        await client.query(
          `UPDATE sales_team_members SET last_assigned_at = CURRENT_TIMESTAMP WHERE team_id = $1 AND user_id = $2 AND tenant_id = $3`,
          [resolvedTeamId, chosenUserId, user.tenantId]
        );
      }

      await client.query(
        `UPDATE leads SET owner_id = $1, assigned_to = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND tenant_id = $4`,
        [chosenUserId, chosenUserName, leadId, user.tenantId]
      );
      if (resolvedTeamId) {
        await client.query(
          `INSERT INTO lead_team_assignments (lead_id, tenant_id, team_id, updated_at)
           VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
           ON CONFLICT (lead_id) DO UPDATE SET team_id = EXCLUDED.team_id, updated_at = CURRENT_TIMESTAMP`,
          [leadId, user.tenantId, resolvedTeamId]
        );
      }

      const histRes = await client.query(
        `INSERT INTO lead_assignment_history (
          tenant_id, lead_id, team_id, rule_id, previous_owner_id, new_owner_id, new_owner_name,
          assignment_method, assigned_by, reason
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [
          user.tenantId,
          leadId,
          resolvedTeamId,
          resolvedRuleId,
          lead.owner_id || null,
          chosenUserId,
          chosenUserName,
          mode === 'rule_auto' ? 'rule_auto' : effectiveMode,
          user.id,
          input.reason || `Assigned via ${mode}`,
        ]
      );

      const assignPayload = {
        leadId,
        leadName: lead.name,
        teamId: resolvedTeamId,
        ruleId: resolvedRuleId,
        previousOwnerId: lead.owner_id || null,
        newOwnerId: chosenUserId,
        newOwnerName: chosenUserName,
        assignmentMethod: histRes.rows[0].assignment_method,
        historyId: histRes.rows[0].id,
      };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'LEAD_ASSIGNED',
        organizationId: user.tenantId,
        actor: { id: user.id, name: user.name, role: user.role },
        entity: { type: 'lead', id: leadId, name: lead.name },
        data: assignPayload,
        message: `Lead ${lead.name} assigned to ${chosenUserName} (${histRes.rows[0].assignment_method})`,
      });
      return { assignPayload, outboxEvent };
    });

    emitCrmEventAfterCommit(result.outboxEvent);

    return result.assignPayload;
  }

  static async getLeadAssignmentHistory(user: SecurityUserContext, leadId: string) {
    requireDbOnline('teams.getLeadAssignmentHistory');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM lead_assignment_history WHERE lead_id = $1 AND tenant_id = $2 ORDER BY created_at DESC`,
        [leadId, user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
