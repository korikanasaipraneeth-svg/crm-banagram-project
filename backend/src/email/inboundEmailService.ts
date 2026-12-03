import crypto from 'crypto';
import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit, CrmDomainEvent } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';
import {
  LocalDiskStorageProvider,
  validateMagicBytes,
  getMaxAttachmentBytes,
} from '../storage/storageProvider.js';

const emailAttachmentStorage = new LocalDiskStorageProvider();

export interface InboundAttachmentInput {
  filename: string;
  mimeType: string;
  contentBase64: string;
}

export interface InboundEmailPayload {
  providerMessageId?: string;
  messageId?: string;
  inReplyTo?: string;
  references?: string[];
  fromEmail: string;
  fromName?: string;
  toEmails?: string[];
  ccEmails?: string[];
  subject?: string;
  bodyText?: string;
  bodyHtml?: string;
  receivedAt?: string;
  attachments?: InboundAttachmentInput[];
  simulateFailure?: boolean;
}

function assertAdminOrManager(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.SALES_MANAGER]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Only Sales Managers or Admins can manage inbound email configuration.' };
  }
}

function maskSecret(secret: string): string {
  if (!secret) return '';
  if (secret.length <= 6) return '••••••';
  return `••••••••••••${secret.slice(-4)}`;
}

export function computeHmacSignature(secret: string, rawBody: string): string {
  return `sha256=${crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')}`;
}

export function verifyWebhookSignature(secret: string, rawBody: string, signatureHeader?: string): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = computeHmacSignature(secret, rawBody);
  const normalizedHeader = signatureHeader.startsWith('sha256=')
    ? signatureHeader
    : `sha256=${signatureHeader}`;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(normalizedHeader, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export class InboundEmailService {
  static async listAccounts(user: SecurityUserContext) {
    requireDbOnline('email.listAccounts');
    if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Insufficient role to view email accounts.' };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM inbound_email_accounts WHERE tenant_id = $1 ORDER BY created_at DESC`,
        [user.tenantId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        name: r.name,
        emailAddress: r.email_address,
        provider: r.provider,
        webhookSecretMasked: maskSecret(r.webhook_secret),
        imapHost: r.imap_host,
        imapPort: r.imap_port,
        imapUsername: r.imap_username,
        imapUseTls: r.imap_use_tls,
        autoCreateLead: r.auto_create_lead,
        defaultLeadSource: r.default_lead_source,
        defaultTeamId: r.default_team_id,
        isActive: r.is_active,
        lastSyncedAt: r.last_synced_at,
        createdAt: r.created_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createAccount(
    user: SecurityUserContext,
    input: {
      name: string;
      emailAddress: string;
      provider?: 'webhook' | 'imap_relay' | 'sendgrid' | 'mailgun' | 'postmark';
      webhookSecret?: string;
      imapHost?: string;
      imapPort?: number;
      imapUsername?: string;
      imapUseTls?: boolean;
      autoCreateLead?: boolean;
      defaultLeadSource?: string;
      defaultTeamId?: string;
    }
  ) {
    requireDbOnline('email.createAccount');
    assertAdminOrManager(user);
    if (!input.name?.trim() || !input.emailAddress?.includes('@')) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid name and emailAddress are required.' };
    }

    const id = `mbox-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const secret = input.webhookSecret?.trim() || crypto.randomBytes(24).toString('hex');

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO inbound_email_accounts (
          id, tenant_id, name, email_address, provider, webhook_secret,
          imap_host, imap_port, imap_username, imap_use_tls,
          auto_create_lead, default_lead_source, default_team_id, is_active, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,$14)
        RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          input.emailAddress.trim().toLowerCase(),
          input.provider || 'webhook',
          secret,
          input.imapHost || null,
          input.imapPort || null,
          input.imapUsername || null,
          input.imapUseTls ?? true,
          input.autoCreateLead ?? true,
          input.defaultLeadSource || 'Inbound Email',
          input.defaultTeamId || null,
          user.id,
        ]
      );
      const r = res.rows[0];
      return {
        id: r.id,
        name: r.name,
        emailAddress: r.email_address,
        provider: r.provider,
        webhookSecret: secret, // Returned once on creation
        webhookSecretMasked: maskSecret(secret),
        autoCreateLead: r.auto_create_lead,
        defaultLeadSource: r.default_lead_source,
        isActive: r.is_active,
        createdAt: r.created_at,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async updateAccount(
    user: SecurityUserContext,
    accountId: string,
    input: {
      isActive?: boolean;
      autoCreateLead?: boolean;
      defaultLeadSource?: string;
      defaultTeamId?: string | null;
      rotateSecret?: boolean;
    }
  ) {
    requireDbOnline('email.updateAccount');
    assertAdminOrManager(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const cur = await client.query(
        `SELECT * FROM inbound_email_accounts WHERE id = $1 AND tenant_id = $2`,
        [accountId, user.tenantId]
      );
      if (cur.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Email account not found.' };
      }
      const existing = cur.rows[0];
      const newSecret = input.rotateSecret ? crypto.randomBytes(24).toString('hex') : existing.webhook_secret;

      const upd = await client.query(
        `UPDATE inbound_email_accounts
         SET is_active = $1, auto_create_lead = $2, default_lead_source = $3,
             default_team_id = $4, webhook_secret = $5, updated_at = CURRENT_TIMESTAMP
         WHERE id = $6 AND tenant_id = $7
         RETURNING *`,
        [
          input.isActive ?? existing.is_active,
          input.autoCreateLead ?? existing.auto_create_lead,
          input.defaultLeadSource ?? existing.default_lead_source,
          input.defaultTeamId === undefined ? existing.default_team_id : input.defaultTeamId,
          newSecret,
          accountId,
          user.tenantId,
        ]
      );
      const r = upd.rows[0];
      return {
        id: r.id,
        name: r.name,
        emailAddress: r.email_address,
        provider: r.provider,
        ...(input.rotateSecret ? { webhookSecret: newSecret } : {}),
        webhookSecretMasked: maskSecret(newSecret),
        autoCreateLead: r.auto_create_lead,
        defaultLeadSource: r.default_lead_source,
        isActive: r.is_active,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async ingestWebhookEmail(
    tenantId: string,
    accountId: string,
    signatureHeader: string | undefined,
    rawBody: string,
    payload: InboundEmailPayload
  ) {
    requireDbOnline('email.ingestWebhookEmail');

    let account: any;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
      const acctRes = await client.query(
        `SELECT * FROM inbound_email_accounts WHERE id = $1 AND tenant_id = $2 LIMIT 1`,
        [accountId, tenantId]
      );
      if (acctRes.rows.length === 0) {
        throw { status: 404, code: 'ACCOUNT_NOT_FOUND', message: 'Inbound email account not found.' };
      }
      account = acctRes.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    if (!account.is_active) {
      throw { status: 403, code: 'ACCOUNT_DISABLED', message: 'Inbound email account is disabled.' };
    }

    if (!verifyWebhookSignature(account.webhook_secret, rawBody, signatureHeader)) {
      throw { status: 401, code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Invalid or missing webhook HMAC signature.' };
    }

    return this.processEmailPayload(account, payload);
  }

  static async processEmailPayload(
    account: {
      id: string;
      tenant_id: string;
      auto_create_lead: boolean;
      default_lead_source: string;
      default_team_id?: string | null;
    },
    payload: InboundEmailPayload,
    existingFailureId?: string
  ) {
    const tenantId = account.tenant_id;
    const providerMessageId = (payload.providerMessageId || payload.messageId || '').trim();
    const fromEmail = (payload.fromEmail || '').trim().toLowerCase();

    const recordFailure = async (errorMessage: string) => {
      const fClient = await pool.connect();
      try {
        await fClient.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
        if (existingFailureId) {
          await fClient.query(
            `UPDATE inbound_email_failures
             SET error_message = $1, retry_count = retry_count + 1, last_attempt_at = CURRENT_TIMESTAMP, status = 'PENDING_REVIEW'
             WHERE id = $2 AND tenant_id = $3`,
            [errorMessage, existingFailureId, tenantId]
          );
          return existingFailureId;
        }
        const ins = await fClient.query(
          `INSERT INTO inbound_email_failures (
            tenant_id, account_id, provider_message_id, from_email, subject, raw_payload, error_message, retry_count, status
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,0,'PENDING_REVIEW') RETURNING id`,
          [
            tenantId,
            account.id,
            providerMessageId || null,
            fromEmail || null,
            payload.subject || '(No Subject)',
            JSON.stringify(payload),
            errorMessage,
          ]
        );
        return ins.rows[0].id;
      } finally {
        await fClient.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
        fClient.release();
      }
    };

    // Validation failures are persisted for admin review & retry
    if (payload.simulateFailure) {
      const failureId = await recordFailure('Simulated ingestion failure for retry verification.');
      throw { status: 422, code: 'INGESTION_FAILED', failureId, message: 'Email ingestion failed and was queued for review.' };
    }
    if (!providerMessageId) {
      const failureId = await recordFailure('Missing providerMessageId / Message-ID header.');
      throw { status: 422, code: 'INGESTION_FAILED', failureId, message: 'Missing Message-ID; queued for review.' };
    }
    if (!fromEmail || !fromEmail.includes('@')) {
      const failureId = await recordFailure(`Invalid sender email address: '${fromEmail || ''}'.`);
      throw { status: 422, code: 'INGESTION_FAILED', failureId, message: 'Invalid sender email; queued for review.' };
    }

    try {
      const result = await withTransaction(async (client) => {
        await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantId]);

        // 1. Idempotency check
        const dupRes = await client.query(
          `SELECT id, entity_type, entity_id, thread_id FROM inbound_emails WHERE tenant_id = $1 AND provider_message_id = $2`,
          [tenantId, providerMessageId]
        );
        if (dupRes.rows.length > 0) {
          return {
            duplicate: true,
            status: 'DUPLICATE',
            emailId: dupRes.rows[0].id,
            entityType: dupRes.rows[0].entity_type,
            entityId: dupRes.rows[0].entity_id,
            threadId: dupRes.rows[0].thread_id,
            createdLeadId: null,
          };
        }

        // 2. Thread / Entity Resolution (In-Reply-To -> References -> Sender Email -> Auto-create Lead)
        let entityType: string | null = null;
        let entityId: string | null = null;
        let threadId: string = providerMessageId;
        let createdLeadId: string | null = null;

        const threadCandidates = [
          ...(payload.inReplyTo ? [payload.inReplyTo.trim()] : []),
          ...(Array.isArray(payload.references) ? payload.references.map((r) => String(r).trim()).filter(Boolean) : []),
        ];

        if (threadCandidates.length > 0) {
          const parentEmail = await client.query(
            `SELECT entity_type, entity_id, thread_id FROM inbound_emails
             WHERE tenant_id = $1 AND provider_message_id = ANY($2::text[])
             ORDER BY received_at ASC LIMIT 1`,
            [tenantId, threadCandidates]
          );
          if (parentEmail.rows.length > 0) {
            entityType = parentEmail.rows[0].entity_type;
            entityId = parentEmail.rows[0].entity_id;
            threadId = parentEmail.rows[0].thread_id || threadCandidates[0];
          }
        }

        if (!entityId) {
          // Match existing contact, customer, or lead by email
          const leadMatch = await client.query(
            `SELECT id FROM leads WHERE tenant_id = $1 AND LOWER(email) = $2 LIMIT 1`,
            [tenantId, fromEmail]
          );
          if (leadMatch.rows.length > 0) {
            entityType = 'lead';
            entityId = leadMatch.rows[0].id;
          } else {
            const custMatch = await client.query(
              `SELECT id FROM customers WHERE tenant_id = $1 AND LOWER(email) = $2 LIMIT 1`,
              [tenantId, fromEmail]
            );
            if (custMatch.rows.length > 0) {
              entityType = 'customer';
              entityId = custMatch.rows[0].id;
            } else {
              const contactMatch = await client.query(
                `SELECT id FROM contacts WHERE tenant_id = $1 AND LOWER(email) = $2 LIMIT 1`,
                [tenantId, fromEmail]
              );
              if (contactMatch.rows.length > 0) {
                entityType = 'contact';
                entityId = contactMatch.rows[0].id;
              }
            }
          }
        }

        if (!entityId && account.auto_create_lead) {
          createdLeadId = `lead-em-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
          const domainPart = fromEmail.split('@')[1] || 'Inbound Prospect';
          const leadName = (payload.fromName || fromEmail.split('@')[0] || 'Inbound Lead').trim();
          await client.query(
            `INSERT INTO leads (
              id, organization_id, tenant_id, name, contact_person, email, company, source, status, score, notes
            ) VALUES ($1,$2,$2,$3,$3,$4,$5,$6,'New',15,$7)`,
            [
              createdLeadId,
              tenantId,
              leadName,
              fromEmail,
              domainPart,
              account.default_lead_source || 'Inbound Email',
              `Auto-created from inbound email: ${payload.subject || '(No Subject)'}`,
            ]
          );
          entityType = 'lead';
          entityId = createdLeadId;
        }

        // 3. Process attachments using Phase 3A LocalDiskStorageProvider + magic bytes
        const savedAttachmentIds: string[] = [];
        const maxBytes = getMaxAttachmentBytes();
        for (const att of payload.attachments || []) {
          const buf = Buffer.from(att.contentBase64 || '', 'base64');
          if (buf.length === 0) continue;
          if (buf.length > maxBytes) {
            throw { status: 413, code: 'FILE_TOO_LARGE', message: `Email attachment ${att.filename} exceeds max size.` };
          }
          validateMagicBytes(buf, att.mimeType || 'application/octet-stream');
          const stored = await emailAttachmentStorage.save(tenantId, att.filename || 'attachment.bin', buf);
          const insAtt = await client.query(
            `INSERT INTO chatter_attachments (
              tenant_id, message_id, entity_type, entity_id, file_name, mime_type, size_bytes, storage_key, uploaded_by
            ) VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, 'system-email')
            RETURNING id`,
            [
              tenantId,
              entityType || 'lead',
              entityId || 'unassigned',
              stored.safeName,
              att.mimeType || 'application/octet-stream',
              buf.length,
              stored.storageKey,
            ]
          );
          savedAttachmentIds.push(insAtt.rows[0].id);
        }

        // 4. Preserve email conversation in Record Chatter
        let chatterMessageId: string | null = null;
        if (entityType && entityId && ['lead', 'opportunity', 'customer', 'contact'].includes(entityType)) {
          const subjectLine = payload.subject || '(No Subject)';
          const snippet = (payload.bodyText || '').trim() || '(Empty body)';
          const chatterBody = `📧 **${subjectLine}**\nFrom: ${payload.fromName ? `${payload.fromName} <${fromEmail}>` : fromEmail}\n\n${snippet}`;
          const cRes = await client.query(
            `INSERT INTO chatter_messages (
              tenant_id, entity_type, entity_id, author_id, author_name, author_role,
              message_type, visibility, body, metadata
            ) VALUES ($1,$2,$3,'system-email',$4,'Inbound Email','email','public',$5,$6)
            RETURNING id`,
            [
              tenantId,
              entityType,
              entityId,
              payload.fromName || fromEmail,
              chatterBody,
              JSON.stringify({ providerMessageId, inReplyTo: payload.inReplyTo || null, threadId }),
            ]
          );
          chatterMessageId = cRes.rows[0].id;
          if (savedAttachmentIds.length > 0) {
            await client.query(
              `UPDATE chatter_attachments SET message_id = $1 WHERE id = ANY($2::uuid[]) AND tenant_id = $3`,
              [chatterMessageId, savedAttachmentIds, tenantId]
            );
          }
        }

        // 5. Store inbound email row
        const emailRes = await client.query(
          `INSERT INTO inbound_emails (
            tenant_id, account_id, provider_message_id, in_reply_to, references_headers, thread_id,
            from_email, from_name, to_emails, cc_emails, subject, body_text, body_html,
            entity_type, entity_id, chatter_message_id, attachment_ids, status, received_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'PROCESSED',$18)
          RETURNING *`,
          [
            tenantId,
            account.id,
            providerMessageId,
            payload.inReplyTo || null,
            JSON.stringify(payload.references || []),
            threadId,
            fromEmail,
            payload.fromName || null,
            JSON.stringify(payload.toEmails || []),
            JSON.stringify(payload.ccEmails || []),
            payload.subject || '(No Subject)',
            payload.bodyText || '',
            payload.bodyHtml || null,
            entityType,
            entityId,
            chatterMessageId,
            JSON.stringify(savedAttachmentIds),
            payload.receivedAt ? new Date(payload.receivedAt) : new Date(),
          ]
        );

        await client.query(
          `UPDATE inbound_email_accounts SET last_synced_at = CURRENT_TIMESTAMP WHERE id = $1 AND tenant_id = $2`,
          [account.id, tenantId]
        );

        if (existingFailureId) {
          await client.query(
            `UPDATE inbound_email_failures SET status = 'RESOLVED', last_attempt_at = CURRENT_TIMESTAMP WHERE id = $1 AND tenant_id = $2`,
            [existingFailureId, tenantId]
          );
        }

        const txPayload = {
          duplicate: false as const,
          status: 'PROCESSED' as const,
          emailId: emailRes.rows[0].id,
          providerMessageId,
          threadId,
          entityType,
          entityId,
          chatterMessageId,
          attachmentIds: savedAttachmentIds,
          createdLeadId,
        };

        const outboxEvents: CrmDomainEvent[] = [];
        if (createdLeadId) {
          outboxEvents.push(
            await publishCrmEventInTx(client, {
              type: 'LEAD_CREATED',
              organizationId: tenantId,
              actor: { id: 'system-email', name: payload.fromName || fromEmail, role: 'Inbound Email' },
              entity: { type: 'lead', id: createdLeadId, name: payload.fromName || fromEmail },
              data: { leadId: createdLeadId, source: account.default_lead_source },
              message: `Inbound email auto-created lead from ${fromEmail}`,
            })
          );
        }
        outboxEvents.push(
          await publishCrmEventInTx(client, {
            type: 'INBOUND_EMAIL_PROCESSED',
            organizationId: tenantId,
            actor: { id: 'system-email', name: payload.fromName || fromEmail, role: 'Inbound Email' },
            entity: entityType && entityId ? { type: entityType, id: entityId } : undefined,
            data: txPayload,
            message: `Inbound email processed: ${payload.subject || '(No Subject)'}`,
          })
        );

        return { ...txPayload, outboxEvents };
      });

      if (!result.duplicate && Array.isArray((result as any).outboxEvents)) {
        for (const ev of (result as any).outboxEvents) {
          emitCrmEventAfterCommit(ev);
        }
        delete (result as any).outboxEvents;
      }

      return result;
    } catch (err: any) {
      if (err?.code === 'INGESTION_FAILED') throw err;
      const failureId = await recordFailure(err?.message || 'Unexpected inbound email ingestion error.');
      throw { status: err?.status || 422, code: 'INGESTION_FAILED', failureId, message: err?.message || 'Email ingestion failed.' };
    }
  }

  static async listEmails(
    user: SecurityUserContext,
    filters: { entityType?: string; entityId?: string; threadId?: string; limit?: number }
  ) {
    requireDbOnline('email.listEmails');
    if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal inbound email inbox.' };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const conds = [`tenant_id = $1`];
      const params: any[] = [user.tenantId];
      if (filters.entityType) {
        params.push(filters.entityType);
        conds.push(`entity_type = $${params.length}`);
      }
      if (filters.entityId) {
        params.push(filters.entityId);
        conds.push(`entity_id = $${params.length}`);
      }
      if (filters.threadId) {
        params.push(filters.threadId);
        conds.push(`thread_id = $${params.length}`);
      }
      params.push(Math.min(100, Math.max(1, Number(filters.limit || 50))));
      const res = await client.query(
        `SELECT * FROM inbound_emails WHERE ${conds.join(' AND ')} ORDER BY received_at DESC LIMIT $${params.length}`,
        params
      );
      return res.rows.map((e) => ({
        id: e.id,
        accountId: e.account_id,
        providerMessageId: e.provider_message_id,
        inReplyTo: e.in_reply_to,
        references: e.references_headers || [],
        threadId: e.thread_id,
        fromEmail: e.from_email,
        fromName: e.from_name,
        toEmails: e.to_emails || [],
        ccEmails: e.cc_emails || [],
        subject: e.subject,
        bodyText: e.body_text,
        entityType: e.entity_type,
        entityId: e.entity_id,
        chatterMessageId: e.chatter_message_id,
        attachmentIds: e.attachment_ids || [],
        status: e.status,
        receivedAt: e.received_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listFailures(user: SecurityUserContext) {
    requireDbOnline('email.listFailures');
    assertAdminOrManager(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM inbound_email_failures WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [user.tenantId]
      );
      return res.rows.map((f) => ({
        id: f.id,
        accountId: f.account_id,
        providerMessageId: f.provider_message_id,
        fromEmail: f.from_email,
        subject: f.subject,
        errorMessage: f.error_message,
        retryCount: f.retry_count,
        status: f.status,
        rawPayload: f.raw_payload,
        lastAttemptAt: f.last_attempt_at,
        createdAt: f.created_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async retryFailure(user: SecurityUserContext, failureId: string, overridePayload?: Partial<InboundEmailPayload>) {
    requireDbOnline('email.retryFailure');
    assertAdminOrManager(user);
    const client = await pool.connect();
    let failure: any;
    let account: any;
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const fRes = await client.query(
        `SELECT * FROM inbound_email_failures WHERE id = $1 AND tenant_id = $2`,
        [failureId, user.tenantId]
      );
      if (fRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Ingestion failure record not found.' };
      }
      failure = fRes.rows[0];
      const aRes = await client.query(
        `SELECT * FROM inbound_email_accounts WHERE id = $1 AND tenant_id = $2`,
        [failure.account_id, user.tenantId]
      );
      account = aRes.rows[0] || {
        id: failure.account_id || 'mbox-manual',
        tenant_id: user.tenantId,
        auto_create_lead: true,
        default_lead_source: 'Inbound Email',
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    const mergedPayload: InboundEmailPayload = {
      ...(failure.raw_payload || {}),
      ...(overridePayload || {}),
      simulateFailure: false,
    };
    return this.processEmailPayload(account, mergedPayload, failureId);
  }

  static async ignoreFailure(user: SecurityUserContext, failureId: string) {
    requireDbOnline('email.ignoreFailure');
    assertAdminOrManager(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE inbound_email_failures SET status = 'IGNORED', last_attempt_at = CURRENT_TIMESTAMP WHERE id = $1 AND tenant_id = $2 RETURNING id`,
        [failureId, user.tenantId]
      );
      if (res.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Ingestion failure record not found.' };
      }
      return { id: failureId, status: 'IGNORED' };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
