import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole } from '../security/authorizationPolicy.js';

export class LeadLifecycleService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (user.role === UserRole.CUSTOMER || user.role === 'Customer / Client' || user.role === 'Customer Account') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access lead lifecycle operations.' };
    }
  }

  /**
   * Finds potential duplicate leads within the same tenant by normalized email, phone, or company.
   */
  static async findDuplicates(
    user: SecurityUserContext,
    input: { email?: string; phone?: string; company?: string; excludeLeadId?: string }
  ) {
    requireDbOnline('leads.findDuplicates');
    this.assertInternalUser(user);

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const conditions: string[] = [];
      const params: any[] = [user.tenantId];
      let idx = 2;

      if (input.email) {
        conditions.push(`lower(email) = lower($${idx++})`);
        params.push(input.email.trim());
      }
      if (input.phone) {
        conditions.push(`phone = $${idx++}`);
        params.push(input.phone.trim());
      }
      if (input.company) {
        conditions.push(`lower(company) = lower($${idx++})`);
        params.push(input.company.trim());
      }

      if (conditions.length === 0) return [];

      let sql = `SELECT id, name, email, phone, company, status, score, owner_id, created_at
                 FROM leads
                 WHERE tenant_id = $1 AND (${conditions.join(' OR ')}) AND status != 'Disqualified'`;
      if (input.excludeLeadId) {
        sql += ` AND id != $${idx++}`;
        params.push(input.excludeLeadId);
      }
      sql += ` ORDER BY created_at ASC LIMIT 25`;

      const res = await client.query(sql, params);
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  /**
   * Safely merges duplicate leads into a primary lead inside a transaction,
   * preserving chatter messages, activities, attachments, and followers, with audit history.
   */
  static async mergeLeads(
    user: SecurityUserContext,
    primaryLeadId: string,
    duplicateLeadIds: string[]
  ) {
    requireDbOnline('leads.mergeLeads');
    this.assertInternalUser(user);
    if (!primaryLeadId || !Array.isArray(duplicateLeadIds) || duplicateLeadIds.length === 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'primaryLeadId and duplicateLeadIds are required.' };
    }
    const dupIds = duplicateLeadIds.filter((id) => id !== primaryLeadId);
    if (dupIds.length === 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'No valid duplicateLeadIds distinct from primaryLeadId.' };
    }

    const result = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      const primaryRes = await client.query(`SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [
        primaryLeadId,
        user.tenantId,
      ]);
      if (primaryRes.rows.length === 0) {
        throw { status: 404, message: 'Primary lead not found.' };
      }
      const primary = primaryRes.rows[0];

      const dupsRes = await client.query(
        `SELECT * FROM leads WHERE id = ANY($1::varchar[]) AND tenant_id = $2 FOR UPDATE`,
        [dupIds, user.tenantId]
      );
      if (dupsRes.rows.length === 0) {
        throw { status: 404, message: 'No matching duplicate leads found in tenant.' };
      }

      // Fill missing fields on primary from duplicates
      let email = primary.email;
      let phone = primary.phone;
      let company = primary.company;
      let notes = primary.notes || '';
      for (const d of dupsRes.rows) {
        if (!email && d.email) email = d.email;
        if (!phone && d.phone) phone = d.phone;
        if (!company && d.company) company = d.company;
        if (d.notes) notes = notes ? `${notes}\n[Merged from ${d.id}]: ${d.notes}` : `[Merged from ${d.id}]: ${d.notes}`;
      }

      await client.query(
        `UPDATE leads SET email = $1, phone = $2, company = $3, notes = $4, updated_at = NOW() WHERE id = $5`,
        [email, phone, company, notes, primaryLeadId]
      );

      // Re-link chatter_messages, chatter_attachments, crm_activities, and record_followers
      await client.query(
        `UPDATE chatter_messages SET entity_id = $1 WHERE tenant_id = $2 AND entity_type = 'lead' AND entity_id = ANY($3::varchar[])`,
        [primaryLeadId, user.tenantId, dupIds]
      );
      await client.query(
        `UPDATE chatter_attachments SET entity_id = $1 WHERE tenant_id = $2 AND entity_type = 'lead' AND entity_id = ANY($3::varchar[])`,
        [primaryLeadId, user.tenantId, dupIds]
      );
      await client.query(
        `UPDATE crm_activities SET entity_id = $1 WHERE tenant_id = $2 AND entity_type = 'lead' AND entity_id = ANY($3::varchar[])`,
        [primaryLeadId, user.tenantId, dupIds]
      );
      await client.query(
        `INSERT INTO record_followers (tenant_id, entity_type, entity_id, user_id, user_name, user_email)
         SELECT tenant_id, 'lead', $1, user_id, user_name, user_email
         FROM record_followers
         WHERE tenant_id = $2 AND entity_type = 'lead' AND entity_id = ANY($3::varchar[])
         ON CONFLICT (tenant_id, entity_type, entity_id, user_id) DO NOTHING`,
        [primaryLeadId, user.tenantId, dupIds]
      );

      // Mark duplicate leads as Disqualified
      await client.query(
        `UPDATE leads SET status = 'Disqualified', notes = COALESCE(notes, '') || $1, updated_at = NOW()
         WHERE tenant_id = $2 AND id = ANY($3::varchar[])`,
        [`\nMerged into primary lead ${primaryLeadId}`, user.tenantId, dupIds]
      );

      const histRes = await client.query(
        `INSERT INTO lead_merge_history (tenant_id, primary_lead_id, merged_lead_ids, merged_by_id, merged_by_name, snapshot)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [
          user.tenantId,
          primaryLeadId,
          JSON.stringify(dupIds),
          user.id,
          user.name,
          JSON.stringify({ duplicates: dupsRes.rows.map((r) => ({ id: r.id, name: r.name, email: r.email })) }),
        ]
      );

      await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, metadata
        ) VALUES ($1,'lead',$2,$3,$4,$5,'system','internal',$6,$7)`,
        [
          user.tenantId,
          primaryLeadId,
          user.id,
          user.name,
          user.role,
          `Merged ${dupIds.length} duplicate lead(s) (${dupIds.join(', ')}) into this record.`,
          JSON.stringify({ mergedLeadIds: dupIds }),
        ]
      );

      const mergePayload = { primaryLeadId, mergedLeadIds: dupIds, mergeHistoryId: histRes.rows[0].id };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'LEAD_MERGED',
        organizationId: user.tenantId,
        data: mergePayload,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { mergePayload, outboxEvent };
    });

    emitCrmEventAfterCommit(result.outboxEvent);

    return result.mergePayload;
  }

  /**
   * Transactionally converts a Lead into Customer + Contact + Deal (Opportunity),
   * preserving all chatter messages, attachments, followers, and activities.
   */
  static async convertLeadTransactional(
    user: SecurityUserContext,
    leadId: string,
    input: { createOpportunity?: boolean; opportunityTitle?: string; opportunityValue?: number; expectedClose?: string } = {}
  ) {
    requireDbOnline('leads.convertLeadTransactional');
    this.assertInternalUser(user);

    const result = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      const leadRes = await client.query(`SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [
        leadId,
        user.tenantId,
      ]);
      if (leadRes.rows.length === 0) {
        throw { status: 404, message: 'Lead not found.' };
      }
      const lead = leadRes.rows[0];
      if (lead.status === 'Converted') {
        throw { status: 409, code: 'ALREADY_CONVERTED', message: `Lead ${leadId} is already converted.` };
      }

      const convCheck = await client.query(
        `SELECT id FROM lead_conversion_history WHERE tenant_id = $1 AND lead_id = $2`,
        [user.tenantId, leadId]
      );
      if (convCheck.rows.length > 0) {
        throw { status: 409, code: 'ALREADY_CONVERTED', message: `Lead ${leadId} already has a conversion record.` };
      }

      const customerId = `cust-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const companyName = lead.company || lead.name;
      await client.query(
        `INSERT INTO customers (id, organization_id, tenant_id, name, company, email, phone, status, owner_id, owner_name)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'Active',$8,$9)`,
        [
          customerId,
          user.tenantId,
          user.tenantId,
          companyName,
          companyName,
          lead.email || null,
          lead.phone || null,
          lead.owner_id || user.id,
          lead.assigned_to || user.name,
        ]
      );

      const contactId = `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await client.query(
        `INSERT INTO contacts (id, organization_id, tenant_id, customer_id, name, email, phone, role, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'Primary Contact','Active')`,
        [contactId, user.tenantId, user.tenantId, customerId, lead.contact_person || lead.name, lead.email || null, lead.phone || null]
      );

      let dealId: string | null = null;
      if (input.createOpportunity !== false) {
        dealId = `deal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const dealNumber = `DL-${Math.floor(10000 + Math.random() * 90000)}`;
        await client.query(
          `INSERT INTO deals (
            id, organization_id, tenant_id, deal_number, title, customer_name, customer_id,
            value, stage, status, win_probability, owner_id, owner_name, expected_close,
            utm_source, utm_medium, utm_campaign, recurring_revenue, recurring_plan_months
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Discovery','ACTIVE',15,$9,$10,$11,$12,$13,$14,$15,$16)`,
          [
            dealId,
            user.tenantId,
            user.tenantId,
            dealNumber,
            input.opportunityTitle || `${companyName} — Opportunity`,
            companyName,
            customerId,
            Number(input.opportunityValue ?? 25000),
            lead.owner_id || user.id,
            lead.assigned_to || user.name,
            input.expectedClose || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
            lead.utm_source || null,
            lead.utm_medium || null,
            lead.utm_campaign || null,
            Number(lead.recurring_revenue ?? 0),
            Number(lead.recurring_plan_months ?? 0),
          ]
        );
      }

      const targetEntityType = dealId ? 'deal' : 'customer';
      const targetEntityId = dealId || customerId;

      // Preserve chatter_messages, chatter_attachments, record_followers, and crm_activities onto converted record
      const msgCopy = await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, mentions, metadata, created_at
        )
        SELECT tenant_id, $1, $2, author_id, author_name, author_role,
               message_type, visibility, body, mentions,
               metadata || jsonb_build_object('migratedFromLeadId', $3::text), created_at
        FROM chatter_messages
        WHERE tenant_id = $4 AND entity_type = 'lead' AND entity_id = $3`,
        [targetEntityType, targetEntityId, leadId, user.tenantId]
      );

      const attCopy = await client.query(
        `INSERT INTO chatter_attachments (
          tenant_id, entity_type, entity_id, file_name, mime_type, size_bytes, storage_key, uploaded_by, created_at
        )
        SELECT tenant_id, $1, $2, file_name, mime_type, size_bytes, storage_key, uploaded_by, created_at
        FROM chatter_attachments
        WHERE tenant_id = $3 AND entity_type = 'lead' AND entity_id = $4`,
        [targetEntityType, targetEntityId, user.tenantId, leadId]
      );

      const folCopy = await client.query(
        `INSERT INTO record_followers (tenant_id, entity_type, entity_id, user_id, user_name, user_email)
         SELECT tenant_id, $1, $2, user_id, user_name, user_email
         FROM record_followers
         WHERE tenant_id = $3 AND entity_type = 'lead' AND entity_id = $4
         ON CONFLICT (tenant_id, entity_type, entity_id, user_id) DO NOTHING`,
        [targetEntityType, targetEntityId, user.tenantId, leadId]
      );

      const actMove = await client.query(
        `UPDATE crm_activities
         SET entity_type = $1, entity_id = $2, updated_at = NOW()
         WHERE tenant_id = $3 AND entity_type = 'lead' AND entity_id = $4 AND status = 'planned'`,
        [targetEntityType, targetEntityId, user.tenantId, leadId]
      );

      const preservedCounts = {
        chatterMessages: msgCopy.rowCount || 0,
        attachments: attCopy.rowCount || 0,
        followers: folCopy.rowCount || 0,
        plannedActivitiesMoved: actMove.rowCount || 0,
      };

      await client.query(`UPDATE leads SET status = 'Converted', updated_at = NOW() WHERE id = $1`, [leadId]);

      await client.query(
        `INSERT INTO lead_conversion_history (
          tenant_id, lead_id, customer_id, contact_id, deal_id, converted_by_id, converted_by_name, preserved_counts
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [user.tenantId, leadId, customerId, contactId, dealId, user.id, user.name, JSON.stringify(preservedCounts)]
      );

      await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, metadata
        ) VALUES ($1,$2,$3,$4,$5,$6,'system','internal',$7,$8)`,
        [
          user.tenantId,
          targetEntityType,
          targetEntityId,
          user.id,
          user.name,
          user.role,
          `Converted from Lead "${lead.name}" (${leadId}). Preserved ${preservedCounts.chatterMessages} chatter message(s), ${preservedCounts.followers} follower(s), and ${preservedCounts.plannedActivitiesMoved} planned activity(ies).`,
          JSON.stringify({ leadId, customerId, contactId, dealId }),
        ]
      );

      const convertPayload = { leadId, customerId, contactId, dealId, preservedCounts };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'LEAD_CONVERTED',
        organizationId: user.tenantId,
        data: convertPayload,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { convertPayload, outboxEvent };
    });

    emitCrmEventAfterCommit(result.outboxEvent);

    return result.convertPayload;
  }
}
