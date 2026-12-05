import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';
import { chatterStorage, getMaxAttachmentBytes, validateMagicBytes } from '../storage/storageProvider.js';
import { ParsedMultipartFile } from '../storage/multipartParser.js';

export type ChatterEntityType = 'lead' | 'opportunity' | 'deal' | 'customer' | 'contact' | 'ticket' | 'quotation';
export type ChatterMessageType = 'note' | 'email' | 'comment' | 'system' | 'activity_log';
export type ChatterVisibility = 'internal' | 'public';

const ALLOWED_ENTITY_TYPES = new Set<string>([
  'lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation',
]);

const ALLOWED_ATTACHMENT_MIME_TYPES = new Set<string>([
  'application/pdf',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ChatterAttachmentInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
}

export class ChatterService {
  static validateEntityType(entityType: string): ChatterEntityType {
    if (!ALLOWED_ENTITY_TYPES.has(entityType)) {
      throw { status: 400, code: 'INVALID_ENTITY_TYPE', message: `Unsupported chatter entity type: ${entityType}` };
    }
    return entityType as ChatterEntityType;
  }

  static validateAttachments(attachments: ChatterAttachmentInput[] = []): void {
    for (const att of attachments) {
      if (!att.fileName || !att.storageKey) {
        throw { status: 400, code: 'INVALID_ATTACHMENT', message: 'Attachment fileName and storageKey are required.' };
      }
      if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(att.mimeType)) {
        throw { status: 400, code: 'UNSUPPORTED_MIME_TYPE', message: `Unsupported attachment mimeType: ${att.mimeType}` };
      }
      if (typeof att.sizeBytes !== 'number' || att.sizeBytes < 0 || att.sizeBytes > MAX_ATTACHMENT_BYTES) {
        throw { status: 400, code: 'ATTACHMENT_TOO_LARGE', message: 'Attachment size must be between 0 and 10MB.' };
      }
    }
  }

  static isCustomerRole(role: string): boolean {
    return role === UserRole.CUSTOMER || role === 'Customer / Client' || role === 'Customer Account';
  }

  static assertRecordAccess(user: SecurityUserContext, entityType: ChatterEntityType, visibility?: ChatterVisibility): void {
    if (this.isCustomerRole(user.role)) {
      if (!['customer', 'ticket', 'quotation'].includes(entityType)) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal CRM chatter.' };
      }
      if (visibility === 'internal') {
        throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot view or post internal notes.' };
      }
    }
  }

  static async listMessages(
    user: SecurityUserContext,
    entityType: ChatterEntityType,
    entityId: string,
    opts: { limit?: number; offset?: number; messageType?: string } = {}
  ) {
    requireDbOnline('chatter.listMessages');
    this.validateEntityType(entityType);
    this.assertRecordAccess(user, entityType);

    const limit = Math.min(Math.max(Number(opts.limit || 25), 1), 100);
    const offset = Math.max(Number(opts.offset || 0), 0);

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);

      const conditions = ['tenant_id = $1', 'entity_type = $2', 'entity_id = $3'];
      const params: any[] = [user.tenantId, entityType, entityId];
      let idx = 4;

      if (this.isCustomerRole(user.role)) {
        conditions.push(`visibility = 'public'`);
      }
      if (opts.messageType) {
        conditions.push(`message_type = $${idx++}`);
        params.push(opts.messageType);
      }

      const whereSql = conditions.join(' AND ');
      const countRes = await client.query(`SELECT COUNT(*)::int AS total FROM chatter_messages WHERE ${whereSql}`, params);
      const total = countRes.rows[0].total;

      const msgRes = await client.query(
        `SELECT * FROM chatter_messages WHERE ${whereSql} ORDER BY created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
        [...params, limit, offset]
      );

      const messageIds = msgRes.rows.map((r) => r.id);
      let attachmentsByMsg = new Map<string, any[]>();
      if (messageIds.length > 0) {
        const attRes = await client.query(
          `SELECT * FROM chatter_attachments WHERE tenant_id = $1 AND message_id = ANY($2::uuid[]) ORDER BY created_at ASC`,
          [user.tenantId, messageIds]
        );
        for (const a of attRes.rows) {
          const arr = attachmentsByMsg.get(a.message_id) || [];
          arr.push({
            id: a.id,
            fileName: a.file_name,
            mimeType: a.mime_type,
            sizeBytes: a.size_bytes,
            storageKey: a.storage_key,
            uploadedBy: a.uploaded_by,
            createdAt: a.created_at,
          });
          attachmentsByMsg.set(a.message_id, arr);
        }
      }

      const items = msgRes.rows.map((r) => ({
        id: r.id,
        organizationId: r.tenant_id,
        entityType: r.entity_type,
        entityId: r.entity_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        messageType: r.message_type,
        visibility: r.visibility,
        body: r.body,
        mentions: r.mentions || [],
        metadata: r.metadata || {},
        editHistory: r.edit_history || [],
        editedAt: r.edited_at,
        createdAt: r.created_at,
        attachments: attachmentsByMsg.get(r.id) || [],
      }));

      return { items, total, limit, offset };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createMessage(
    user: SecurityUserContext,
    input: {
      entityType: ChatterEntityType;
      entityId: string;
      messageType?: ChatterMessageType;
      visibility?: ChatterVisibility;
      body: string;
      mentions?: string[];
      attachments?: ChatterAttachmentInput[];
      attachmentIds?: string[];
      metadata?: Record<string, any>;
    }
  ) {
    requireDbOnline('chatter.createMessage');
    const entityType = this.validateEntityType(input.entityType);
    const visibility: ChatterVisibility = input.visibility || (this.isCustomerRole(user.role) ? 'public' : 'internal');
    this.assertRecordAccess(user, entityType, visibility);

    if (!input.body || !input.body.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Message body is required.' };
    }
    this.validateAttachments(input.attachments);

    const messageType: ChatterMessageType = input.messageType || 'note';

    const created = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      const msgRes = await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, mentions, metadata
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        RETURNING *`,
        [
          user.tenantId,
          entityType,
          input.entityId,
          user.id,
          user.name,
          user.role,
          messageType,
          visibility,
          input.body.trim(),
          JSON.stringify(input.mentions || []),
          JSON.stringify(input.metadata || {}),
        ]
      );

      const msg = msgRes.rows[0];
      const savedAttachments: any[] = [];
      for (const att of input.attachments || []) {
        const attRes = await client.query(
          `INSERT INTO chatter_attachments (
            tenant_id, message_id, entity_type, entity_id, file_name, mime_type, size_bytes, storage_key, uploaded_by
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
          RETURNING *`,
          [
            user.tenantId,
            msg.id,
            entityType,
            input.entityId,
            att.fileName,
            att.mimeType,
            att.sizeBytes,
            att.storageKey,
            user.id,
          ]
        );
        const a = attRes.rows[0];
        savedAttachments.push({
          id: a.id,
          fileName: a.file_name,
          mimeType: a.mime_type,
          sizeBytes: a.size_bytes,
          storageKey: a.storage_key,
          uploadedBy: a.uploaded_by,
          createdAt: a.created_at,
        });
      }

      // Link previously uploaded binary attachments by ID
      if (Array.isArray(input.attachmentIds) && input.attachmentIds.length > 0) {
        const linked = await client.query(
          `UPDATE chatter_attachments
           SET message_id = $1
           WHERE tenant_id = $2 AND entity_type = $3 AND entity_id = $4 AND id = ANY($5::uuid[])
           RETURNING *`,
          [msg.id, user.tenantId, entityType, input.entityId, input.attachmentIds]
        );
        for (const a of linked.rows) {
          savedAttachments.push({
            id: a.id,
            fileName: a.file_name,
            mimeType: a.mime_type,
            sizeBytes: a.size_bytes,
            storageKey: a.storage_key,
            uploadedBy: a.uploaded_by,
            createdAt: a.created_at,
          });
        }
      }

      // Auto-follow author on post
      await client.query(
        `INSERT INTO record_followers (tenant_id, entity_type, entity_id, user_id, user_name, user_email)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (tenant_id, entity_type, entity_id, user_id) DO NOTHING`,
        [user.tenantId, entityType, input.entityId, user.id, user.name, user.email || null]
      );

      const createdPayload = {
        id: msg.id,
        organizationId: msg.tenant_id,
        entityType: msg.entity_type,
        entityId: msg.entity_id,
        authorId: msg.author_id,
        authorName: msg.author_name,
        authorRole: msg.author_role,
        messageType: msg.message_type,
        visibility: msg.visibility,
        body: msg.body,
        mentions: msg.mentions || [],
        metadata: msg.metadata || {},
        editHistory: msg.edit_history || [],
        editedAt: msg.edited_at,
        createdAt: msg.created_at,
        attachments: savedAttachments,
      };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'CHATTER_MESSAGE_CREATED',
        organizationId: user.tenantId,
        data: createdPayload,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { createdPayload, outboxEvent };
    });

    emitCrmEventAfterCommit(created.outboxEvent);

    return created.createdPayload;
  }

  static async editMessage(user: SecurityUserContext, messageId: string, newBody: string) {
    requireDbOnline('chatter.editMessage');
    if (!newBody || !newBody.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Updated message body is required.' };
    }

    const updated = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const found = await client.query(`SELECT * FROM chatter_messages WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [
        messageId,
        user.tenantId,
      ]);
      if (found.rows.length === 0) {
        throw { status: 404, message: 'Chatter message not found.' };
      }

      const row = found.rows[0];
      const isAdmin = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];
      if (row.author_id !== user.id && !isAdmin) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Only the message author or an Admin can edit this message.' };
      }

      const history = Array.isArray(row.edit_history) ? row.edit_history : [];
      history.push({ previousBody: row.body, editedBy: user.id, editedAt: new Date().toISOString() });

      const res = await client.query(
        `UPDATE chatter_messages SET body = $1, edit_history = $2, edited_at = NOW() WHERE id = $3 RETURNING *`,
        [newBody.trim(), JSON.stringify(history), messageId]
      );
      const r = res.rows[0];
      const updatedPayload = {
        id: r.id,
        organizationId: r.tenant_id,
        entityType: r.entity_type,
        entityId: r.entity_id,
        body: r.body,
        editHistory: r.edit_history,
        editedAt: r.edited_at,
      };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'CHATTER_MESSAGE_EDITED',
        organizationId: user.tenantId,
        data: updatedPayload,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { updatedPayload, outboxEvent };
    });

    emitCrmEventAfterCommit(updated.outboxEvent);

    return updated.updatedPayload;
  }

  static async getFollowers(user: SecurityUserContext, entityType: ChatterEntityType, entityId: string) {
    requireDbOnline('chatter.getFollowers');
    this.validateEntityType(entityType);
    this.assertRecordAccess(user, entityType);

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT id, user_id, user_name, user_email, subscribed_events, created_at
         FROM record_followers
         WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3
         ORDER BY created_at ASC`,
        [user.tenantId, entityType, entityId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        userEmail: r.user_email,
        subscribedEvents: r.subscribed_events,
        createdAt: r.created_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async followRecord(user: SecurityUserContext, entityType: ChatterEntityType, entityId: string) {
    requireDbOnline('chatter.followRecord');
    this.validateEntityType(entityType);
    this.assertRecordAccess(user, entityType);

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO record_followers (tenant_id, entity_type, entity_id, user_id, user_name, user_email)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (tenant_id, entity_type, entity_id, user_id)
         DO UPDATE SET user_name = EXCLUDED.user_name
         RETURNING id, user_id, user_name, user_email, created_at`,
        [user.tenantId, entityType, entityId, user.id, user.name, user.email || null]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async unfollowRecord(user: SecurityUserContext, entityType: ChatterEntityType, entityId: string) {
    requireDbOnline('chatter.unfollowRecord');
    this.validateEntityType(entityType);
    this.assertRecordAccess(user, entityType);

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `DELETE FROM record_followers
         WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3 AND user_id = $4`,
        [user.tenantId, entityType, entityId, user.id]
      );
      return { unfollowed: (res.rowCount || 0) > 0 };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteMessage(user: SecurityUserContext, messageId: string) {
    requireDbOnline('chatter.deleteMessage');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const existing = await client.query(
        `SELECT id, author_id FROM chatter_messages WHERE id = $1 AND tenant_id = $2`,
        [messageId, user.tenantId]
      );
      if (existing.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Chatter message not found.' };
      }
      const row = existing.rows[0];
      const isAdmin = ['Platform Admin', 'Organization Admin', 'Department Head', 'Team Lead', 'Team Manager'].includes(user.role);
      if (row.author_id !== user.id && !isAdmin) {
        throw { status: 403, code: 'FORBIDDEN', message: 'You can only delete your own chatter messages.' };
      }
      await client.query(`DELETE FROM chatter_messages WHERE id = $1 AND tenant_id = $2`, [messageId, user.tenantId]);
      return { deleted: true, id: messageId };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async uploadAttachments(
    user: SecurityUserContext,
    entityTypeRaw: string,
    entityId: string,
    files: ParsedMultipartFile[]
  ) {
    requireDbOnline('chatter.uploadAttachments');
    const entityType = this.validateEntityType(entityTypeRaw);
    this.assertRecordAccess(user, entityType);

    if (!files || files.length === 0) {
      throw { status: 400, code: 'NO_FILES', message: 'At least one file is required.' };
    }

    const maxBytes = getMaxAttachmentBytes();
    const savedKeys: string[] = [];

    try {
      return await withTransaction(async (client) => {
        await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
        const results: any[] = [];

        for (const f of files) {
          if (f.buffer.length > maxBytes) {
            throw { status: 413, code: 'FILE_TOO_LARGE', message: `File ${f.fileName} exceeds max size.` };
          }
          validateMagicBytes(f.buffer, f.mimeType);
          const stored = await chatterStorage.save(user.tenantId, f.fileName, f.buffer);
          savedKeys.push(stored.storageKey);

          const ins = await client.query(
            `INSERT INTO chatter_attachments (
              tenant_id, message_id, entity_type, entity_id, file_name, mime_type, size_bytes, storage_key, uploaded_by
            ) VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
              user.tenantId,
              entityType,
              entityId,
              stored.safeName,
              f.mimeType,
              f.buffer.length,
              stored.storageKey,
              user.id,
            ]
          );
          const a = ins.rows[0];
          results.push({
            id: a.id,
            fileName: a.file_name,
            mimeType: a.mime_type,
            sizeBytes: a.size_bytes,
            storageKey: a.storage_key,
            uploadedBy: a.uploaded_by,
            createdAt: a.created_at,
          });
        }
        return results;
      });
    } catch (err) {
      for (const k of savedKeys) {
        await chatterStorage.delete(user.tenantId, k).catch(() => {});
      }
      throw err;
    }
  }

  static async downloadAttachment(user: SecurityUserContext, attachmentId: string) {
    requireDbOnline('chatter.downloadAttachment');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM chatter_attachments WHERE id = $1 AND tenant_id = $2`,
        [attachmentId, user.tenantId]
      );
      if (res.rows.length === 0) {
        throw { status: 404, code: 'ATTACHMENT_NOT_FOUND', message: 'Attachment not found.' };
      }
      const row = res.rows[0];
      this.assertRecordAccess(user, row.entity_type);
      const buffer = await chatterStorage.read(user.tenantId, row.storage_key);
      return {
        id: row.id,
        fileName: row.file_name,
        mimeType: row.mime_type,
        sizeBytes: row.size_bytes,
        buffer,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteAttachment(user: SecurityUserContext, attachmentId: string) {
    requireDbOnline('chatter.deleteAttachment');
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM chatter_attachments WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [attachmentId, user.tenantId]
      );
      if (res.rows.length === 0) {
        throw { status: 404, code: 'ATTACHMENT_NOT_FOUND', message: 'Attachment not found.' };
      }
      const row = res.rows[0];
      this.assertRecordAccess(user, row.entity_type);

      const isAdmin = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.ORG_ADMIN];
      if (row.uploaded_by !== user.id && !isAdmin) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Only the uploader or an Admin can delete this attachment.' };
      }

      await client.query(`DELETE FROM chatter_attachments WHERE id = $1 AND tenant_id = $2`, [attachmentId, user.tenantId]);
      await chatterStorage.delete(user.tenantId, row.storage_key);
      return { deleted: true, id: attachmentId };
    });
  }
}
