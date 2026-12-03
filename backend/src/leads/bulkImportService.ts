import crypto from 'crypto';
import { withTenantTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit, CrmDomainEvent } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole } from '../security/authorizationPolicy.js';
import { isValidEmail, isValidPhone, sanitizeString } from '../security/validation.js';

export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMPORT_ROWS = 500;

export interface LeadColumnMapping {
  firstName?: string;
  lastName?: string;
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  source?: string;
  notes?: string;
}

export interface ParsedLeadImportRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: string;
  notes: string;
}

export interface LeadImportPreviewResult {
  headers: string[];
  suggestedMapping: LeadColumnMapping;
  totalRows: number;
  validRows: ParsedLeadImportRow[];
  duplicateRows: Array<{ rowNumber: number; email: string; company: string; matchedLeadId: string | null; reason: string }>;
  invalidRows: Array<{ rowNumber: number; errors: string[]; raw: Record<string, string> }>;
}

/**
 * RFC-4180 compliant CSV parser (handles quoted commas, escaped quotes, CRLF/LF, UTF-8 BOM).
 */
export function parseCsvText(rawCsv: string): { headers: string[]; records: Record<string, string>[] } {
  if (typeof rawCsv !== 'string' || !rawCsv.trim()) {
    throw { status: 400, code: 'EMPTY_CSV', message: 'CSV content is empty.' };
  }
  if (Buffer.byteLength(rawCsv, 'utf8') > MAX_CSV_BYTES) {
    throw { status: 413, code: 'CSV_TOO_LARGE', message: 'CSV exceeds maximum 2 MB limit.' };
  }

  const text = rawCsv.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }
  if (currentCell !== '' || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c !== '')) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) {
    throw { status: 400, code: 'NO_DATA_ROWS', message: 'CSV must include a header row and at least one data row.' };
  }

  const headers = rows[0].map((h) => h.trim()).filter(Boolean);
  if (headers.length === 0) {
    throw { status: 400, code: 'INVALID_HEADERS', message: 'CSV header row cannot be empty.' };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    throw { status: 400, code: 'TOO_MANY_ROWS', message: `CSV exceeds maximum ${MAX_IMPORT_ROWS} rows per batch.` };
  }

  const records = dataRows.map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? '').trim();
    });
    return obj;
  });

  return { headers, records };
}

function inferColumnMapping(headers: string[], explicit?: LeadColumnMapping): LeadColumnMapping {
  const findCol = (candidates: string[]) =>
    headers.find((h) => candidates.includes(h.toLowerCase().replace(/[\s_-]+/g, '')));

  return {
    firstName: explicit?.firstName || findCol(['firstname', 'first']),
    lastName: explicit?.lastName || findCol(['lastname', 'last']),
    name: explicit?.name || findCol(['name', 'fullname', 'contactname', 'contactperson', 'leadname']),
    company: explicit?.company || findCol(['company', 'companyname', 'organization', 'account']),
    email: explicit?.email || findCol(['email', 'emailaddress', 'workemail']),
    phone: explicit?.phone || findCol(['phone', 'phonenumber', 'mobile', 'tel']),
    source: explicit?.source || findCol(['source', 'leadsource']),
    notes: explicit?.notes || findCol(['notes', 'note', 'description', 'requirement']),
  };
}

function assertInternalUser(user: SecurityUserContext) {
  if (
    user.role === UserRole.CUSTOMER ||
    user.role === 'Customer' ||
    user.role === 'Customer / Client' ||
    user.role === 'Customer Account'
  ) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot import CRM leads.' };
  }
}

export class BulkImportService {
  static async previewLeadImport(
    user: SecurityUserContext,
    csvText: string,
    explicitMapping?: LeadColumnMapping
  ): Promise<LeadImportPreviewResult> {
    assertInternalUser(user);
    requireDbOnline('bulkImport.previewLeadImport');

    const { headers, records } = parseCsvText(csvText);
    const mapping = inferColumnMapping(headers, explicitMapping);

    const candidateEmails = new Set<string>();
    const rawParsed: Array<{ rowNumber: number; raw: Record<string, string>; parsed: ParsedLeadImportRow; errors: string[] }> = [];

    records.forEach((raw, idx) => {
      const rowNumber = idx + 2; // 1-indexed including header
      const errors: string[] = [];

      const rawFirst = mapping.firstName ? raw[mapping.firstName] || '' : '';
      const rawLast = mapping.lastName ? raw[mapping.lastName] || '' : '';
      const rawFull = mapping.name ? raw[mapping.name] || '' : '';
      const fullName = sanitizeString(rawFull || `${rawFirst} ${rawLast}`.trim());
      const firstName = sanitizeString(rawFirst || fullName.split(' ')[0] || '');
      const lastName = sanitizeString(rawLast || fullName.split(' ').slice(1).join(' '));
      const company = sanitizeString(mapping.company ? raw[mapping.company] || '' : '');
      const email = (mapping.email ? raw[mapping.email] || '' : '').trim().toLowerCase();
      const phone = (mapping.phone ? raw[mapping.phone] || '' : '').trim();
      const source = sanitizeString((mapping.source ? raw[mapping.source] || '' : '') || 'CSV Import');
      const notes = sanitizeString(mapping.notes ? raw[mapping.notes] || '' : '');

      if (!fullName && !firstName) errors.push('Lead name or firstName is required.');
      if (!company) errors.push('Company is required.');
      if (!email || !isValidEmail(email)) errors.push('Valid email is required.');
      if (phone && !isValidPhone(phone)) errors.push('Invalid phone format.');

      if (email && isValidEmail(email)) {
        candidateEmails.add(email);
      }

      rawParsed.push({
        rowNumber,
        raw,
        errors,
        parsed: {
          rowNumber,
          firstName: firstName || company,
          lastName,
          name: fullName || company,
          company,
          email,
          phone: phone || '+1 555-000-0000',
          source,
          notes: notes || 'Imported via Bulk CSV Import.',
        },
      });
    });

    const existingByEmail = new Map<string, string>();
    if (candidateEmails.size > 0) {
      await withTenantTransaction(user.tenantId, async (client) => {
        const res = await client.query(
          `SELECT id, LOWER(email) AS email_lc
           FROM leads
           WHERE (organization_id = $1 OR tenant_id = $1)
             AND LOWER(email) = ANY($2::text[])`,
          [user.tenantId, Array.from(candidateEmails)]
        );
        for (const r of res.rows) {
          if (r.email_lc) existingByEmail.set(r.email_lc, r.id);
        }
      });
    }

    const seenInFile = new Set<string>();
    const validRows: ParsedLeadImportRow[] = [];
    const duplicateRows: LeadImportPreviewResult['duplicateRows'] = [];
    const invalidRows: LeadImportPreviewResult['invalidRows'] = [];

    for (const item of rawParsed) {
      if (item.errors.length > 0) {
        invalidRows.push({ rowNumber: item.rowNumber, errors: item.errors, raw: item.raw });
        continue;
      }

      const emailKey = item.parsed.email;
      const existingId = existingByEmail.get(emailKey) || null;
      if (existingId) {
        duplicateRows.push({
          rowNumber: item.rowNumber,
          email: emailKey,
          company: item.parsed.company,
          matchedLeadId: existingId,
          reason: 'Matches existing CRM lead email',
        });
        continue;
      }
      if (seenInFile.has(emailKey)) {
        duplicateRows.push({
          rowNumber: item.rowNumber,
          email: emailKey,
          company: item.parsed.company,
          matchedLeadId: null,
          reason: 'Duplicate email within CSV file',
        });
        continue;
      }

      seenInFile.add(emailKey);
      validRows.push(item.parsed);
    }

    return {
      headers,
      suggestedMapping: mapping,
      totalRows: records.length,
      validRows,
      duplicateRows,
      invalidRows,
    };
  }

  static async executeLeadImport(
    user: SecurityUserContext,
    csvText: string,
    explicitMapping?: LeadColumnMapping,
    options: { skipDuplicates?: boolean } = { skipDuplicates: true }
  ): Promise<{
    importedCount: number;
    skippedDuplicatesCount: number;
    invalidCount: number;
    createdLeadIds: string[];
  }> {
    assertInternalUser(user);
    requireDbOnline('bulkImport.executeLeadImport');

    const preview = await this.previewLeadImport(user, csvText, explicitMapping);
    const rowsToInsert = options.skipDuplicates === false
      ? [
          ...preview.validRows,
          ...preview.duplicateRows.map((d) => ({
            rowNumber: d.rowNumber,
            firstName: d.company,
            lastName: '',
            name: d.company,
            company: d.company,
            email: d.email,
            phone: '+1 555-000-0000',
            source: 'CSV Import',
            notes: 'Imported via Bulk CSV Import.',
          })),
        ]
      : preview.validRows;

    if (rowsToInsert.length === 0) {
      return {
        importedCount: 0,
        skippedDuplicatesCount: preview.duplicateRows.length,
        invalidCount: preview.invalidRows.length,
        createdLeadIds: [],
      };
    }

    const { createdLeadIds, outboxEvents } = await withTenantTransaction(user.tenantId, async (client) => {
      const ids: string[] = [];
      const events: CrmDomainEvent[] = [];

      for (const row of rowsToInsert) {
        const id = `lead-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        const contactPerson = `${row.firstName} ${row.lastName}`.trim() || row.name;

        const ins = await client.query(
          `INSERT INTO leads (
            id, organization_id, tenant_id, company, contact_person, name,
            email, phone, source, status, assigned_to, owner_id, notes, score
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'New', $10, $11, $12, 60)
          RETURNING *`,
          [
            id,
            user.tenantId,
            user.tenantId,
            row.company,
            contactPerson,
            row.name,
            row.email,
            row.phone,
            row.source,
            user.id,
            user.id,
            row.notes,
          ]
        );

        const r = ins.rows[0];
        ids.push(r.id);

        events.push(
          await publishCrmEventInTx(client, {
            type: 'LEAD_CREATED',
            organizationId: user.tenantId,
            actor: { id: user.id, name: user.name, role: user.role },
            entity: { type: 'lead', id: r.id, name: r.name },
            data: {
              id: r.id,
              organizationId: user.tenantId,
              company: r.company,
              name: r.name,
              email: r.email,
              source: r.source,
              status: r.status,
              bulkImport: true,
            },
          })
        );
      }

      await client.query(
        `INSERT INTO platform_audit_logs (
          id, organization_id, actor_id, actor_name, actor_role, action, resource, resource_id, result, details, created_at
        ) VALUES ($1, $2, $3, $4, $5, 'BULK_CSV_IMPORT', 'LEAD', $6, 'SUCCESS', $7, NOW())`,
        [
          `audit-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          user.tenantId,
          user.id,
          user.name,
          user.role,
          ids[0],
          `Bulk imported ${ids.length} lead(s); skipped ${preview.duplicateRows.length} duplicate(s), rejected ${preview.invalidRows.length} invalid row(s).`,
        ]
      );

      return { createdLeadIds: ids, outboxEvents: events };
    });

    for (const ev of outboxEvents) {
      emitCrmEventAfterCommit(ev);
    }

    return {
      importedCount: createdLeadIds.length,
      skippedDuplicatesCount: options.skipDuplicates === false ? 0 : preview.duplicateRows.length,
      invalidCount: preview.invalidRows.length,
      createdLeadIds,
    };
  }
}
